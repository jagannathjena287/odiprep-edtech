import { NextResponse } from 'next/server';
import { DAILY_QUIZ_SOURCES } from '@/lib/dailyQuizGenerator';

// High timeout for serverless environments
export const maxDuration = 300; 

// Global CRON Hook (Triggered by Vercel Cron or Manual GET)
export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    const { searchParams } = new URL(req.url);
    
    // Vercel securely injects CRON_SECRET. We verify it to prevent abuse.
    if (
        process.env.CRON_SECRET && 
        authHeader !== `Bearer ${process.env.CRON_SECRET}` && 
        searchParams.get('secret') !== process.env.CRON_SECRET
    ) {
        return NextResponse.json({ error: 'Unauthorized CRON request' }, { status: 401 });
    }

    const targetSubject = searchParams.get("subject"); // Optional: run only 1 specific subject to prevent timeout

    if (targetSubject && !DAILY_QUIZ_SOURCES[targetSubject]) {
      return NextResponse.json({ error: 'Unknown subject' }, { status: 400 });
    }

    const backgroundUrl = new URL('/.netlify/functions/generate-daily-background', req.url);
    if (targetSubject) backgroundUrl.searchParams.set('subject', targetSubject);

    const queueRes = await fetch(backgroundUrl);
    if (!queueRes.ok && queueRes.status !== 202) {
      return NextResponse.json({ error: 'Failed to queue daily quiz generation' }, { status: 502 });
    }

    return NextResponse.json({ message: "Daily quiz generation queued successfully." }, { status: 202 });

  } catch (error) {
    console.error('Critical Cron Pipeline Error:', error);
    return NextResponse.json({ error: 'Failed to run daily pipeline. ' + (error instanceof Error ? error.message : String(error)) }, { status: 500 });
  }
}
