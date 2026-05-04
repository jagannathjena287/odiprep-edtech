"use client";

import { useState, useEffect, useCallback } from "react";
import { ShieldCheck, Plus, Upload, Trash2, Download, Loader2, Lock, BookOpen } from "lucide-react";

type Question = {
  id?: number;
  year: string;
  exam: string;
  subject: string;
  question_en: string;
  question_od: string;
  options_en: string[];
  options_od: string[];
  answer_index: number;
  explanation: string;
};

const EMPTY_Q: Question = {
  year: "2024", exam: "OSSC", subject: "Odisha GK",
  question_en: "", question_od: "",
  options_en: ["", "", "", ""], options_od: ["", "", "", ""],
  answer_index: 0, explanation: "",
};

const EXAMS = ["OSSC", "OSSSC"];
const SUBJECTS = ["Odisha GK", "Indian Polity", "Odisha History", "General Science", "Mathematics", "English", "Computer", "Geography", "Reasoning", "Current Affairs"];

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [pwd, setPwd] = useState("");
  const [loginMsg, setLoginMsg] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [tab, setTab] = useState<"add" | "bulk" | "manage">("add");

  // Add form
  const [form, setForm] = useState<Question>({ ...EMPTY_Q });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  // Bulk
  const [bulkJson, setBulkJson] = useState("");
  const [bulkMsg, setBulkMsg] = useState("");
  const [bulkSaving, setBulkSaving] = useState(false);

  // Manage
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/questions");
      const data = await res.json();
      setQuestions(data.questions || []);
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  useEffect(() => { if (authed && tab === "manage") fetchQuestions(); }, [authed, tab, fetchQuestions]);

  const handleLogin = async () => {
    setLoginMsg("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pwd }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Login failed");
      setAuthed(true);
      setPwd("");
    } catch (error) {
      setLoginMsg(error instanceof Error ? error.message : "Login failed");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleAddSingle = async () => {
    if (!form.question_en.trim()) { setMsg("Question text is required"); return; }
    setSaving(true); setMsg("");
    try {
      const res = await fetch("/api/questions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add question");
      setMsg(`${data.message}. Total questions: ${data.total}`);
      setForm({ ...EMPTY_Q });
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Error saving question");
    }
    setSaving(false);
  };

  const handleBulkUpload = async () => {
    setBulkSaving(true); setBulkMsg("");
    try {
      const parsed = JSON.parse(bulkJson);
      if (!Array.isArray(parsed)) throw new Error("Must be a JSON array");
      const res = await fetch("/api/questions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to upload questions");
      setBulkMsg(`${data.message}. Total: ${data.total}`);
      setBulkJson("");
    } catch (e: unknown) {
      setBulkMsg(e instanceof Error ? e.message : String(e));
    }
    setBulkSaving(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this question?")) return;
    const res = await fetch("/api/questions", {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Failed to delete question");
      return;
    }
    fetchQuestions();
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(questions, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "odiprep_questions.json"; a.click();
  };

  // Login Screen
  if (!authed) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-lg w-full max-w-sm text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Admin Access</h2>
          <p className="text-muted-foreground text-sm mb-6">Enter admin password to manage content.</p>
          <input type="password" value={pwd} onChange={e => setPwd(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleLogin()}
            placeholder="Password" className="w-full px-4 py-3 rounded-lg border border-gray-300 mb-4 focus:outline-none focus:ring-2 focus:ring-primary/50" />
          {loginMsg && <p className="text-red-600 text-sm font-medium mb-4">{loginMsg}</p>}
          <button onClick={handleLogin} disabled={loggingIn} className="w-full bg-primary text-white py-3 rounded-xl font-bold hover:opacity-90 disabled:opacity-70 flex items-center justify-center gap-2">
            {loggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
            Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-violet-100 rounded-xl"><ShieldCheck className="w-8 h-8 text-violet-600" /></div>
        <div>
          <h1 className="text-3xl font-bold">Admin Panel</h1>
          <p className="text-muted-foreground">Add, upload, and manage your question database.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-gray-200 pb-2">
        {([["add", "Add Question", Plus], ["bulk", "Bulk Upload", Upload], ["manage", "Manage", BookOpen]] as const).map(([key, label, Icon]) => (
          <button key={key} onClick={() => setTab(key)} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${tab === key ? "bg-primary text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
            <Icon className="w-4 h-4" />{label}
          </button>
        ))}
      </div>

      {/* ADD TAB */}
      {tab === "add" && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 space-y-5">
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1">Exam</label>
              <select value={form.exam} onChange={e => setForm({...form, exam:e.target.value})} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm">
                {EXAMS.map(x => <option key={x}>{x}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Subject</label>
              <select value={form.subject} onChange={e => setForm({...form, subject:e.target.value})} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm">
                {SUBJECTS.map(x => <option key={x}>{x}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Year</label>
              <input type="text" value={form.year} onChange={e => setForm({...form, year:e.target.value})} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Question (English)</label>
            <textarea value={form.question_en} onChange={e => setForm({...form, question_en:e.target.value})} rows={2} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Question (Odia)</label>
            <textarea value={form.question_od} onChange={e => setForm({...form, question_od:e.target.value})} rows={2} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm" />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {[0,1,2,3].map(i => (
              <div key={i}>
                <label className="block text-sm font-semibold mb-1">Option {String.fromCharCode(65+i)} (EN / OD)</label>
                <input type="text" placeholder="English" value={form.options_en[i]}
                  onChange={e => { const o = [...form.options_en]; o[i] = e.target.value; setForm({...form, options_en:o}); }}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm mb-1" />
                <input type="text" placeholder="Odia" value={form.options_od[i]}
                  onChange={e => { const o = [...form.options_od]; o[i] = e.target.value; setForm({...form, options_od:o}); }}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm" />
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1">Correct Answer</label>
              <select value={form.answer_index} onChange={e => setForm({...form, answer_index:Number(e.target.value)})} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm">
                {["A","B","C","D"].map((l,i) => <option key={i} value={i}>Option {l}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Explanation</label>
              <input type="text" value={form.explanation} onChange={e => setForm({...form, explanation:e.target.value})} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm" />
            </div>
          </div>

          {msg && <p className="text-sm font-medium">{msg}</p>}
          <button onClick={handleAddSingle} disabled={saving} className="w-full bg-primary text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-70">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" />Saving...</> : <><Plus className="w-4 h-4" />Add Question</>}
          </button>
        </div>
      )}

      {/* BULK TAB */}
      {tab === "bulk" && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 space-y-5">
          <p className="text-sm text-muted-foreground">Paste a <strong>JSON array</strong> of questions below. Each object needs: <code>year, exam, subject, question_en, question_od, options_en, options_od, answer_index, explanation</code>.</p>
          <p className="text-xs text-muted-foreground bg-gray-50 p-3 rounded-lg">
            💡 <strong>Tip:</strong> Use ChatGPT or Gemini to generate this JSON. Prompt: <em>&quot;Generate 20 MCQ questions for OSSC exam on Indian History. Output as JSON array with keys: year, exam, subject, question_en, question_od, options_en (4 items), options_od (4 items), answer_index (0-3), explanation.&quot;</em>
          </p>
          <textarea value={bulkJson} onChange={e => setBulkJson(e.target.value)} rows={12} placeholder='[{"year":"2024","exam":"OSSC","subject":"Odisha GK","question_en":"...","question_od":"...","options_en":["A","B","C","D"],"options_od":["A","B","C","D"],"answer_index":0,"explanation":"..."}]'
            className="w-full px-4 py-3 rounded-lg border border-gray-300 text-sm font-mono" />
          {bulkMsg && <p className="text-sm font-medium">{bulkMsg}</p>}
          <button onClick={handleBulkUpload} disabled={bulkSaving} className="w-full bg-violet-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-70">
            {bulkSaving ? <><Loader2 className="w-4 h-4 animate-spin" />Uploading...</> : <><Upload className="w-4 h-4" />Upload All Questions</>}
          </button>
        </div>
      )}

      {/* MANAGE TAB */}
      {tab === "manage" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground font-semibold">{questions.length} questions in database</p>
            <button onClick={handleExport} disabled={questions.length === 0} className="flex items-center gap-2 text-sm bg-gray-100 px-4 py-2 rounded-lg font-medium hover:bg-gray-200 disabled:opacity-50">
              <Download className="w-4 h-4" />Export JSON
            </button>
          </div>
          {loading ? (
            <div className="text-center py-16 text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />Loading...</div>
          ) : questions.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">No questions yet. Use &quot;Add Question&quot; or &quot;Bulk Upload&quot; to get started.</div>
          ) : (
            questions.map(q => (
              <div key={q.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-start justify-between gap-3">
                <div className="flex-grow">
                  <p className="font-medium text-sm">{q.question_en}</p>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    <span className="text-xs font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full">{q.exam}</span>
                    <span className="text-xs font-semibold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{q.subject}</span>
                    <span className="text-xs font-semibold bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{q.year}</span>
                    <span className="text-xs font-semibold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Ans: {String.fromCharCode(65 + q.answer_index)}</span>
                  </div>
                </div>
                <button onClick={() => handleDelete(q.id!)} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
