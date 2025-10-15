import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET() {
  try {
    // Test database connection by fetching users
    const { data: users, error } = await supabaseAdmin
      .from('users')
      .select('id, email, role')
      .limit(5);

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json({ 
        error: 'Database connection failed',
        details: error.message 
      }, { status: 500 });
    }

    return NextResponse.json({ 
      message: 'Database connected successfully',
      userCount: users?.length || 0,
      users: users || []
    });
  } catch (error) {
    console.error('Test error:', error);
    return NextResponse.json({ 
      error: 'Connection test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}