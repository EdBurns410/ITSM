import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDiagnostic } from '../context/DiagnosticContext';
import { Button } from '../components/ui/Button';
import { RAG_COLORS, RAG_BG_COLORS } from '../constants';
import { ChevronLeft, ChevronRight, HelpCircle, MessageSquare } from 'lucide-react';
import { RagStatus } from '../types';

export const Survey = () => {
  const { config, answers, setAnswer } = useDiagnostic();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  
  // Group questions for pagination (e.g. 5 per page)
  const QUESTIONS_PER_PAGE = 5;
  const totalPages = Math.ceil(config.questions.length / QUESTIONS_PER_PAGE);
  
  const currentQuestions = config.questions.slice(
    currentStep * QUESTIONS_PER_PAGE, 
    (currentStep + 1) * QUESTIONS_PER_PAGE
  );

  const handleRagSelect = (qId: string, status: RagStatus) => {
    setAnswer(qId, status);
  };

  const handleNext = () => {
    if (currentStep < totalPages - 1) {
      setCurrentStep(prev => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/dashboard');
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
    }
  };

  // Calculate progress
  const answeredCount = answers.filter(a => a.rag).length;
  const progressPercent = Math.round((answeredCount / config.questions.length) * 100);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Progress Bar */}
      <div className="mb-8 bg-white p-4 rounded-xl shadow-sm sticky top-20 z-40">
        <div className="flex justify-between text-sm font-medium text-slate-500 mb-2">
          <span>Section {currentStep + 1} of {totalPages}</span>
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
      <div className="space-y-6">
        {currentQuestions.map((q) => {
          const currentAnswer = answers.find(a => a.questionId === q.id)?.rag;
          
          return (
            <div key={q.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8 transition-all hover:shadow-md">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                <div>
                  <div className="flex gap-2 mb-2">
                    <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded uppercase tracking-wide">
                      {q.maturityLayer}
                    </span>
                    <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded uppercase tracking-wide">
                      {q.topic}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 leading-snug">
                    {q.text}
                  </h3>
                </div>
              </div>

              {/* Context Info */}
              <div className="grid md:grid-cols-2 gap-4 mb-6 text-sm bg-slate-50 p-4 rounded-lg border border-slate-100">
                <div>
                  <span className="font-semibold text-up-blue block mb-1">Why is this important?</span>
                  <p className="text-slate-600">{q.why}</p>
                </div>
                <div>
                  <span className="font-semibold text-up-blue block mb-1">Target Audience</span>
                  <p className="text-slate-600">{q.who}</p>
                </div>
              </div>

              {/* RAG Selection */}
              <div className="flex flex-wrap gap-3">
                {(['Red', 'Amber', 'Green', 'N/A'] as RagStatus[]).map((status) => {
                  const isSelected = currentAnswer === status;
                  let baseClasses = "flex-1 min-w-[80px] py-3 px-4 rounded-lg border font-medium text-center cursor-pointer transition-all select-none flex flex-col items-center justify-center gap-1";
                  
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

                  const style = isSelected ? activeStyle : inactiveStyle;

                  return (
                    <div 
                      key={status}
                      className={baseClasses}
                      style={style}
                      onClick={() => handleRagSelect(q.id, status)}
                    >
                      <span className="text-lg font-bold">{status}</span>
                      <span className="text-xs opacity-80 font-normal">
                        {status === 'Red' && 'Not Implemented'}
                        {status === 'Amber' && 'Partially Implemented'}
                        {status === 'Green' && 'Fully Optimized'}
                        {status === 'N/A' && 'Not Applicable'}
                      </span>
                    </div>
                  );
                })}
              </div>
              
              {/* Optional Comment Trigger (Visual Only for MVP) */}
              <div className="mt-4 text-right">
                 <button className="text-sm text-slate-400 hover:text-up-blue flex items-center gap-1 ml-auto">
                    <MessageSquare size={14} /> Add optional comment
                 </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Navigation */}
      <div className="flex justify-between mt-10 mb-20">
        <Button variant="outline" onClick={handleBack} className="w-32">
          <ChevronLeft size={20} /> Back
        </Button>
        <Button onClick={handleNext} className="w-48">
          {currentStep === totalPages - 1 ? 'Finish Assessment' : 'Next Step'} 
          {currentStep !== totalPages - 1 && <ChevronRight size={20} />}
        </Button>
      </div>
    </div>
  );
};