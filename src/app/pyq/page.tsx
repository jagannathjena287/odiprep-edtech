"use client";

import { useState, useEffect } from "react";
import { BookOpen, Search, ChevronRight, Languages, CheckCircle2, XCircle } from "lucide-react";
import { PYQ_DATA } from "./data";
import { PYQuestion } from "./types";

export default function PYQPage() {
  const [search, setSearch] = useState("");
  const [filterExam, setFilterExam] = useState("");
  const [filterSubject, setFilterSubject] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [lang, setLang] = useState<"en" | "od">("en");
  const [expandedIds, setExpandedIds] = useState<number[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [allQuestions, setAllQuestions] = useState<PYQuestion[]>(PYQ_DATA);
  const [loading, setLoading] = useState(true);

  // Predefined filter options
  const PREDEFINED_EXAMS = ["OSSC", "OSSSC"];
  const PREDEFINED_SUBJECTS = ["Odisha GK", "Indian Polity", "Odisha History", "General Science", "Mathematics", "English", "Computer", "Geography"];
  const PREDEFINED_YEARS = ["2023", "2022", "2021", "2020", "2019"];

  const [exams, setExams] = useState([...PREDEFINED_EXAMS, "Other"]);
  const [subjects, setSubjects] = useState([...PREDEFINED_SUBJECTS, "Other"]);
  const [years, setYears] = useState([...PREDEFINED_YEARS, "Other"]);

  useEffect(() => {
    fetch("/api/questions")
      .then(r => {
        if (!r.ok) throw new Error("Failed to fetch");
        return r.json();
      })
      .then(data => {
        if (data.questions?.length > 0) {
          const adminQs = data.questions.map((q: PYQuestion) => ({ ...q, id: q.id + 10000 }));
          const combined = [...PYQ_DATA, ...adminQs];
          setAllQuestions(combined);
          
          // Here we could update dynamic arrays, but since we rely on PREDEFINED and "Other", 
          // we keep the static lists plus "Other" as the options. 
          // If you wanted dynamic arrays, we would union them here, but the user explicitly
          // wants predefined lists + "Other".
          setExams([...PREDEFINED_EXAMS, "Other"]);
          setSubjects([...PREDEFINED_SUBJECTS, "Other"]);
          setYears([...PREDEFINED_YEARS, "Other"]);
        }
      })
      .catch(e => console.error("Error loading questions:", e))
      .finally(() => setLoading(false));
  }, []);

  const hasSelectedFilters = filterExam !== "" || filterSubject !== "" || filterYear !== "";

  const filtered = allQuestions.filter(q => {
    if (filterExam) {
      if (filterExam === "Other") {
        if (PREDEFINED_EXAMS.includes(q.exam)) return false;
      } else if (q.exam !== filterExam) return false;
    }
    
    if (filterSubject) {
      if (filterSubject === "Other") {
        if (PREDEFINED_SUBJECTS.includes(q.subject)) return false;
      } else if (q.subject !== filterSubject) return false;
    }
    
    if (filterYear) {
      if (filterYear === "Other") {
        if (PREDEFINED_YEARS.includes(q.year)) return false;
      } else if (q.year !== filterYear) return false;
    }

    if (search.trim()) {
      const s = search.toLowerCase();
      return q.question_en.toLowerCase().includes(s) || q.subject.toLowerCase().includes(s);
    }
    return true;
  });

  const handleSelect = (qId: number, optIdx: number) => {
    // Only register answer if not previously answered
    if (selectedAnswers[qId] !== undefined) return;
    
    setSelectedAnswers(prev => ({ ...prev, [qId]: optIdx }));
    
    // Auto-advance after 2 seconds
    setTimeout(() => {
      const currentIndex = filtered.findIndex(q => q.id === qId);
      if (currentIndex >= 0 && currentIndex + 1 < filtered.length) {
        const nextQ = filtered[currentIndex + 1];
        setExpandedIds(prev => {
          if (!prev.includes(nextQ.id)) {
            return [...prev, nextQ.id];
          }
          return prev;
        });
        
        // Wait a slight tick for DOM update, then scroll the next question into view
        setTimeout(() => {
          document.getElementById(`question-${nextQ.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
      }
    }, 2000);
  };

  const toggleExpand = (id: number) => {
    setExpandedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-amber-100 rounded-xl">
          <BookOpen className="w-8 h-8 text-amber-600" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Previous Year Questions</h1>
          <p className="text-muted-foreground">Practice real exam questions from OSSC & OSSSC papers.</p>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm mb-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-grow">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search questions..." className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm" />
          </div>
          <button onClick={() => setLang(l => l === "en" ? "od" : "en")}
            className="flex items-center gap-1.5 text-sm border border-gray-300 px-3 py-2.5 rounded-lg hover:bg-gray-50 shrink-0">
            <Languages className="w-4 h-4" />{lang === "en" ? "ଓଡ଼ିଆ" : "ENG"}
          </button>
        </div>
        <div className="flex flex-wrap gap-3">
          <select value={filterExam} onChange={e => setFilterExam(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white">
            <option value="" disabled>Select Exam</option>
            {exams.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
          <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white">
            <option value="" disabled>Select Subject</option>
            {subjects.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={filterYear} onChange={e => setFilterYear(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white">
            <option value="" disabled>Select Year</option>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Loading questions...</div>
      ) : !hasSelectedFilters ? (
        <div className="text-center py-16 text-muted-foreground bg-white rounded-2xl border border-gray-200">
          <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-lg">Please select an Exam, Subject, or Year from the filters above to view practice questions.</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground mb-4">{filtered.length} question{filtered.length !== 1 ? "s" : ""} found</p>
          <div className="space-y-4">
            {filtered.map(q => {
          const isExpanded = expandedIds.includes(q.id);
          const userAnswer = selectedAnswers[q.id];
          const hasAnswered = userAnswer !== undefined;
          const isCorrect = hasAnswered && userAnswer === q.answer_index;
          return (
            <div key={q.id} id={`question-${q.id}`} className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow scroll-mt-24">
              <button onClick={() => toggleExpand(q.id)} className="w-full text-left px-5 py-4 flex items-start gap-3">
                <ChevronRight className={`w-5 h-5 mt-1 text-muted-foreground shrink-0 transition-transform duration-200 ${isExpanded ? "rotate-90" : ""}`} />
                <div className="flex-grow">
                  <p className="font-medium leading-relaxed">{lang === "en" ? q.question_en : q.question_od}</p>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    <span className="text-xs font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full">{q.exam}</span>
                    <span className="text-xs font-semibold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{q.subject}</span>
                    <span className="text-xs font-semibold bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{q.year}</span>
                  </div>
                </div>
                {hasAnswered && (isCorrect ? <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-1" /> : <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-1" />)}
              </button>
              {isExpanded && (
                <div className="px-5 pb-5 border-t border-gray-100 pt-4">
                  <div className="space-y-2.5">
                    {(lang === "en" ? q.options_en : q.options_od).map((opt, idx) => {
                      let btnClass = "border-gray-200 hover:border-primary/40 hover:bg-gray-50";
                      if (hasAnswered) {
                        if (idx === q.answer_index) btnClass = "border-green-400 bg-green-50 font-semibold text-green-800";
                        else if (idx === userAnswer) btnClass = "border-red-400 bg-red-50 text-red-700";
                      }
                      return (
                        <button key={idx} disabled={hasAnswered} onClick={() => handleSelect(q.id, idx)}
                          className={`w-full text-left px-4 py-3 rounded-lg border-2 transition-all text-sm ${btnClass}`}>
                          <span className="inline-block w-7 font-bold opacity-50">{String.fromCharCode(65 + idx)}.</span>{opt}
                        </button>
                      );
                    })}
                  </div>
                  {hasAnswered && (
                    <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-100 text-sm text-muted-foreground">
                      <strong className="text-foreground">Explanation:</strong> {q.explanation}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && <div className="text-center py-16 text-muted-foreground">No questions found matching your filters.</div>}
      </div>
    </>
  )}
</div>
);
}
