import React from 'react';
import { ArrowLeft, CheckCircle2, Circle, Clock, Play } from 'lucide-react';
import { ProgressMap, QuestionStatus, Sujet } from '../types/maths';
import { getQuestionStatus } from '../services/storage';
import { MathText } from './MathText';

export interface FlatQuestionRef {
  exerciceId: string;
  exerciceTitre: string;
  contexte?: string;
  questionId: string;
  globalIndex: number;
}

interface SubjectScreenProps {
  sujet: Sujet;
  progress: ProgressMap;
  filterUnmastered: boolean;
  onBack: () => void;
  onStartQuestion: (index: number) => void;
}

const STATUS_BADGE: Record<
  QuestionStatus,
  { label: string; className: string; icon: React.ComponentType<{ className?: string }> }
> = {
  maitrise: {
    label: 'Maîtrisée',
    className:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    icon: CheckCircle2,
  },
  en_cours: {
    label: 'En cours',
    className:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    icon: Clock,
  },
  non_fait: {
    label: 'À faire',
    className:
      'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    icon: Circle,
  },
};

export const SubjectScreen: React.FC<SubjectScreenProps> = ({
  sujet,
  progress,
  filterUnmastered,
  onBack,
  onStartQuestion,
}) => {
  let globalIdx = 0;
  const allQuestions: { ref: FlatQuestionRef; enonce: string; status: QuestionStatus }[] = [];

  for (const ex of sujet.exercices) {
    for (const q of ex.questions) {
      const status = getQuestionStatus(progress, sujet.id, ex.id, q.id);
      allQuestions.push({
        ref: {
          exerciceId: ex.id,
          exerciceTitre: ex.titre,
          contexte: ex.contexte,
          questionId: q.id,
          globalIndex: globalIdx,
        },
        enonce: q.enonce,
        status,
      });
      globalIdx += 1;
    }
  }

  const nextUnmasteredIdx = allQuestions.findIndex((item) => item.status !== 'maitrise');
  const continueIndex = nextUnmasteredIdx >= 0 ? nextUnmasteredIdx : 0;

  return (
    <div className="min-h-screen flex flex-col max-w-lg mx-auto bg-slate-50 dark:bg-slate-950">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 px-4 py-3 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="p-2 -ml-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 active:scale-95 transition"
          aria-label="Retour"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="text-sm font-bold text-slate-900 dark:text-white truncate">
            {sujet.titre}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {allQuestions.filter((q) => q.status === 'maitrise').length} / {allQuestions.length}{' '}
            maîtrisée(s)
          </p>
        </div>
      </header>

      {/* Exercise & Question List */}
      <main className="flex-1 px-4 py-4 space-y-5 pb-28">
        {sujet.exercices.map((ex) => {
          const exQuestions = allQuestions.filter(
            (item) =>
              item.ref.exerciceId === ex.id &&
              (!filterUnmastered || item.status !== 'maitrise')
          );

          if (exQuestions.length === 0) return null;

          return (
            <section key={ex.id} className="space-y-2.5">
              <div className="px-1">
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {ex.titre}
                </h2>
                {ex.contexte && (
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    <MathText text={ex.contexte} />
                  </p>
                )}
              </div>

              <div className="space-y-2">
                {exQuestions.map(({ ref, enonce, status }) => {
                  const badge = STATUS_BADGE[status];
                  const Icon = badge.icon;
                  return (
                    <button
                      key={ref.questionId}
                      type="button"
                      onClick={() => onStartQuestion(ref.globalIndex)}
                      className="w-full text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 shadow-sm hover:border-indigo-300 dark:hover:border-indigo-700 active:scale-[0.99] transition"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          Question {ref.globalIndex + 1}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${badge.className}`}
                        >
                          <Icon className="w-3 h-3" />
                          <span>{badge.label}</span>
                        </span>
                      </div>
                      <div className="text-sm text-slate-800 dark:text-slate-200 line-clamp-3">
                        <MathText text={enonce} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>

      {/* Bottom Sticky Thumb CTA */}
      {allQuestions.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-20 max-w-lg mx-auto p-4 bg-gradient-to-t from-slate-50 via-slate-50/95 to-transparent dark:from-slate-950 dark:via-slate-950/95">
          <button
            type="button"
            onClick={() => onStartQuestion(continueIndex)}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-base shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>
              {nextUnmasteredIdx >= 0 ? 'Continuer la révision' : 'Revoir depuis le début'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
