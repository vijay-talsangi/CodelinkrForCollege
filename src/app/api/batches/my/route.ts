import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user || user.role !== 'student') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // For students, get batches they're enrolled in
    // This assumes there's a student_batches table or similar relationship
    // For now, let's get all batches where students can submit
    const { data: batches, error } = await supabase
      .from('batches')
      .select(`
        id,
        name,
        description,
        created_at
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching batches:', error);
      return NextResponse.json(
        { error: 'Failed to fetch batches' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      batches: batches || []
    });

  } catch (error) {
    console.error('Error in batches/my API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}