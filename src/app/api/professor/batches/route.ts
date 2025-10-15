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

    // Get professor's batches with submission counts
    const { data: batches, error: batchesError } = await supabase
      .from('batches')
      .select(`
        id,
        name,
        description,
        created_at
      `)
      .eq('professor_id', user.userId)
      .order('created_at', { ascending: false });

    if (batchesError) {
      console.error('Error fetching batches:', batchesError);
      return NextResponse.json(
        { error: 'Failed to fetch batches' },
        { status: 500 }
      );
    }

    // Get submission counts and student counts for each batch
    const batchesWithStats = await Promise.all(
      (batches || []).map(async (batch) => {
        // Get submissions for this batch
        const { data: submissions, error: submissionsError } = await supabase
          .from('submissions')
          .select('id, status, student_id')
          .eq('batch_id', batch.id);

        let studentCount = 0;
        let pendingCount = 0;
        let completedCount = 0;

        if (!submissionsError && submissions) {
          // Count unique students
          const uniqueStudents = new Set(submissions.map(sub => sub.student_id));
          studentCount = uniqueStudents.size;
          
          // Count pending submissions
          pendingCount = submissions.filter(sub => 
            sub.status === 'submitted' || sub.status === 'reviewing'
          ).length;
          
          // Count completed submissions
          completedCount = submissions.filter(sub => 
            sub.status === 'completed'
          ).length;
        }

        return {
          ...batch,
          studentCount,
          pendingCount,
          completedCount,
          totalSubmissions: submissions?.length || 0
        };
      })
    );

    return NextResponse.json({ batches: batchesWithStats });

  } catch (error) {
    console.error('Error fetching professor batches:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user || user.role !== 'professor') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { name, description } = body;

    if (!name) {
      return NextResponse.json(
        { error: 'Batch name is required' },
        { status: 400 }
      );
    }

    // Insert new batch
    const { data: batch, error: insertError } = await supabase
      .from('batches')
      .insert({
        name,
        description: description || '',
        professor_id: user.userId
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating batch:', insertError);
      return NextResponse.json(
        { error: 'Failed to create batch' },
        { status: 500 }
      );
    }

    return NextResponse.json({ batch });

  } catch (error) {
    console.error('Error creating batch:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}