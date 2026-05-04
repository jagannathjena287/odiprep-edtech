import * as cheerio from "cheerio";
import { CohereClient } from "cohere-ai";
import { GoogleGenerativeAI } from "@google/generative-ai";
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

const gemini = new GoogleGenerativeAI((process.env.GEMINI_API_KEY || "").trim());
const geminiModel = gemini.getGenerativeModel({ model: "gemini-2.0-flash" });

export type DailyQuizResult = {
  subject: string;
  success: boolean;
  count?: number;
  error?: string;
};

const FALLBACK_QUESTIONS: Record<string, unknown[]> = {
  Arithmetic: [
    { question_en: "What is 15% of 300?", question_od: "300 ର 15% କେତେ?", options_en: ["35", "40", "45", "50"], options_od: ["35", "40", "45", "50"], answer_index: 2, explanation: "15% of 300 = 45." },
    { question_en: "Find the HCF of 24 and 36.", question_od: "24 ଓ 36 ର HCF କେତେ?", options_en: ["6", "8", "12", "18"], options_od: ["6", "8", "12", "18"], answer_index: 2, explanation: "The greatest common factor of 24 and 36 is 12." },
    { question_en: "What is the LCM of 12 and 18?", question_od: "12 ଓ 18 ର LCM କେତେ?", options_en: ["24", "36", "48", "72"], options_od: ["24", "36", "48", "72"], answer_index: 1, explanation: "LCM(12, 18) = 36." },
    { question_en: "A train travels 150 m in 15 seconds. What is its speed?", question_od: "ଏକ ଟ୍ରେନ୍ 15 ସେକେଣ୍ଡରେ 150 ମିଟର ଯାଏ। ବେଗ କେତେ?", options_en: ["5 m/s", "10 m/s", "15 m/s", "20 m/s"], options_od: ["5 m/s", "10 m/s", "15 m/s", "20 m/s"], answer_index: 1, explanation: "Speed = distance/time = 150/15 = 10 m/s." },
    { question_en: "If x + y = 10 and x - y = 4, what is x?", question_od: "ଯଦି x + y = 10 ଓ x - y = 4, x କେତେ?", options_en: ["5", "6", "7", "8"], options_od: ["5", "6", "7", "8"], answer_index: 2, explanation: "Adding both equations gives 2x = 14, so x = 7." },
    { question_en: "What is 25% of 640?", question_od: "640 ର 25% କେତେ?", options_en: ["150", "160", "170", "180"], options_od: ["150", "160", "170", "180"], answer_index: 1, explanation: "One fourth of 640 is 160." },
    { question_en: "What is the average of 10, 20, 30, 40 and 50?", question_od: "10, 20, 30, 40, 50 ର ହାରାହାରି କେତେ?", options_en: ["25", "30", "35", "40"], options_od: ["25", "30", "35", "40"], answer_index: 1, explanation: "The sum is 150 and 150/5 = 30." },
    { question_en: "A man walks 4 km north and 3 km east. How far is he from the start?", question_od: "ଜଣେ 4 କିମି ଉତ୍ତର ଓ 3 କିମି ପୂର୍ବକୁ ଯାଏ। ଆରମ୍ଭରୁ ଦୂରତା କେତେ?", options_en: ["5 km", "6 km", "7 km", "8 km"], options_od: ["5 km", "6 km", "7 km", "8 km"], answer_index: 0, explanation: "By Pythagoras, distance = sqrt(4^2 + 3^2) = 5 km." },
    { question_en: "If a shirt costs Rs. 800 after a 20% discount, what was the original price?", question_od: "20% ରିହାତି ପରେ ଦାମ Rs. 800 ହେଲେ ମୂଳ ଦାମ କେତେ?", options_en: ["Rs. 900", "Rs. 960", "Rs. 1000", "Rs. 1200"], options_od: ["Rs. 900", "Rs. 960", "Rs. 1000", "Rs. 1200"], answer_index: 2, explanation: "800 is 80% of the original price, so original price = 1000." },
    { question_en: "What is the simple interest on Rs. 5000 at 8% for 3 years?", question_od: "Rs. 5000 ଉପରେ 8% ହାରରେ 3 ବର୍ଷର ସରଳ ସୁଧ କେତେ?", options_en: ["Rs. 1000", "Rs. 1100", "Rs. 1200", "Rs. 1300"], options_od: ["Rs. 1000", "Rs. 1100", "Rs. 1200", "Rs. 1300"], answer_index: 2, explanation: "SI = PRT/100 = 5000*8*3/100 = 1200." },
  ],
};

export function getDailyQuizSubjects() {
  return Object.keys(DAILY_QUIZ_SOURCES);
}

function parseQuestionArray(text: string) {
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) return parsed;
    if (Array.isArray(parsed.questions)) return parsed.questions;
  } catch {
    // Fall through to extracting a top-level array from chatty model output.
  }

  const start = trimmed.indexOf("[");
  const end = trimmed.lastIndexOf("]");
  if (start >= 0 && end > start) {
    const parsed = JSON.parse(trimmed.slice(start, end + 1));
    if (Array.isArray(parsed)) return parsed;
  }

  throw new Error("AI returned invalid question JSON.");
}

async function generateQuestionsFromText(prompt: string) {
  if (process.env.GEMINI_API_KEY?.trim()) {
    try {
      const result = await geminiModel.generateContent({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 5000,
          responseMimeType: "application/json",
        },
      });
      return parseQuestionArray(result.response.text());
    } catch (error) {
      console.warn("Gemini daily quiz generation failed, falling back to Cohere:", error);
    }
  }

  const cohereResponse = await cohere.chat({
    model: "command-r-plus-08-2024",
    message: prompt,
    temperature: 0.1,
    maxTokens: 4000,
  });
  return parseQuestionArray(cohereResponse.text || "");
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
  let parsedQuestions: unknown[];
  try {
    parsedQuestions = await generateQuestionsFromText(extractorPrompt);
  } catch (error) {
    console.warn(`[Cron] AI extraction failed for ${subject}, using fallback questions:`, error);
    parsedQuestions = FALLBACK_QUESTIONS[subject] || [];
  }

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
