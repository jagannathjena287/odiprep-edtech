"use client";

import { useState } from "react";
import { BrainCircuit, Loader2, PlayCircle, LibraryBig, Languages } from "lucide-react";

type Question = {
  question_en: string;
  question_od: string;
  options_en: string[];
  options_od: string[];
  answer_index: number;
  explanation: string;
};

export default function AIPracticePage() {
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [count, setCount] = useState(5);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [error, setError] = useState("");
  
  // Test Taking State
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [isTestComplete, setIsTestComplete] = useState(false);
  const [lang, setLang] = useState<"en" | "od">("en");

  const generateQuestions = async () => {
    if (!topic.trim()) {
      setError("Please specify a topic");
      return;
    }
    setError("");
    setIsGenerating(true);
    setQuestions([]);
    setIsTestComplete(false);
    setAnswers({});
    setCurrentQ(0);

    try {
      const res = await fetch("/api/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, difficulty, count }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch questions");

      if (data.questions && data.questions.length > 0) {
        setQuestions(data.questions);
      } else {
        throw new Error("No questions were generated. Try a different topic.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOptionSelect = (qIndex: number, optionIndex: number) => {
    setAnswers(prev => ({ ...prev, [qIndex]: optionIndex }));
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
        <div className="p-3 bg-primary/10 rounded-xl">
          <BrainCircuit className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">AI Practice Generator</h1>
          <p className="text-muted-foreground">Instantly generate custom quizzes on any topic.</p>
        </div>
      </div>

      {questions.length === 0 ? (
        // Generator Form
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold mb-2">Topic / Subject</label>
              <input 
                type="text" 
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Odisha Geography, Freedom Struggle of India, Basic Biology" 
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold mb-2">Difficulty</label>
                <select 
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary/50 bg-white"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-semibold mb-2">Number of Questions (Max 10)</label>
                <input 
                  type="number" 
                  min="1" 
                  max="10"
                  value={count}
                  onChange={(e) => setCount(parseInt(e.target.value))}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>

            {error && <p className="text-red-500 text-sm font-medium">{error}</p>}

            <button 
              onClick={generateQuestions}
              disabled={isGenerating}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-4 rounded-xl font-bold flex justify-center items-center gap-2 transition-all disabled:opacity-70"
            >
              {isGenerating ? <><Loader2 className="w-5 h-5 animate-spin" /> Generating Magic...</> : <><PlayCircle className="w-5 h-5" /> Generate & Start Practice</>}
            </button>
          </div>
        </div>
      ) : (
        // Test Interface
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-gray-50 border-b border-gray-200 px-6 py-4 flex justify-between items-center">
            <div className="flex gap-2">
              <span className="font-semibold text-sm bg-primary/10 text-primary px-3 py-1 rounded-full">{topic}</span>
              <span className="font-semibold text-sm border border-gray-300 text-muted-foreground px-3 py-1 rounded-full">{difficulty}</span>
            </div>
            
            {!isTestComplete && (
               <button 
                onClick={() => setLang(lang === "en" ? "od" : "en")}
                className="flex items-center gap-2 text-sm border border-gray-300 px-3 py-1.5 rounded-md hover:bg-gray-100"
               >
                 <Languages className="w-4 h-4" />
                 {lang === "en" ? "Translate to Odia" : "View in English"}
               </button>
            )}
          </div>

          {!isTestComplete ? (
            <div className="p-6 md:p-8">
              <div className="text-sm text-muted-foreground font-semibold mb-4">Question {currentQ + 1} of {questions.length}</div>
              
              <h2 className="text-xl md:text-2xl font-medium mb-8 leading-relaxed">
                {lang === "en" ? questions[currentQ].question_en : questions[currentQ].question_od}
              </h2>
              
              <div className="space-y-3">
                {(lang === "en" ? questions[currentQ].options_en : questions[currentQ].options_od).map((opt, idx) => {
                  const isSelected = answers[currentQ] === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => handleOptionSelect(currentQ, idx)}
                      className={`w-full text-left px-5 py-4 rounded-xl border-2 transition-all ${
                        isSelected 
                          ? "border-primary bg-primary/5 font-semibold text-primary" 
                          : "border-gray-200 hover:border-primary/40 hover:bg-gray-50"
                      }`}
                    >
                      <span className="inline-block w-8 font-bold opacity-50">{String.fromCharCode(65 + idx)}.</span>
                      {opt}
                    </button>
                  );
                })}
              </div>

              {/* Navigation */}
              <div className="mt-10 flex justify-between border-t border-gray-100 pt-6">
                <button 
                  disabled={currentQ === 0}
                  onClick={() => setCurrentQ(prev => prev - 1)}
                  className="px-6 py-2.5 rounded-lg border border-gray-300 font-medium hover:bg-gray-50 disabled:opacity-50"
                >
                  Previous
                </button>
                
                {currentQ < questions.length - 1 ? (
                  <button 
                    onClick={() => setCurrentQ(prev => prev + 1)}
                    className="px-6 py-2.5 rounded-lg bg-gray-900 text-white font-medium hover:opacity-90"
                  >
                    Next
                  </button>
                ) : (
                  <button 
                    onClick={() => setIsTestComplete(true)}
                    className="px-6 py-2.5 rounded-lg bg-primary text-primary-foreground font-bold shadow-lg shadow-primary/30 hover:opacity-90"
                  >
                    Submit Test
                  </button>
                )}
              </div>
            </div>
          ) : (
             // Review Interface
             <div className="p-6 md:p-8 text-center bg-gray-50/50">
               <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                 <LibraryBig className="w-12 h-12 text-primary" />
               </div>
               <h2 className="text-3xl font-bold mb-2">Practice Complete!</h2>
               <p className="text-xl mb-8">You scored <span className="text-primary font-black">{calculateScore()}</span> out of {questions.length}</p>
               
               <div className="space-y-6 text-left max-w-2xl mx-auto">
                 {questions.map((q, idx) => {
                   const userAnswer = answers[idx];
                   const isCorrect = userAnswer === q.answer_index;
                   
                   return (
                     <div key={idx} className={`p-5 rounded-xl border ${isCorrect ? 'border-green-200 bg-green-50/30' : 'border-red-200 bg-red-50/30'}`}>
                       <p className="font-semibold mb-3">Q{idx + 1}. {q.question_en}</p>
                       <p className={`mb-2 text-sm ${isCorrect ? 'text-green-700 font-bold' : 'text-red-600 font-bold'}`}>
                         Your Answer: {userAnswer !== undefined ? q.options_en[userAnswer] : "Skipped"}
                       </p>
                       {!isCorrect && (
                         <p className="text-sm text-green-700 font-bold mb-3">
                           Correct Answer: {q.options_en[q.answer_index]}
                         </p>
                       )}
                       <div className="mt-4 p-4 bg-white rounded-lg border border-gray-100 text-sm text-muted-foreground">
                         <strong className="text-foreground">Explanation:</strong> {q.explanation}
                       </div>
                     </div>
                   );
                 })}
               </div>

               <button 
                  onClick={() => setQuestions([])}
                  className="mt-10 px-8 py-3 rounded-xl bg-gray-900 text-white font-bold mx-auto"
                >
                  Start New Practice
                </button>
             </div>
          )}
        </div>
      )}
    </div>
  );
}
