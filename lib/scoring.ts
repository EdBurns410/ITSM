import { Question, Answer, ScoreResult, RagStatus, GroupScore, HeatmapCell } from '../types';
import { RAG_VALUE, SCORING_THRESHOLDS } from '../constants';

const calculateRagFromScore = (percent: number): RagStatus => {
  if (percent <= SCORING_THRESHOLDS.Red) return 'Red';
  if (percent <= SCORING_THRESHOLDS.Amber) return 'Amber';
  return 'Green';
};

export const calculateScores = (questions: Question[], answers: Answer[]): ScoreResult => {
  let totalMaxScore = 0;
  let totalActualScore = 0;
  
  const ragCounts: Record<RagStatus, number> = {
    'Red': 0, 'Amber': 0, 'Green': 0, 'N/A': 0
  };

  // Helper to group data
  const groupData = (groupBy: keyof Question) => {
    const groups: Record<string, { max: number, actual: number, count: number, answered: number }> = {};
    
    questions.forEach(q => {
      const groupName = q[groupBy] as string;
      if (!groups[groupName]) groups[groupName] = { max: 0, actual: 0, count: 0, answered: 0 };
      
      const answer = answers.find(a => a.questionId === q.id);
      const isExplicitNA = answer && answer.rag === 'N/A';

      // If explicitly N/A, skip counting it towards the group total (denominator)
      if (isExplicitNA) {
        return;
      }

      groups[groupName].count++; // Increment applicable question count
      
      const rag = answer ? answer.rag : 'N/A';
      
      if (rag !== 'N/A') {
        groups[groupName].actual += RAG_VALUE[rag];
        groups[groupName].max += 3; // Max score for a question is 3 (Green)
        groups[groupName].answered += 1;
      } else {
        // Unanswered questions are applicable but have 0 score contribution
        // They count towards 'count' but not 'answered'
        // If we want the score to be "Average of Answered", we don't add to max.
        // If we want the score to be "Maturity of Scope", we add to max.
        // Current implementation keeps "Average of Answered" logic for score, 
        // but Completeness now reflects (Answered / Applicable).
      }
    });

    return Object.entries(groups).map(([name, data]): GroupScore => {
      const percent = data.max === 0 ? 0 : Math.round((data.actual / data.max) * 100);
      const completeness = data.count === 0 ? 0 : Math.round((data.answered / data.count) * 100);
      
      return {
        name,
        score: percent,
        completeness,
        rag: calculateRagFromScore(percent),
        totalQuestions: data.count, // This represents "Applicable Questions"
        answeredQuestions: data.answered
      };
    });
  };

  // Main loop for totals and counts
  questions.forEach(q => {
    const answer = answers.find(a => a.questionId === q.id);
    const rag = answer ? answer.rag : 'N/A';
    ragCounts[rag]++;

    if (rag !== 'N/A') {
      totalActualScore += RAG_VALUE[rag];
      totalMaxScore += 3;
    }
  });

  const overallPercent = totalMaxScore === 0 ? 0 : Math.round((totalActualScore / totalMaxScore) * 100);

  // Heatmap generation (Topic x Maturity Layer)
  const heatmap: HeatmapCell[] = questions.map(q => {
    const answer = answers.find(a => a.questionId === q.id);
    const rag = answer ? answer.rag : 'N/A';
    return {
      topic: q.topic,
      dimension: q.maturityLayer,
      rag: rag,
      score: RAG_VALUE[rag]
    };
  });

  return {
    overallScore: overallPercent,
    overallRag: calculateRagFromScore(overallPercent),
    ragCounts,
    byLayer: groupData('maturityLayer'),
    byOutcome: groupData('businessOutcome'),
    bySignal: groupData('signalType'),
    heatmap
  };
};