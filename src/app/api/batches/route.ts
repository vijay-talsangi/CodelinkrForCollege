import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Get all batches for dropdown selection
    const { data: batches, error } = await supabaseAdmin
      .from('batches')
      .select(`
        id,
        name,
        description,
        professor_id
      `)
      .order('name');

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch batches' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      batches: batches?.map((batch: any) => ({
        id: batch.id,
        name: batch.name,
        description: batch.description,
        professor_id: batch.professor_id
      })) || []
    });

  } catch (error) {
    console.error('Batches API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}