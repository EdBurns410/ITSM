export type RagStatus = 'Red' | 'Amber' | 'Green' | 'N/A';

export interface Question {
  id: string;
  maturityLayer: string;
  topic: string;
  businessOutcome: string;
  text: string;
  what: string;
  why: string;
  who: string;
  signalType: string; // MELT
  weight?: number;
}

export interface Answer {
  questionId: string;
  rag: RagStatus;
  comment?: string;
}

export interface DiagnosticConfig {
  id: string;
  name: string;
  description: string;
  questions: Question[];
}

export interface ScoreResult {
  overallScore: number; // 0-100
  overallRag: RagStatus;
  ragCounts: Record<RagStatus, number>;
  byLayer: GroupScore[];
  byOutcome: GroupScore[];
  bySignal: GroupScore[];
  heatmap: HeatmapCell[];
}

export interface GroupScore {
  name: string;
  score: number;
  completeness: number;
  rag: RagStatus;
  totalQuestions: number;
  answeredQuestions: number;
}

export interface HeatmapCell {
  topic: string;
  dimension: string; // e.g., Layer or Outcome
  rag: RagStatus;
  score: number;
}