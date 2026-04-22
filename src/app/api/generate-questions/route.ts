import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI((process.env.GEMINI_API_KEY || '').trim());
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

const SYSTEM_PROMPT = `You are an expert exam setter for Odisha State Government exams (OSSC, OSSSC). The user will provide a topic, difficulty level, and a number of questions. Generate high-quality multiple-choice questions. 

Output your response as a valid JSON array of objects. Do not include any markdown styling like \`\`\`json. Each object in the array MUST have the exact following keys: 
- "question_en" (string: English question)
- "question_od" (string: Odia translation of the question)
- "options_en" (array of 4 strings: English options)
- "options_od" (array of 4 strings: Odia options)
- "answer_index" (integer 0-3: The correct option's index)
- "explanation" (string: Brief bilingual explanation of why the answer is correct)`;

export async function POST(req: Request) {
  try {
    const { topic, difficulty, count } = await req.json();

    if (!topic || !difficulty || typeof count !== 'number') {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (count > 10) {
      return NextResponse.json({ error: 'Max 10 questions allowed per request' }, { status: 400 });
    }

    const userPrompt = `Generate ${count} questions on the topic "${topic}" at a "${difficulty}" difficulty level. Ensure accurate translations for English and Odia. Return only the JSON array.`;

    const result = await model.generateContent({
      contents: [
        { role: 'user', parts: [{ text: SYSTEM_PROMPT + '\n\n' + userPrompt }] }
      ],
      generationConfig: {
        temperature: 0.2,
      }
    });

    const textResponse = result.response.text();
    
    // Attempt to parse JSON safely if it wrapped in markdown
    let cleanJson = textResponse?.trim() || "[]";
    if (cleanJson.startsWith('```json')) {
        cleanJson = cleanJson.replace(/```json/g, '').replace(/```/g, '').trim();
    } else if (cleanJson.startsWith('```')) {
        cleanJson = cleanJson.replace(/```/g, '').trim();
    }

    const parsedQuestions = JSON.parse(cleanJson);

    return NextResponse.json({ questions: parsedQuestions }, { status: 200 });

  } catch (error) {
    console.error('AI Generation Error:', error);
    return NextResponse.json({ error: 'Failed to generate questions.' }, { status: 500 });
  }
}
