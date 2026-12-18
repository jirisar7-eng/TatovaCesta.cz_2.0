import React from 'react';
import { useQuizManager } from './quiz/useQuizManager';
import { QuizListSection } from './quiz/QuizListSection';
import { QuizEditModal } from './quiz/QuizEditModal';
import { QuizPreviewModal } from './quiz/QuizPreviewModal';

export const QuizManager: React.FC = () => {
  const c = useQuizManager();
  return (
    <div className="space-y-6">
      <QuizListSection c={c} />
      <QuizEditModal c={c} />
      <QuizPreviewModal c={c} />
    </div>
  );
};
