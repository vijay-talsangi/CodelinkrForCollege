import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user || user.role !== 'professor') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id: submissionId } = await params;

    // Get submission details
    const { data: submission, error: submissionError } = await supabase
      .from('submissions')
      .select(`
        id,
        title,
        code,
        language,
        status,
        ai_marks,
        professor_marks,
        created_at,
        commit_message,
        student_id,
        batch_id
      `)
      .eq('id', submissionId)
      .single();

    if (submissionError || !submission) {
      console.error('Error fetching submission:', submissionError);
      return NextResponse.json(
        { error: 'Submission not found' },
        { status: 404 }
      );
    }

    // Get student details
    const { data: student, error: studentError } = await supabase
      .from('users')
      .select('id, name, email, prn, roll_number')
      .eq('id', submission.student_id)
      .single();

    if (studentError) {
      console.error('Error fetching student:', studentError);
      return NextResponse.json(
        { error: 'Student not found' },
        { status: 404 }
      );
    }

    // Get batch details and verify ownership
    const { data: batch, error: batchError } = await supabase
      .from('batches')
      .select('id, name, professor_id')
      .eq('id', submission.batch_id)
      .single();

    if (batchError || !batch) {
      console.error('Error fetching batch:', batchError);
      return NextResponse.json(
        { error: 'Batch not found' },
        { status: 404 }
      );
    }

    // Verify that this professor owns the batch
    if (batch.professor_id !== user.userId) {
      return NextResponse.json(
        { error: 'Unauthorized to view this submission' },
        { status: 403 }
      );
    }

    // Get feedback history
    const { data: feedbackHistory, error: feedbackError } = await supabase
      .from('feedback_history')
      .select('*')
      .eq('submission_id', submissionId)
      .order('created_at', { ascending: false });

    if (feedbackError) {
      console.error('Error fetching feedback history:', feedbackError);
    }

    return NextResponse.json({
      submission: {
        ...submission,
        student,
        batch
      },
      feedbackHistory: feedbackHistory || []
    });

  } catch (error) {
    console.error('Error fetching submission details:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user || user.role !== 'professor') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id: submissionId } = await params;
    const body = await request.json();
    const { marks, feedback, status } = body;

    // Validate input
    if (marks !== undefined && (marks < 0 || marks > 10)) {
      return NextResponse.json(
        { error: 'Marks must be between 0 and 10' },
        { status: 400 }
      );
    }

    // First, verify that this professor owns the batch
    const { data: submission, error: submissionError } = await supabase
      .from('submissions')
      .select('batch_id')
      .eq('id', submissionId)
      .single();

    if (submissionError || !submission) {
      return NextResponse.json(
        { error: 'Submission not found' },
        { status: 404 }
      );
    }

    // Check batch ownership
    const { data: batch, error: batchError } = await supabase
      .from('batches')
      .select('professor_id')
      .eq('id', submission.batch_id)
      .single();

    if (batchError || !batch || batch.professor_id !== user.userId) {
      return NextResponse.json(
        { error: 'Unauthorized to update this submission' },
        { status: 403 }
      );
    }

    // Update submission
    const updateData: any = {};
    if (marks !== undefined) updateData.professor_marks = marks;
    if (status) updateData.status = status;

    const { error: updateError } = await supabase
      .from('submissions')
      .update(updateData)
      .eq('id', submissionId);

    if (updateError) {
      console.error('Error updating submission:', updateError);
      return NextResponse.json(
        { error: 'Failed to update submission' },
        { status: 500 }
      );
    }

    // Add feedback to history if provided
    if (feedback) {
      const { error: feedbackError } = await supabase
        .from('feedback_history')
        .insert({
          submission_id: submissionId,
          feedback_type: 'professor_review',
          content: feedback,
          marks: marks || null
        });

      if (feedbackError) {
        console.error('Error adding feedback:', feedbackError);
      }
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Error updating submission:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}