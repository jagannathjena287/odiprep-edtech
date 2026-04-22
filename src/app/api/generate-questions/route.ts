import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { CohereClient } from 'cohere-ai';

// Increase serverless function timeout (Netlify/Vercel)
export const maxDuration = 60;

const genAI = new GoogleGenerativeAI((process.env.GEMINI_API_KEY || '').trim());
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" }); // Faster than 2.5-flash

const cohere = new CohereClient({
  token: (process.env.COHERE_API_KEY || '').trim(),
});

const SYSTEM_PROMPT = `You are an expert exam setter for Odisha State Government exams (OSSC, OSSSC). The user will provide a topic, difficulty level, and a number of questions. Generate high-quality multiple-choice questions. 

Output your response as a valid JSON array of objects. Do not include any markdown styling like \`\`\`json. Each object in the array MUST have the exact following keys: 
- "question_en" (string: English question)
- "question_od" (string: Odia translation of the question)
- "options_en" (array of 4 strings: English options)
- "options_od" (array of 4 strings: Odia options)
- "answer_index" (integer 0-3: The correct option's index)
- "explanation" (string: Brief bilingual explanation of why the answer is correct)`;

export async function POST(req: Request) {
  const { topic, difficulty, count, batchIndex = 0 } = await req.json().catch(() => ({}));

  if (!topic || !difficulty || typeof count !== 'number') {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  if (count > 100) {
    return NextResponse.json({ error: 'Max 100 questions allowed per request' }, { status: 400 });
  }
  
  let basePrompt = `Generate ${count} questions on the topic "${topic}" at a "${difficulty}" difficulty level. Ensure accurate translations for English and Odia. Return only the JSON array.`;
  if (batchIndex > 0) {
    basePrompt += ` This is batch #${batchIndex + 1}. Please ensure these questions are entirely new, highly diverse, and do not repeat typical questions from this topic.`;
  }

  try {
    const result = await model.generateContent({
      contents: [
        { role: 'user', parts: [{ text: SYSTEM_PROMPT + '\n\n' + basePrompt }] }
      ],
      generationConfig: {
        temperature: 0.4, // Lower = faster and more consistent output
      }
    });

    const textResponse = result.response.text();
    
    // Ensure we strictly extract the JSON array even if wrapped in conversation
    const match = textResponse?.match(/\[[\s\S]*\]/);
    const cleanJson = match ? match[0] : "[]";

    const parsedQuestions = JSON.parse(cleanJson);
    return NextResponse.json({ questions: parsedQuestions }, { status: 200 });

  } catch (error) {
    console.warn('Gemini API Error, falling back to Cohere...', error);
    
    try {
      const cohereResponse = await cohere.chat({
        model: "command-r-plus-08-2024",
        message: SYSTEM_PROMPT + '\n\n' + basePrompt,
        temperature: 0.7,
        maxTokens: 4000,
      });

      const textResponse = cohereResponse.text;
      
      const matchCohere = textResponse?.match(/\[[\s\S]*\]/);
      const cleanJson = matchCohere ? matchCohere[0] : "[]";

      const parsedQuestions = JSON.parse(cleanJson);
      return NextResponse.json({ questions: parsedQuestions }, { status: 200 });

    } catch (cohereError) {
      console.error('Cohere API Error:', cohereError);
      return NextResponse.json({ error: 'Failed to generate questions. Both AI models are currently unavailable. Cohere Error: ' + (cohereError instanceof Error ? cohereError.message : String(cohereError)) }, { status: 500 });
    }
  }
}
