import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  GraduationCap,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { fetchQuiz } from '../api';
import DisclaimerBanner from './DisclaimerBanner';

export default function QuizView() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const loadQuiz = useCallback(async () => {
    setLoading(true);
    setError('');
    setCurrentIdx(0);
    setSelectedOption(null);
    setScore(0);
    setFinished(false);
    try {
      const data = await fetchQuiz(6);
      setQuestions(data.questions || []);
    } catch (err) {
      setError(err.message || 'Could not load quiz questions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  const current = questions[currentIdx];

  const handleSelect = (option) => {
    if (selectedOption !== null || !current) return;
    setSelectedOption(option);
    if (option === current.correct_answer) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 >= questions.length) {
      setFinished(true);
    } else {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOption(null);
    }
  };

  const progressPct =
    questions.length > 0
      ? Math.round(((currentIdx + (selectedOption ? 1 : 0)) / questions.length) * 100)
      : 0;

  return (
    <div className="flex flex-col w-full">
      {/* Deep Navy Editorial Header Band */}
      <section className="bg-light-primary text-light-on-primary border-b border-light-primary-container">
        <div className="max-w-5xl mx-auto px-gutter-lg py-gutter-xl flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs max-w-prose">
            <div className="inline-flex w-fit items-center gap-gutter-xs px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-mono text-mono-md">
                INTERACTIVE AWARENESS QUIZ · PART III
              </span>
            </div>
            <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-primary">
              Test Your Constitutional Rights Knowledge
            </h1>
            <p className="font-body text-body-md text-light-on-primary-container text-balance">
              Practice real-life citizen scenarios and learn which Fundamental Right
              applies under Articles 12–35 of the Indian Constitution.
            </p>
          </div>

          <div className="bg-light-primary-container border border-accent-gold rounded px-gutter-md py-gutter-sm flex flex-col">
            <span className="font-mono text-title-lg text-light-on-primary tabular-nums">
              {score}/{questions.length || 6}
            </span>
            <span className="font-label text-label-sm text-light-on-primary-container">
              Current Score
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-3xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
        <DisclaimerBanner />

        {loading && (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center font-body text-body-md text-light-on-surface-variant">
            Loading quiz questions...
          </div>
        )}

        {error && (
          <div className="p-gutter-md rounded border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
            {error}
          </div>
        )}

        {!loading && !error && finished && (
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md shadow-sm">
            <div className="w-14 h-14 rounded-full bg-light-secondary-container text-light-secondary flex items-center justify-center">
              <Award className="w-7 h-7" aria-hidden="true" />
            </div>
            <h2 className="font-headline text-headline-lg text-light-on-surface">
              Quiz Complete!
            </h2>
            <p className="font-mono text-display-lg-mobile text-light-primary tabular-nums">
              {score} / {questions.length}
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              {score === questions.length
                ? 'Outstanding! You know your Part III Fundamental Rights inside and out.'
                : score >= Math.ceil(questions.length * 0.65)
                  ? 'Great job! Review the Articles directory anytime to master the rest.'
                  : 'Good start! Try another round or browse Articles 12–35 to build confidence.'}
            </p>
            <button
              type="button"
              onClick={loadQuiz}
              className="inline-flex items-center gap-2 px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Play New Quiz</span>
            </button>
          </article>
        )}

        {!loading && !error && !finished && current && (
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
            {/* Progress */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-mono text-light-on-surface-variant">
                <span>
                  QUESTION {currentIdx + 1} OF {questions.length}
                </span>
                <span>{progressPct}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden">
                <div
                  className="h-full bg-accent-gold transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <h2 className="font-headline text-headline-md text-light-on-surface leading-snug">
              {current.question}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              {current.options.map((option) => {
                const isSelected = selectedOption === option;
                const isCorrect = option === current.correct_answer;
                const revealed = selectedOption !== null;

                let stateClass =
                  'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary hover:bg-light-surface-container-low';
                if (revealed && isCorrect) {
                  stateClass =
                    'border-emerald-600 bg-emerald-50 text-emerald-900';
                } else if (revealed && isSelected && !isCorrect) {
                  stateClass =
                    'border-light-error bg-light-error-container text-light-on-error-container';
                }

                return (
                  <button
                    key={option}
                    type="button"
                    disabled={revealed}
                    onClick={() => handleSelect(option)}
                    className={`p-gutter-md rounded border font-label text-label-lg text-left flex items-center justify-between gap-2 transition-colors disabled:cursor-default ${stateClass}`}
                  >
                    <span>{option}</span>
                    {revealed && isCorrect && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                    )}
                    {revealed && isSelected && !isCorrect && (
                      <XCircle className="w-5 h-5 text-light-error shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-gutter-sm py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-mono text-[12px]">
                    {current.correct_answer.toUpperCase()}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface">
                    {selectedOption === current.correct_answer
                      ? 'Correct!'
                      : 'Not quite — here is what the Constitution says:'}
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface leading-relaxed">
                  {current.explanation}
                </p>
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container transition-colors"
                  >
                    {currentIdx + 1 >= questions.length ? 'View Final Score' : 'Next Question →'}
                  </button>
                </div>
              </div>
            )}
          </article>
        )}
      </div>
    </div>
  );
}
