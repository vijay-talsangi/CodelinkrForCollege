import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user || user.role !== 'professor') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get professor's batches first
    const { data: batches, error: batchesError } = await supabase
      .from('batches')
      .select('id')
      .eq('professor_id', user.userId);

    if (batchesError) {
      console.error('Error fetching batches:', batchesError);
      return NextResponse.json(
        { error: 'Failed to fetch batches' },
        { status: 500 }
      );
    }

    const batchIds = batches?.map(batch => batch.id) || [];

    if (batchIds.length === 0) {
      return NextResponse.json({ submissions: [] });
    }

    // Get recent submissions for professor's batches
    const { data: submissions, error: submissionsError } = await supabase
      .from('submissions')
      .select(`
        id,
        title,
        status,
        ai_marks,
        professor_marks,
        created_at,
        student_id,
        batch_id
      `)
      .in('batch_id', batchIds)
      .order('created_at', { ascending: false })
      .limit(10);

    if (submissionsError) {
      console.error('Error fetching submissions:', submissionsError);
      return NextResponse.json(
        { error: 'Failed to fetch submissions' },
        { status: 500 }
      );
    }

    // Get user and batch details for each submission
    const formattedSubmissions = await Promise.all(
      (submissions || []).map(async (submission) => {
        // Get user details
        const { data: user } = await supabase
          .from('users')
          .select('name, email')
          .eq('id', submission.student_id)
          .single();

        // Get batch details
        const { data: batch } = await supabase
          .from('batches')
          .select('name')
          .eq('id', submission.batch_id)
          .single();

        return {
          id: submission.id,
          title: submission.title,
          status: submission.status,
          aiMarks: submission.ai_marks,
          professorMarks: submission.professor_marks,
          studentName: user?.name || 'Unknown',
          studentEmail: user?.email || '',
          batchName: batch?.name || 'Unknown Batch',
          submittedAt: submission.created_at,
          // Calculate time ago
          timeAgo: getTimeAgo(new Date(submission.created_at))
        };
      })
    );

    return NextResponse.json({ submissions: formattedSubmissions });

  } catch (error) {
    console.error('Error fetching recent submissions:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMinutes < 1) {
    return 'Just now';
  } else if (diffMinutes < 60) {
    return `${diffMinutes} minutes ago`;
  } else if (diffHours < 24) {
    return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  } else {
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  }
}