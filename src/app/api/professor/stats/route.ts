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

    // Get professor's batches count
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

    // Get submissions count for professor's batches
    let totalSubmissions = 0;
    let pendingReviews = 0;
    let totalStudents = 0;

    if (batchIds.length > 0) {
      // Get submissions count
      const { data: submissions, error: submissionsError } = await supabase
        .from('submissions')
        .select('id, status')
        .in('batch_id', batchIds);

      if (submissionsError) {
        console.error('Error fetching submissions:', submissionsError);
      } else {
        totalSubmissions = submissions?.length || 0;
        pendingReviews = submissions?.filter(sub => sub.status === 'submitted' || sub.status === 'reviewing').length || 0;
      }

      // Get unique students count across all batches
      const { data: studentSubmissions, error: studentsError } = await supabase
        .from('submissions')
        .select('student_id')
        .in('batch_id', batchIds);

      if (!studentsError && studentSubmissions) {
        const uniqueStudents = new Set(studentSubmissions.map(sub => sub.student_id));
        totalStudents = uniqueStudents.size;
      }
    }

    const stats = {
      totalBatches: batches?.length || 0,
      pendingReviews,
      totalStudents,
      totalSubmissions
    };

    return NextResponse.json({ stats });

  } catch (error) {
    console.error('Error fetching professor stats:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}