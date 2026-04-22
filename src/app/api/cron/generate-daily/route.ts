import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import { CohereClient } from 'cohere-ai';
import { supabase } from '@/lib/supabase';

// High timeout for serverless environments
export const maxDuration = 300; 

// Netlify Native Cron Schedule (Runs daily at 2:00 AM UTC)
export const config = {
  schedule: "0 2 * * *"
};

const cohere = new CohereClient({
  token: (process.env.COHERE_API_KEY || '').trim(),
});

const SOURCES: Record<string, string[]> = {
  "General Knowledge": ["https://en.wikipedia.org/wiki/Odisha", "https://en.wikipedia.org/wiki/History_of_Odisha"],
  "Computer": ["https://en.wikipedia.org/wiki/Computer_hardware", "https://en.wikipedia.org/wiki/Computing"],
  "Arithmetic": ["https://en.wikipedia.org/wiki/Arithmetic", "https://en.wikipedia.org/wiki/Algebra"],
  "English": ["https://en.wikipedia.org/wiki/English_grammar", "https://en.wikipedia.org/wiki/Vocabulary"],
  "Odia": ["https://en.wikipedia.org/wiki/Odia_language"]
};

// Generates a single subject and pushes to Supabase
async function generateAndStoreSubject(subject: string) {
    const urlPool = SOURCES[subject];
    const targetUrl = urlPool[Math.floor(Math.random() * urlPool.length)];

    console.log(`[Cron] Fetching Source for ${subject}: ${targetUrl}`);
    const fetchRes = await fetch(targetUrl, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
    if (!fetchRes.ok) throw new Error("Failed to fetch source website: " + fetchRes.statusText);
    
    const html = await fetchRes.text();
    const $ = cheerio.load(html);
    $('script, style, nav, footer, header, noscript, iframe').remove();
    const rawText = $('body').text().replace(/\s+/g, ' ').trim().slice(0, 25000);

    const EXTRACTOR_PROMPT = `You are a pure data extractor. Below is raw text scraped from a website about ${subject}. Your job is ONLY to extract 10 distinct, factual, high-quality multiple-choice questions based STRICTLY on the information found within this text. Do not invent any historical or factual data outside of the text provided.
    
Format your output exactly as a JSON array of objects with the keys:
- "question_en" (string)
- "question_od" (string: Exact Odia translation)
- "options_en" (array of 4 string options)
- "options_od" (array of 4 string options: Odia translation)
- "answer_index" (integer 0-3)
- "explanation" (string: short explanation grounded in the text)

Raw Scraped Text (Source: ${targetUrl}):
${rawText}
`;
    console.log(`[Cron] Executing AI Extraction for ${subject}...`);
    const cohereResponse = await cohere.chat({
      model: "command-r-plus-08-2024",
      message: EXTRACTOR_PROMPT,
      temperature: 0.1,
      maxTokens: 4000
    });

    const match = cohereResponse.text?.match(/\[[\s\S]*\]/);
    const parsedQuestions = JSON.parse(match ? match[0] : "[]");

    if (!parsedQuestions || parsedQuestions.length === 0) {
        throw new Error("AI failed to extract any questions.");
    }

    // Push explicitly to Supabase
    const { error: dbError } = await supabase.from('daily_quizzes').upsert({
        date: new Date().toISOString().split('T')[0], // UTC Date
        subject: subject,
        source_url: targetUrl,
        questions: parsedQuestions
    }, { onConflict: 'date,subject' });

    if (dbError) throw new Error("Database Write Failed: " + dbError.message);
    
    return { subject, success: true, count: parsedQuestions.length };
}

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
    const results = [];

    if (targetSubject && SOURCES[targetSubject]) {
       // Run Single
       results.push(await generateAndStoreSubject(targetSubject));
    } else {
       // Run All Sequentially (To avoid Cohere Trial Rate Limits)
       for (const sub of Object.keys(SOURCES)) {
         try {
             results.push(await generateAndStoreSubject(sub));
         } catch (e: any) {
             console.error(`Failed on ${sub}:`, e);
             results.push({ subject: sub, success: false, error: String(e) });
         }
       }
    }

    return NextResponse.json({ message: "Daily Quizzes Synced Successfully!", results }, { status: 200 });

  } catch (error) {
    console.error('Critical Cron Pipeline Error:', error);
    return NextResponse.json({ error: 'Failed to run daily pipeline. ' + (error instanceof Error ? error.message : String(error)) }, { status: 500 });
  }
}
