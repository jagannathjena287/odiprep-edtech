"use client";

import { useState, useEffect, useCallback } from "react";
import { ClipboardList, Clock, CheckCircle2, XCircle, Languages, ArrowRight } from "lucide-react";
import { ALL_MOCK_TESTS, MockTestMeta, MockQuestion } from "./data";

type TestState = "list" | "running" | "review";

export default function MockTestsPage() {
  const [testState, setTestState] = useState<TestState>("list");
  const [activeTest, setActiveTest] = useState<MockTestMeta | null>(null);
  const [questions, setQuestions] = useState<MockQuestion[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [lang, setLang] = useState<"en" | "od">("en");

  useEffect(() => {
    if (testState !== "running" || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearInterval(timer); setTestState("review"); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [testState, timeLeft]);

  const startTest = useCallback((test: MockTestMeta) => {
    setActiveTest(test);
    setQuestions(test.questions);
    setCurrentQ(0);
    setAnswers({});
    setTimeLeft(test.duration * 60);
    setTestState("running");
  }, []);

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const score = questions.reduce((acc, q, idx) => acc + (answers[idx] === q.answer_index ? 1 : 0), 0);

  if (testState === "list") {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-3 bg-emerald-100 rounded-xl"><ClipboardList className="w-8 h-8 text-emerald-600" /></div>
          <div>
            <h1 className="text-3xl font-bold">Mock Tests</h1>
            <p className="text-muted-foreground">Take timed, full-length mock exams to prepare for the real thing.</p>
          </div>
        </div>
        <div className="space-y-4">
          {ALL_MOCK_TESTS.map(test => (
            <div key={test.id} className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-md transition-shadow">
              <div>
                <h3 className="font-bold text-lg">{test.title}</h3>
                <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{test.duration} mins</span>
                  <span>{test.questions.length} questions</span>
                </div>
                <div className="flex gap-2 mt-2">
                  {test.tags.map(t => <span key={t} className="text-xs font-semibold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">{t}</span>)}
                </div>
              </div>
              <button onClick={() => startTest(test)} className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-700 transition-colors shrink-0">
                Start Test <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (testState === "running") {
    const q = questions[currentQ];
    const answeredCount = Object.keys(answers).length;
    return (
      <div className="max-w-4xl mx-auto px-4 py-4">
        <div className="sticky top-16 z-40 bg-white border border-gray-200 rounded-xl px-5 py-3 mb-6 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <span className="font-bold text-lg hidden sm:inline">{activeTest?.title}</span>
            <button onClick={() => setLang(l => l === "en" ? "od" : "en")} className="flex items-center gap-1 text-xs border border-gray-300 px-2 py-1 rounded-md hover:bg-gray-50">
              <Languages className="w-3 h-3" />{lang === "en" ? "ଓଡ଼ିଆ" : "ENG"}
            </button>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{answeredCount}/{questions.length}</span>
            <span className={`font-mono font-bold text-lg px-3 py-1 rounded-lg ${timeLeft <= 60 ? "bg-red-100 text-red-700 animate-pulse" : "bg-gray-100"}`}>
              <Clock className="w-4 h-4 inline mr-1" />{formatTime(timeLeft)}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mb-6">
          {questions.map((_, idx) => (
            <button key={idx} onClick={() => setCurrentQ(idx)}
              className={`w-9 h-9 rounded-lg text-sm font-bold transition-all ${currentQ === idx ? "bg-primary text-white ring-2 ring-primary/30" : answers[idx] !== undefined ? "bg-emerald-500 text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}>
              {idx + 1}
            </button>
          ))}
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8">
          <div className="text-sm text-muted-foreground font-semibold mb-4">Question {currentQ + 1} of {questions.length}</div>
          <h2 className="text-xl md:text-2xl font-medium mb-8 leading-relaxed">{lang === "en" ? q.question_en : q.question_od}</h2>
          <div className="space-y-3">
            {(lang === "en" ? q.options_en : q.options_od).map((opt, idx) => (
              <button key={idx} onClick={() => setAnswers(prev => ({ ...prev, [currentQ]: idx }))}
                className={`w-full text-left px-5 py-4 rounded-xl border-2 transition-all ${answers[currentQ] === idx ? "border-primary bg-primary/5 font-semibold text-primary" : "border-gray-200 hover:border-primary/40 hover:bg-gray-50"}`}>
                <span className="inline-block w-8 font-bold opacity-50">{String.fromCharCode(65 + idx)}.</span>{opt}
              </button>
            ))}
          </div>
          <div className="mt-10 flex justify-between border-t border-gray-100 pt-6">
            <button disabled={currentQ === 0} onClick={() => setCurrentQ(p => p - 1)} className="px-6 py-2.5 rounded-lg border border-gray-300 font-medium hover:bg-gray-50 disabled:opacity-50">Previous</button>
            {currentQ < questions.length - 1 ? (
              <button onClick={() => setCurrentQ(p => p + 1)} className="px-6 py-2.5 rounded-lg bg-gray-900 text-white font-medium hover:opacity-90">Next</button>
            ) : (
              <button onClick={() => setTestState("review")} className="px-6 py-2.5 rounded-lg bg-emerald-600 text-white font-bold shadow-lg shadow-emerald-300 hover:opacity-90">Submit Test</button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="text-center mb-10">
        <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4"><ClipboardList className="w-12 h-12 text-emerald-600" /></div>
        <h2 className="text-3xl font-bold mb-2">Mock Test Complete!</h2>
        <p className="text-xl">You scored <span className="text-emerald-600 font-black">{score}</span> out of {questions.length}</p>
        <p className="text-muted-foreground mt-1">Time taken: {formatTime((activeTest?.duration ?? 0) * 60 - timeLeft)}</p>
      </div>
      <div className="space-y-6">
        {questions.map((q, idx) => {
          const userAnswer = answers[idx];
          const isCorrect = userAnswer === q.answer_index;
          return (
            <div key={idx} className={`p-5 rounded-xl border ${isCorrect ? "border-green-200 bg-green-50/30" : "border-red-200 bg-red-50/30"}`}>
              <div className="flex items-start gap-2 mb-3">
                {isCorrect ? <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 shrink-0" /> : <XCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />}
                <p className="font-semibold">Q{idx + 1}. {q.question_en}</p>
              </div>
              <p className={`mb-2 text-sm ${isCorrect ? "text-green-700 font-bold" : "text-red-600 font-bold"}`}>
                Your Answer: {userAnswer !== undefined ? q.options_en[userAnswer] : "Skipped"}
              </p>
              {!isCorrect && <p className="text-sm text-green-700 font-bold mb-3">Correct Answer: {q.options_en[q.answer_index]}</p>}
              <div className="mt-3 p-4 bg-white rounded-lg border border-gray-100 text-sm text-muted-foreground">
                <strong className="text-foreground">Explanation:</strong> {q.explanation}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex justify-center mt-10">
        <button onClick={() => { setTestState("list"); setActiveTest(null); }} className="px-8 py-3 rounded-xl bg-gray-900 text-white font-bold">Back to Tests</button>
      </div>
    </div>
  );
}
