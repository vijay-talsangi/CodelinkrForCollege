import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user || user.role !== 'professor') {
      return NextResponse.json(
        { error: 'Unauthorized - Professor access required' },
        { status: 403 }
      );
    }

    const { id: batchId } = await params;

    // Fetch all submissions for this batch with student details
    const { data: submissions, error: submissionsError } = await supabaseAdmin
      .from('submissions')
      .select(`
        id,
        title,
        status,
        ai_marks,
        professor_marks,
        created_at,
        language,
        student_id,
        students:student_id (
          id,
          name,
          email,
          prn,
          roll_number
        )
      `)
      .eq('batch_id', batchId)
      .order('title', { ascending: true })
      .order('created_at', { ascending: false });

    if (submissionsError) {
      console.error('Error fetching submissions:', submissionsError);
      return NextResponse.json(
        { error: 'Failed to fetch submissions' },
        { status: 500 }
      );
    }

    // Group submissions by title and create student mapping
    const submissionsGrouped: { [title: string]: any[] } = {};
    const students: { [submissionId: string]: any } = {};

    submissions.forEach((submission: any) => {
      const title = submission.title;
      
      if (!submissionsGrouped[title]) {
        submissionsGrouped[title] = [];
      }

      // Store student info mapped by submission ID
      if (submission.students) {
        students[submission.id] = {
          name: submission.students.name,
          email: submission.students.email,
          prn: submission.students.prn || 'N/A',
          rollNo: submission.students.roll_number || 'N/A'
        };
      }

      submissionsGrouped[title].push({
        id: submission.id,
        status: submission.status,
        ai_marks: submission.ai_marks,
        professor_marks: submission.professor_marks,
        created_at: submission.created_at,
        language: submission.language,
        student_id: submission.student_id
      });
    });

    return NextResponse.json({
      submissionsGrouped,
      students
    });

  } catch (error) {
    console.error('Export API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
