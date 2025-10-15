import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// Create new submission
export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user || user.role !== 'student') {
      return NextResponse.json(
        { error: 'Only students can submit code' },
        { status: 403 }
      );
    }

    const { title, code, language, batchId, commitMessage, originalSubmissionId } = await request.json();

    if (!title || !code || !language || !batchId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Generate a unique share token
    const shareToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

    let submission;
    let error;

    if (originalSubmissionId) {
      // Update existing submission (resubmit)
      const updateResult = await supabaseAdmin
        .from('submissions')
        .update({
          title,
          code,
          language,
          commit_message: commitMessage || `Resubmitted: ${title}`,
          status: 'submitted',
          ai_marks: null, // Reset AI marks for reevaluation
          professor_marks: null, // Reset professor marks
          updated_at: new Date().toISOString()
        })
        .eq('id', originalSubmissionId)
        .eq('student_id', user.userId) // Ensure student owns the submission
        .select()
        .single();
      
      submission = updateResult.data;
      error = updateResult.error;
    } else {
      // Insert new submission
      const insertResult = await supabaseAdmin
        .from('submissions')
        .insert({
          student_id: user.userId,
          batch_id: batchId,
          title,
          code,
          language,
          commit_message: commitMessage,
          status: 'submitted',
          share_token: shareToken
        })
        .select()
        .single();
      
      submission = insertResult.data;
      error = insertResult.error;
    }

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to create submission' },
        { status: 500 }
      );
    }

    // Trigger AI evaluation (async)
    evaluateWithAI(submission.id, code, language);

    return NextResponse.json({
      submission: {
        id: submission.id,
        title: submission.title,
        status: submission.status,
        share_token: submission.share_token,
        created_at: submission.created_at
      },
      message: 'Submission created successfully'
    });

  } catch (error) {
    console.error('Submission creation error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Async function to evaluate code with AI
async function evaluateWithAI(submissionId: string, code: string, language: string) {
  try {
    // Call Gemini AI API directly
    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!geminiApiKey) {
      console.log('Gemini API key not configured, skipping AI evaluation');
      return;
    }

    const prompt = `
      You are an expert programmer and code evaluator.
      Evaluate the following ${language} code and provide a score from 0 to 10 based on:
      - Correctness and functionality
      - Code quality and style
      - Efficiency and optimization
      - Best practices usage
      
      Just respond with a single number between 0 and 10.
      
      Code to evaluate:
      \`\`\`${language}
      ${code}
      \`\`\`
    `;

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    if (response.ok) {
      const geminiData = await response.json();
      const aiResponse = geminiData.candidates[0].content.parts[0].text;
      
      // Extract score from AI response
      const scoreMatch = aiResponse.match(/(\d+(?:\.\d+)?)/);
      const rawScore = scoreMatch ? parseFloat(scoreMatch[1]) : 5;
      const marks = Math.min(10, Math.max(0, Math.round(rawScore)));

      // Update submission with AI marks
      await supabaseAdmin
        .from('submissions')
        .update({ 
          ai_marks: marks,
          status: 'reviewing'
        })
        .eq('id', submissionId);

      // Add feedback history
      await supabaseAdmin
        .from('feedback_history')
        .insert({
          submission_id: submissionId,
          feedback_type: 'ai_evaluation',
          content: `AI evaluation completed. Score: ${marks}/10`,
          marks: marks
        });
    }
  } catch (error) {
    console.error('AI evaluation error:', error);
  }
}