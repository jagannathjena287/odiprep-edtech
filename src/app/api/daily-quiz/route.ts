import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { DAILY_QUIZ_SOURCES } from '@/lib/dailyQuizGenerator';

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
        if (DAILY_QUIZ_SOURCES[subject]) {
            const backgroundUrl = new URL('/.netlify/functions/generate-daily-background', req.url);
            backgroundUrl.searchParams.set('subject', subject);
            await fetch(backgroundUrl).catch(queueError => {
                console.error(`[Daily Quiz API] Failed to queue ${subject} generation:`, queueError);
            });
        }
        return NextResponse.json({ 
            error: `Today's ${subject} quiz is being generated now. Please try again in about a minute.`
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
