import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user || user.role !== 'student') {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Get student's submissions with batch information
    const { data: submissions, error } = await supabaseAdmin
      .from('submissions')
      .select(`
        id,
        title,
        code,
        language,
        commit_message,
        status,
        ai_marks,
        professor_marks,
        professor_remarks,
        share_token,
        created_at,
        updated_at,
        batches!inner(
          id,
          name
        )
      `)
      .eq('student_id', user.userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch submissions' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      submissions: submissions?.map((submission: any) => ({
        id: submission.id,
        title: submission.title,
        language: submission.language,
        commit_message: submission.commit_message,
        status: submission.status,
        ai_marks: submission.ai_marks,
        professor_marks: submission.professor_marks,
        professor_remarks: submission.professor_remarks,
        share_token: submission.share_token,
        created_at: submission.created_at,
        updated_at: submission.updated_at,
        batch_name: submission.batches?.name
      })) || []
    });

  } catch (error) {
    console.error('My submissions API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}