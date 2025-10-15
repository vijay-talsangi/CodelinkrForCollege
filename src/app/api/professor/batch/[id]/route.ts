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

    const { id: batchId } = await params;

    // Get batch details and verify ownership
    const { data: batch, error: batchError } = await supabase
      .from('batches')
      .select('*')
      .eq('id', batchId)
      .eq('professor_id', user.userId)
      .single();

    if (batchError || !batch) {
      return NextResponse.json(
        { error: 'Batch not found or access denied' },
        { status: 404 }
      );
    }

    // Get all submissions for this batch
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
        language
      `)
      .eq('batch_id', batchId)
      .order('created_at', { ascending: false });

    if (submissionsError) {
      console.error('Error fetching submissions:', submissionsError);
      return NextResponse.json(
        { error: 'Failed to fetch submissions' },
        { status: 500 }
      );
    }

    // Get user details for each submission and calculate stats
    const submissionsWithUserData = await Promise.all(
      (submissions || []).map(async (submission) => {
        // Get user details
        const { data: user } = await supabase
          .from('users')
          .select('name, email')
          .eq('id', submission.student_id)
          .single();

        return {
          id: submission.id,
          title: submission.title,
          status: submission.status,
          aiMarks: submission.ai_marks,
          professorMarks: submission.professor_marks,
          studentName: user?.name || 'Unknown',
          studentEmail: user?.email || '',
          language: submission.language,
          submittedAt: submission.created_at,
          timeAgo: getTimeAgo(new Date(submission.created_at))
        };
      })
    );

    // Calculate batch statistics
    const totalSubmissions = submissionsWithUserData.length;
    const uniqueStudents = new Set(submissions?.map(sub => sub.student_id) || []);
    const totalStudents = uniqueStudents.size;
    
    const pendingSubmissions = submissionsWithUserData.filter(
      sub => sub.status === 'submitted' || sub.status === 'reviewing'
    ).length;
    
    const completedSubmissions = submissionsWithUserData.filter(
      sub => sub.status === 'completed'
    ).length;

    // Calculate average scores
    const aiScores = submissionsWithUserData
      .filter(sub => sub.aiMarks !== null)
      .map(sub => sub.aiMarks);
    const averageAiScore = aiScores.length > 0 
      ? aiScores.reduce((acc: number, score: number) => acc + score, 0) / aiScores.length 
      : 0;

    const professorScores = submissionsWithUserData
      .filter(sub => sub.professorMarks !== null)
      .map(sub => sub.professorMarks);
    const averageProfessorScore = professorScores.length > 0 
      ? professorScores.reduce((acc: number, score: number) => acc + score, 0) / professorScores.length 
      : 0;

    const stats = {
      totalSubmissions,
      totalStudents,
      pendingSubmissions,
      completedSubmissions,
      averageAiScore,
      averageProfessorScore
    };

    return NextResponse.json({
      batch,
      submissions: submissionsWithUserData,
      stats
    });

  } catch (error) {
    console.error('Error fetching batch details:', error);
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