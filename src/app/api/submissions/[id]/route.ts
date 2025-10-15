import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id: submissionId } = await params;

    // Get submission details and verify ownership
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

    // Verify that this user owns the submission or is a professor
    if (user.role !== 'professor' && submission.student_id !== user.userId) {
      return NextResponse.json(
        { error: 'Unauthorized to view this submission' },
        { status: 403 }
      );
    }

    // Get batch details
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

    // Get professor details
    const { data: professor, error: professorError } = await supabase
      .from('users')
      .select('id, name, email')
      .eq('id', batch.professor_id)
      .single();

    if (professorError) {
      console.error('Error fetching professor:', professorError);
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
        batch,
        professor: professor || null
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