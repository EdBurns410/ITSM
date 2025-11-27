import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDiagnostic } from '../context/DiagnosticContext';
import { Button } from '../components/ui/Button';
import { RAG_COLORS, RAG_BG_COLORS } from '../constants';
import { ChevronLeft, ChevronRight, MessageSquare, Info, AlertCircle, CheckCircle2 } from 'lucide-react';
import { RagStatus } from '../types';

export const Survey = () => {
  const { config, answers, setAnswer } = useDiagnostic();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  
  // Scroll to top when step changes - Smooth scroll
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentStep]);
  
  // Get unique maturity layers to define sections
  const sections = Array.from(new Set(config.questions.map(q => q.maturityLayer)));
  const totalSections = sections.length;
  const currentSection = sections[currentStep];
  
  const currentQuestions = config.questions.filter(
    q => q.maturityLayer === currentSection
  );

  // Check if section is complete
  const answeredQuestionIds = new Set(answers.filter(a => a.rag).map(a => a.questionId));
  const missingQuestions = currentQuestions.filter(q => !answeredQuestionIds.has(q.id));
  const isSectionComplete = missingQuestions.length === 0;

  const handleRagSelect = (qId: string, status: RagStatus) => {
    setAnswer(qId, status);
  };

  const handleCommentChange = (qId: string, text: string) => {
    const existing = answers.find(a => a.questionId === qId);
    if (existing) {
      setAnswer(qId, existing.rag, text);
    }
  };

  const handleNext = () => {
    if (isSectionComplete) {
        if (currentStep < totalSections - 1) {
            setCurrentStep(prev => prev + 1);
        } else {
            navigate('/dashboard');
        }
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    } else {
      navigate('/');
    }
  };

  // Calculate progress
  const answeredCount = answers.filter(a => a.rag).length;
  const progressPercent = Math.round((answeredCount / config.questions.length) * 100);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Progress Bar */}
      <div className="mb-8 bg-white p-4 rounded-xl shadow-sm sticky top-20 z-40 border border-slate-100">
        <div className="flex justify-between text-sm font-medium text-slate-500 mb-2">
          <span className="flex items-center gap-2">
             Section {currentStep + 1} of {totalSections}: 
             <span className="text-slate-900 font-bold px-2 py-0.5 bg-slate-100 rounded text-xs uppercase tracking-wide">
                {currentSection}
             </span>
          </span>
          <span>{progressPercent}% Complete</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
          <div 
            className="bg-up-green h-3 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          ></div>
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-8">
        {currentQuestions.map((q, idx) => {
          const answer = answers.find(a => a.questionId === q.id);
          const currentRag = answer?.rag;
          const currentComment = answer?.comment || '';
          const isAnswered = !!currentRag;
          
          return (
            <div key={q.id} id={`question-${q.id}`} className={`bg-white rounded-xl shadow-sm border transition-all duration-300 hover:shadow-md ${!isAnswered ? 'border-l-4 border-l-orange-400 border-y-slate-200 border-r-slate-200' : 'border-slate-200'}`}>
              {/* Card Header */}
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        {q.maturityLayer} Maturity • Question {idx + 1}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">{q.topic}</h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                     <span className="px-3 py-1 bg-orange-50 text-up-orange text-xs font-bold rounded-full border border-orange-100">
                       {q.businessOutcome}
                     </span>
                     <span className="px-3 py-1 bg-blue-50 text-up-blue text-xs font-bold rounded-full border border-blue-100">
                       {q.signalType}
                     </span>
                  </div>
               </div>

              <div className="p-6 md:p-8">
                {/* Question & Definition */}
                <div className="mb-6">
                  <h3 className="text-xl font-medium text-slate-900 leading-snug mb-4">
                    {q.text}
                  </h3>
                  
                  <div className="flex gap-3 bg-blue-50/50 p-4 rounded-lg border border-blue-50">
                    <Info className="text-up-blue flex-shrink-0 mt-0.5" size={18} />
                    <div>
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block mb-1">Definition</span>
                        <p className="text-slate-700 italic text-sm">{q.what}</p>
                    </div>
                  </div>
                </div>

                {/* Context Info Grid */}
                <div className="grid md:grid-cols-2 gap-6 mb-8 pt-4 border-t border-slate-100">
                  <div>
                    <span className="text-xs font-bold text-up-blue uppercase tracking-wide block mb-2">Why is this important?</span>
                    <p className="text-sm text-slate-600 leading-relaxed">{q.why}</p>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-up-blue uppercase tracking-wide block mb-2">Target Audience</span>
                    <p className="text-sm text-slate-600 leading-relaxed">{q.who}</p>
                  </div>
                </div>

                {/* RAG Selection */}
                <div className="mb-8">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                        Assessment Status <span className="text-red-500" title="Required">*</span>
                    </span>
                    {isAnswered && <span className="text-xs font-bold text-green-600 flex items-center gap-1"><CheckCircle2 size={12} /> Answered</span>}
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {(['Red', 'Amber', 'Green', 'N/A'] as RagStatus[]).map((status) => {
                      const isSelected = currentRag === status;
                      
                      const activeStyle = {
                        borderColor: RAG_COLORS[status],
                        backgroundColor: RAG_BG_COLORS[status],
                        color: status === 'N/A' ? '#64748B' : RAG_COLORS[status],
                        boxShadow: `0 0 0 2px ${RAG_COLORS[status]}`
                      };
                      
                      const inactiveStyle = {
                        borderColor: '#E2E8F0',
                        backgroundColor: 'white',
                        color: '#64748B'
                      };

                      return (
                        <div 
                          key={status}
                          className="flex-1 min-w-[80px] py-3 px-4 rounded-lg border font-medium text-center cursor-pointer transition-all select-none flex flex-col items-center justify-center gap-1 hover:bg-slate-50"
                          style={isSelected ? activeStyle : inactiveStyle}
                          onClick={() => handleRagSelect(q.id, status)}
                        >
                          <span className="text-lg font-bold">{status}</span>
                          <span className="text-xs opacity-80 font-normal">
                            {status === 'Red' && 'Not Implemented'}
                            {status === 'Amber' && 'Partially'}
                            {status === 'Green' && 'Fully Optimised'}
                            {status === 'N/A' && 'Not Applicable'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                
                {/* Comment Section */}
                <div className="mt-6">
                   <label className={`flex items-center gap-2 text-sm font-bold mb-2 transition-colors ${isAnswered ? 'text-slate-900' : 'text-slate-400'}`}>
                      <MessageSquare size={16} className={isAnswered ? 'text-up-blue' : 'text-slate-300'} />
                      Notes / Observations
                   </label>
                   <textarea 
                     className={`w-full p-4 bg-slate-50 border rounded-lg focus:ring-2 focus:ring-up-blue focus:border-transparent text-black text-sm transition-all
                        ${isAnswered ? 'border-slate-200' : 'border-slate-100 cursor-not-allowed opacity-70'}
                     `}
                     rows={3}
                     disabled={!isAnswered}
                     placeholder={isAnswered ? "Add specific observations, evidence, or remediation notes..." : "Please select an assessment status above to enable notes."}
                     value={currentComment}
                     onChange={(e) => handleCommentChange(q.id, e.target.value)}
                   />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Navigation */}
      <div className="flex justify-between mt-10 mb-20 items-center bg-slate-50 p-4 rounded-xl sticky bottom-0 z-40 border-t border-slate-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
        <Button variant="outline" onClick={handleBack} className="w-32 bg-white">
          <ChevronLeft size={20} /> Back
        </Button>
        
        <div className="flex flex-col items-end">
            <Button 
                onClick={handleNext} 
                className="w-48 shadow-lg" 
                disabled={!isSectionComplete}
                title={!isSectionComplete ? "Please answer all questions in this section to proceed" : ""}
            >
              {currentStep === totalSections - 1 ? 'Finish Assessment' : 'Next Section'} 
              {currentStep !== totalSections - 1 && <ChevronRight size={20} />}
            </Button>
            {!isSectionComplete && (
                <div className="flex items-center gap-1.5 mt-2 text-xs font-bold text-red-500 animate-pulse">
                   <AlertCircle size={12} />
                   <span>{missingQuestions.length} questions remaining</span>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};