import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/adminAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

// Prevent Next.js from statically caching this API route
export const dynamic = 'force-dynamic';

export async function GET() {
  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .order('id', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Map Supabase schema to Frontend models
  const mappedQuestions = (data || []).map(row => {
    let opts: { year?: string; exam?: string; en?: string[]; od?: string[] } = {};
    if (typeof row.options === 'string') {
      try { opts = JSON.parse(row.options); } catch { /* ignore */ }
    } else if (row.options) {
      opts = row.options as typeof opts;
    }

    return {
      id: row.id,
      year: opts.year || "2024",
      exam: opts.exam || "OSSC",
      subject: row.topic || "Odisha GK",
      question_en: row.en_question || "",
      question_od: row.od_question || "",
      options_en: opts.en || ["","","",""],
      options_od: opts.od || ["","","",""],
      answer_index: row.correct_idx ?? 0,
      explanation: row.en_explanation || ""
    };
  });

  return NextResponse.json({ questions: mappedQuestions });
}

export async function POST(req: Request) {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const mapToDb = (q: Record<string, unknown>) => {
    // Handle variations in input keys
    const subject = String(q.subject || q.topic || "Unknown");
    const question_en = String(q.question_en || q.question || "");
    const question_od = String(q.question_od || q.question_odia || "");
    const options_en = Array.isArray(q.options_en) ? q.options_en : (Array.isArray(q.options) ? q.options : []);
    const options_od = Array.isArray(q.options_od) ? q.options_od : (Array.isArray(q.options_odia) ? q.options_odia : []);
    const year = String(q.year || q.exam_year || "2024");
    const exam = String(q.exam || q.exam_name || "OSSC");
    const explanation = String(q.explanation || q.en_explanation || "");
    
    // Handle answer index (convert from string or character if needed)
    let answerIndex = q.answer_index as number | undefined;
    if (typeof q.correct_answer === 'string' && q.correct_answer.length === 1) {
      const char = q.correct_answer.toUpperCase();
      if (char >= 'A' && char <= 'D') answerIndex = char.charCodeAt(0) - 65;
    }
    if (answerIndex === undefined) answerIndex = 0;
    else answerIndex = Number(answerIndex);

    return {
      topic: subject,
      diff_level: "Medium",
      en_question: question_en,
      od_question: question_od,
      options: {
        en: options_en,
        od: options_od,
        year: year,
        exam: exam
      },
      correct_idx: answerIndex,
      en_explanation: explanation,
      od_explanation: explanation
    };
  };

  if (Array.isArray(body)) {
    // Bulk insert map
    const rows = body.map(q => mapToDb(q as Record<string, unknown>));
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin.from('questions').insert(rows).select();
    
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const { count } = await supabaseAdmin.from('questions').select('*', { count: 'exact', head: true });
    return NextResponse.json({ message: `Added ${data?.length ?? rows.length} questions successfully`, total: count ?? 0 });
  } else {
    // Single insert
    const row = mapToDb(body as Record<string, unknown>);
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin.from('questions').insert([row]).select().single();
    
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const { count } = await supabaseAdmin.from('questions').select('*', { count: 'exact', head: true });
    return NextResponse.json({ message: 'Question added successfully', question: data, total: count ?? 0 });
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let id: number;
  try {
    ({ id } = await req.json());
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { error } = await supabaseAdmin.from('questions').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { count } = await supabaseAdmin.from('questions').select('*', { count: 'exact', head: true });
  return NextResponse.json({ message: 'Deleted', total: count ?? 0 });
}
