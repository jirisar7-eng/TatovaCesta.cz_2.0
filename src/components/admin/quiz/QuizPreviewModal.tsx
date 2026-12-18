import React from 'react';
import {
  X,
  Award,
  Check,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';
import type { QuizManagerState } from './useQuizManager';

export const QuizPreviewModal: React.FC<{ c: QuizManagerState }> = ({ c }) => {
  const {
    isPreviewModalOpen, setIsPreviewModalOpen, selectedQuiz,
    currentQuestionIdx, setCurrentQuestionIdx,
    selectedOptionIdx, setSelectedOptionIdx,
    hasAnswered, setHasAnswered, score, setScore,
    isFinished, setIsFinished,
  } = c;
  return (
    <>
      {/* Interactive Preview Modal */}
      {isPreviewModalOpen && selectedQuiz && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-150">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  {selectedQuiz.category} • {selectedQuiz.difficulty}
                </span>
                <h3 className="text-sm font-bold">{selectedQuiz.title}</h3>
              </div>
              <button
                onClick={() => setIsPreviewModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              {!isFinished ? (
                <>
                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-slate-500">
                      <span>
                        Otázka {currentQuestionIdx + 1} z {selectedQuiz.questions.length}
                      </span>
                      <span>Skóre: {score} bodů</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{
                          width: `${((currentQuestionIdx + 1) / selectedQuiz.questions.length) * 100}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Question */}
                  {selectedQuiz.questions[currentQuestionIdx] && (
                    <div className="space-y-4">
                      <h4 className="text-base font-bold text-slate-900 leading-snug">
                        {selectedQuiz.questions[currentQuestionIdx].questionText}
                      </h4>

                      <div className="space-y-2">
                        {selectedQuiz.questions[currentQuestionIdx].options.map((opt, optIdx) => {
                          const isSelected = selectedOptionIdx === optIdx;
                          const isCorrect =
                            selectedQuiz.questions[currentQuestionIdx].correctAnswerIndex === optIdx;

                          let btnClass = 'border-slate-200 hover:border-slate-300 bg-white text-slate-800';
                          if (hasAnswered) {
                            if (isCorrect) {
                              btnClass = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold';
                            } else if (isSelected && !isCorrect) {
                              btnClass = 'border-rose-500 bg-rose-50 text-rose-900 font-bold';
                            }
                          } else if (isSelected) {
                            btnClass = 'border-emerald-600 bg-emerald-50/50 text-emerald-900 font-semibold';
                          }

                          return (
                            <button
                              key={optIdx}
                              disabled={hasAnswered}
                              onClick={() => setSelectedOptionIdx(optIdx)}
                              className={`w-full text-left p-3.5 rounded-2xl border text-xs transition-all flex items-center justify-between ${btnClass}`}
                            >
                              <span>{opt}</span>
                              {hasAnswered && isCorrect && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                              {hasAnswered && isSelected && !isCorrect && (
                                <X className="w-4 h-4 text-rose-600 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Submit / Next Button */}
                      {!hasAnswered ? (
                        <button
                          disabled={selectedOptionIdx === null}
                          onClick={() => {
                            if (selectedOptionIdx === null) return;
                            const isCorrect =
                              selectedOptionIdx ===
                              selectedQuiz.questions[currentQuestionIdx].correctAnswerIndex;
                            if (isCorrect) setScore((prev) => prev + 1);
                            setHasAnswered(true);
                          }}
                          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold rounded-xl text-xs transition-all"
                        >
                          Zkontrolovat odpověď
                        </button>
                      ) : (
                        <div className="space-y-4">
                          {selectedQuiz.questions[currentQuestionIdx].explanation && (
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-700 space-y-1">
                              <strong className="block text-slate-900 uppercase text-[10px]">Odůvodnění:</strong>
                              <p>{selectedQuiz.questions[currentQuestionIdx].explanation}</p>
                            </div>
                          )}

                          <button
                            onClick={() => {
                              if (currentQuestionIdx + 1 < selectedQuiz.questions.length) {
                                setCurrentQuestionIdx((prev) => prev + 1);
                                setSelectedOptionIdx(null);
                                setHasAnswered(false);
                              } else {
                                setIsFinished(true);
                              }
                            }}
                            className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all"
                          >
                            {currentQuestionIdx + 1 < selectedQuiz.questions.length
                              ? 'Další otázka'
                              : 'Zobrazit výsledek kvízu'}
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                /* Results */
                <div className="text-center py-6 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <Award className="w-8 h-8" />
                  </div>

                  <div>
                    <h4 className="text-lg font-bold text-slate-900">Kvíz úspěšně dokončen!</h4>
                    <p className="text-xs text-slate-600 mt-1">
                      Dosáhli jste <strong>{score}</strong> správných odpovědí z{' '}
                      <strong>{selectedQuiz.questions.length}</strong> (
                      {Math.round((score / selectedQuiz.questions.length) * 100)}%).
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left text-xs space-y-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase block">Doporučený další krok:</span>
                    <p className="text-slate-800 font-semibold">
                      Prohloubte své znalosti v modulu: <code>{selectedQuiz.recommendedStudyPath}</code>
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setCurrentQuestionIdx(0);
                      setSelectedOptionIdx(null);
                      setHasAnswered(false);
                      setScore(0);
                      setIsFinished(false);
                    }}
                    className="px-6 py-2.5 bg-slate-900 text-white font-bold rounded-xl text-xs hover:bg-slate-800 inline-flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Spustit znovu
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
