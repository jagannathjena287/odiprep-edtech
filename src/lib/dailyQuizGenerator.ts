import * as cheerio from "cheerio";
import { CohereClient } from "cohere-ai";
import { getSupabaseAdmin } from "./supabaseAdmin";

export const DAILY_QUIZ_SOURCES: Record<string, string[]> = {
  "General Knowledge": ["https://en.wikipedia.org/wiki/Odisha", "https://en.wikipedia.org/wiki/History_of_Odisha"],
  Computer: ["https://en.wikipedia.org/wiki/Computer_hardware", "https://en.wikipedia.org/wiki/Computing"],
  Arithmetic: ["https://en.wikipedia.org/wiki/Arithmetic", "https://en.wikipedia.org/wiki/Algebra"],
  English: ["https://en.wikipedia.org/wiki/English_grammar", "https://en.wikipedia.org/wiki/Vocabulary"],
  Odia: ["https://en.wikipedia.org/wiki/Odia_language"],
};

const cohere = new CohereClient({
  token: (process.env.COHERE_API_KEY || "").trim(),
});

export type DailyQuizResult = {
  subject: string;
  success: boolean;
  count?: number;
  error?: string;
};

export function getDailyQuizSubjects() {
  return Object.keys(DAILY_QUIZ_SOURCES);
}

export async function generateAndStoreSubject(subject: string): Promise<DailyQuizResult> {
  const urlPool = DAILY_QUIZ_SOURCES[subject];
  if (!urlPool) throw new Error(`Unknown subject: ${subject}`);

  const targetUrl = urlPool[Math.floor(Math.random() * urlPool.length)];

  console.log(`[Cron] Fetching Source for ${subject}: ${targetUrl}`);
  const fetchRes = await fetch(targetUrl, {
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
  });
  if (!fetchRes.ok) throw new Error("Failed to fetch source website: " + fetchRes.statusText);

  const html = await fetchRes.text();
  const $ = cheerio.load(html);
  $("script, style, nav, footer, header, noscript, iframe").remove();
  const rawText = $("body").text().replace(/\s+/g, " ").trim().slice(0, 25000);

  const extractorPrompt = `You are a pure data extractor. Below is raw text scraped from a website about ${subject}. Your job is ONLY to extract 10 distinct, factual, high-quality multiple-choice questions based STRICTLY on the information found within this text. Do not invent any historical or factual data outside of the text provided.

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
    message: extractorPrompt,
    temperature: 0.1,
    maxTokens: 4000,
  });

  const match = cohereResponse.text?.match(/\[[\s\S]*\]/);
  const parsedQuestions = JSON.parse(match ? match[0] : "[]");

  if (!Array.isArray(parsedQuestions) || parsedQuestions.length === 0) {
    throw new Error("AI failed to extract any questions.");
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { error: dbError } = await supabaseAdmin.from("daily_quizzes").upsert(
    {
      date: new Date().toISOString().split("T")[0],
      subject,
      source_url: targetUrl,
      questions: parsedQuestions,
    },
    { onConflict: "date,subject" },
  );

  if (dbError) throw new Error("Database Write Failed: " + dbError.message);

  return { subject, success: true, count: parsedQuestions.length };
}

export async function runDailyQuizSync(targetSubject?: string | null) {
  if (targetSubject) {
    return [await generateAndStoreSubject(targetSubject)];
  }

  const results: DailyQuizResult[] = [];
  for (const subject of getDailyQuizSubjects()) {
    try {
      results.push(await generateAndStoreSubject(subject));
    } catch (error) {
      console.error(`Failed on ${subject}:`, error);
      results.push({
        subject,
        success: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return results;
}
