import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// High cache revalidation so the server isn't bombarded by DB queries unnecessarily
export const revalidate = 600; 

export async function POST(req: Request) {
  try {
    const { subject } = await req.json();

    if (!subject) {
      return NextResponse.json({ error: 'Missing subject field' }, { status: 400 });
    }

    const todayDate = new Date().toISOString().split('T')[0];

    // Read directly from Supabase! 0 Scraping = Instant Speed!
    const { data, error } = await supabase
        .from('daily_quizzes')
        .select('*')
        .eq('date', todayDate)
        .eq('subject', subject)
        .single(); // Grab precisely today's subject

    if (error || !data) {
        console.warn(`[Daily Quiz API] No pre-generated data found for ${subject} on ${todayDate}`);
        return NextResponse.json({ 
            error: `I'm sorry! The automated morning cron job hasn't run yet today for ${subject}. Please tell the Admin to trigger the daily scrape route!` 
        }, { status: 404 });
    }

    return NextResponse.json({ 
        source: data.source_url,
        questions: data.questions 
    }, { status: 200 });

  } catch (error) {
    console.error('Daily Quiz Fetch Error:', error);
    return NextResponse.json({ error: 'Failed to retrieve daily questions.' }, { status: 500 });
  }
}
