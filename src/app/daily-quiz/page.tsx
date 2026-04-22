"use client";

import { useState, useEffect } from "react";
import { Timer, Loader2, PlayCircle, Trophy, Globe, Clock, AlertCircle } from "lucide-react";

type Question = {
  question_en: string;
  question_od: string;
  options_en: string[];
  options_od: string[];
  answer_index: number;
  explanation: string;
};

export default function DailyQuizPage() {
  const [subject, setSubject] = useState("General Knowledge");
  const [isLoading, setIsLoading] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [sourceData, setSourceData] = useState("");
  const [error, setError] = useState("");
  
  // Test Taking State
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [isTestComplete, setIsTestComplete] = useState(false);
  const [lang, setLang] = useState<"en" | "od">("en");

  // Stopwatch Engine
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [currentQuestionSeconds, setCurrentQuestionSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [timeLogs, setTimeLogs] = useState<number[]>([]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && !isTestComplete) {
      interval = setInterval(() => {
        setTotalSeconds(s => s + 1);
        setCurrentQuestionSeconds(s => s + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isActive, isTestComplete]);

  const formatTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const loadDailyQuiz = async () => {
    setError("");
    setIsLoading(true);
    setQuestions([]);
    setIsTestComplete(false);
    setAnswers({});
    setCurrentQ(0);
    // Reset Timer
    setTotalSeconds(0);
    setCurrentQuestionSeconds(0);
    setTimeLogs([]);

    try {
      const res = await fetch("/api/daily-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch today's quiz");

      if (data.questions && data.questions.length > 0) {
        setQuestions(data.questions);
        setSourceData(data.source);
        setIsActive(true); // Start stopwatch!
      } else {
        throw new Error("No questions extracted from sources. Please try again.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleOptionSelect = (qIndex: number, optionIndex: number) => {
    if (answers[qIndex] !== undefined) return;
    
    // Lock the stopwatch while they review the answer
    setIsActive(false);
    
    setTimeLogs(prev => {
        const logs = [...prev];
        logs[qIndex] = currentQuestionSeconds;
        return logs;
    });

    setAnswers(prev => ({ ...prev, [qIndex]: optionIndex }));
    
    // Auto-advance
    setTimeout(() => {
      setCurrentQ(prev => {
        if (prev === qIndex) {
          if (prev + 1 < questions.length) {
            document.getElementById('daily-quiz-interface')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setCurrentQuestionSeconds(0);
            setIsActive(true); // Resume ticking for new question
            return prev + 1;
          } else {
             setIsTestComplete(true);
             return prev;
          }
        }
        return prev;
      });
    }, 2000);
  };

  const calculateScore = () => {
    let score = 0;
    questions.forEach((q, idx) => {
      if (answers[idx] === q.answer_index) score++;
    });
    return score;
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-blue-600/10 rounded-xl">
          <Timer className="w-8 h-8 text-blue-600" />
        </div>
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Daily Quiz Challenge</h1>
          <p className="text-muted-foreground flex items-center gap-1">
            <Globe className="w-4 h-4"/> 100% genuine questions scraped fresh every 24 hours.
          </p>
        </div>
      </div>

      {questions.length === 0 ? (
        // Generator Form
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold mb-2">Select Target Subject</label>
              <select 
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-4 py-4 rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-600/50 appearance-none font-medium"
              >
                <option value="General Knowledge">General Knowledge</option>
                <option value="Arithmetic">Arithmetic</option>
                <option value="English">English</option>
                <option value="Odia">Odia Language</option>
                <option value="Computer">Computer Awareness</option>
              </select>
            </div>
            
            {error && (
              <div className="p-4 bg-red-50 text-red-700 rounded-lg text-sm font-medium flex items-start gap-2">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <button 
              onClick={loadDailyQuiz}
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/30 py-4 rounded-xl font-bold flex justify-center items-center gap-2 transition-all disabled:opacity-70"
            >
              {isLoading ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Fetching & Scraping Real Data...</>
              ) : (
                  <><PlayCircle className="w-5 h-5" /> Start Stopwatch & Quiz</>
              )}
            </button>
          </div>
        </div>
      ) : (
        // Test Interface
        <div id="daily-quiz-interface" className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col scroll-mt-24">
          {/* Header */}
          <div className="bg-gray-900 text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex gap-2 items-center">
              <span className="font-semibold text-xs uppercase tracking-wider bg-white/10 px-3 py-1.5 rounded-full">{subject}</span>
              <span className="text-sm font-medium text-blue-200 truncate max-w-[200px]" title={sourceData}>
                Source: {sourceData}
              </span>
            </div>
            
            {!isTestComplete && (
               <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 font-mono bg-white/10 px-4 py-1.5 rounded-lg font-bold text-lg">
                    <Clock className="w-5 h-5 text-blue-400" />
                    {formatTime(totalSeconds)}
                  </div>
               </div>
            )}
          </div>

          {!isTestComplete ? (
            <div className="p-6 md:p-8">
              <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
                <div className="text-sm text-muted-foreground font-semibold">Question {currentQ + 1} of {questions.length}</div>
                <div className="text-sm font-mono text-gray-500 flex items-center gap-1">
                  ⏱️ This Q: <span className="font-bold text-gray-900">{formatTime(currentQuestionSeconds)}</span>
                </div>
              </div>
              
              <h2 className="text-xl md:text-2xl font-medium mb-8 leading-relaxed">
                 {questions[currentQ].question_en}
                 <div className="text-lg text-muted-foreground mt-2">{questions[currentQ].question_od}</div>
              </h2>
              
              <div className="space-y-3">
                {questions[currentQ].options_en.map((opt, idx) => {
                  const hasAnswered = answers[currentQ] !== undefined;
                  const isSelected = answers[currentQ] === idx;
                  const isCorrect = idx === questions[currentQ].answer_index;
                  
                  let btnClass = "border-gray-200 hover:border-blue-600/40 hover:bg-gray-50";
                  if (hasAnswered) {
                    if (isCorrect) btnClass = "border-green-400 bg-green-50 font-semibold text-green-800";
                    else if (isSelected) btnClass = "border-red-400 bg-red-50 text-red-700";
                  }

                  return (
                    <button
                      key={idx}
                      disabled={hasAnswered}
                      onClick={() => handleOptionSelect(currentQ, idx)}
                      className={`w-full text-left px-5 py-4 rounded-xl border-2 transition-all flex flex-col gap-1 ${btnClass}`}
                    >
                      <div>
                          <span className="inline-block w-8 font-bold opacity-50">{String.fromCharCode(65 + idx)}.</span>
                          {opt}
                      </div>
                      <div className="text-sm opacity-70 ml-8">{questions[currentQ].options_od[idx]}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
             // Review Interface with Analytics
             <div className="p-6 md:p-8 bg-gray-50/50">
               <div className="text-center mb-10">
                   <div className="w-24 h-24 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-xl shadow-blue-600/30">
                     <Trophy className="w-12 h-12 text-white" />
                   </div>
                   <h2 className="text-3xl font-bold mb-2">Daily Quiz Complete!</h2>
                   <p className="text-xl mb-4">Score: <span className="text-blue-600 font-black">{calculateScore()}</span> out of {questions.length}</p>
                   
                   <div className="inline-flex items-center gap-3 bg-white px-6 py-3 rounded-full border border-gray-200 font-mono text-lg font-semibold shadow-sm">
                       ⏱️ Total Time: <span className="text-blue-600">{formatTime(totalSeconds)}</span>
                   </div>
               </div>
               
               <div className="max-w-3xl mx-auto space-y-6">
                 {questions.map((q, idx) => {
                   const userAnswer = answers[idx];
                   const isCorrect = userAnswer === q.answer_index;
                   const timeSpent = timeLogs[idx] || 0;
                   
                   return (
                     <div key={idx} className={`p-5 rounded-xl border bg-white ${isCorrect ? 'border-green-200' : 'border-red-200'}`}>
                       <div className="flex justify-between items-start mb-3">
                           <p className="font-semibold pr-4">Q{idx + 1}. {q.question_en}</p>
                           <span className="shrink-0 text-xs font-mono font-bold bg-gray-100 text-gray-600 px-2 py-1 rounded">
                               {formatTime(timeSpent)}
                           </span>
                       </div>
                       
                       <p className={`mb-2 text-sm ${isCorrect ? 'text-green-700 font-bold' : 'text-red-600 font-bold'}`}>
                         Your Answer: {userAnswer !== undefined ? q.options_en[userAnswer] : "Skipped"}
                       </p>
                       {!isCorrect && (
                         <p className="text-sm text-green-700 font-bold mb-3">
                           Correct Answer: {q.options_en[q.answer_index]}
                         </p>
                       )}
                       <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-100 text-sm text-muted-foreground">
                         <strong className="text-foreground">Source Insight:</strong> {q.explanation}
                       </div>
                     </div>
                   );
                 })}
               </div>

               <div className="flex justify-center mt-10">
                   <button 
                      onClick={() => window.location.reload()}
                      className="px-8 py-3 rounded-xl bg-gray-900 text-white font-bold"
                    >
                      Return Home
                    </button>
               </div>
             </div>
          )}
        </div>
      )}
    </div>
  );
}
