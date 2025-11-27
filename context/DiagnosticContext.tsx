import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { DiagnosticConfig, Answer, ScoreResult } from '../types';
import { OBSERVABILITY_DIAGNOSTIC } from '../data/observability';
import { calculateScores } from '../lib/scoring';

interface DiagnosticContextType {
  config: DiagnosticConfig;
  answers: Answer[];
  result: ScoreResult | null;
  setAnswer: (questionId: string, rag: Answer['rag'], comment?: string) => void;
  resetDiagnostic: () => void;
  setConfig: (config: DiagnosticConfig) => void;
}

const DiagnosticContext = createContext<DiagnosticContextType | undefined>(undefined);

export const DiagnosticProvider = ({ children }: { children: ReactNode }) => {
  const [config, setConfig] = useState<DiagnosticConfig>(OBSERVABILITY_DIAGNOSTIC);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [result, setResult] = useState<ScoreResult | null>(null);

  // Initial calculation on mount
  useEffect(() => {
    setResult(calculateScores(config.questions, answers));
  }, [config, answers]);

  const setAnswer = (questionId: string, rag: Answer['rag'], comment?: string) => {
    setAnswers(prev => {
      const existing = prev.find(a => a.questionId === questionId);
      if (existing) {
        // If comment is undefined (not passed), preserve the existing comment
        const newComment = comment === undefined ? existing.comment : comment;
        return prev.map(a => a.questionId === questionId ? { ...a, rag, comment: newComment } : a);
      }
      return [...prev, { questionId, rag, comment }];
    });
  };

  const resetDiagnostic = () => {
    setAnswers([]);
  };

  return (
    <DiagnosticContext.Provider value={{ config, answers, result, setAnswer, resetDiagnostic, setConfig }}>
      {children}
    </DiagnosticContext.Provider>
  );
};

export const useDiagnostic = () => {
  const context = useContext(DiagnosticContext);
  if (!context) throw new Error("useDiagnostic must be used within a DiagnosticProvider");
  return context;
};