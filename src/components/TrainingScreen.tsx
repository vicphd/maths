import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Info,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { ProgressMap, Question, QuestionStatus, Sujet } from '../types/maths';
import { getQuestionStatus } from '../services/storage';
import { MathText } from './MathText';
import { BottomDrawer } from './BottomDrawer';

interface BrickItem {
  id: string;
  text: string;
  isIntrus: boolean;
  correctIndex: number; // -1 if intrus
}

type SlotFeedback = 'neutral' | 'correct' | 'misplaced' | 'intrus';

interface TrainingScreenProps {
  sujet: Sujet;
  initialIndex: number;
  progress: ProgressMap;
  onBack: () => void;
  onUpdateStatus: (exerciceId: string, questionId: string, status: QuestionStatus) => void;
}

interface FlattenedQuestion {
  exerciceId: string;
  exerciceTitre: string;
  contexte?: string;
  question: Question;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const TrainingScreen: React.FC<TrainingScreenProps> = ({
  sujet,
  initialIndex,
  progress,
  onBack,
  onUpdateStatus,
}) => {
  const flatList = useMemo<FlattenedQuestion[]>(() => {
    const list: FlattenedQuestion[] = [];
    for (const ex of sujet.exercices) {
      for (const q of ex.questions) {
        list.push({
          exerciceId: ex.id,
          exerciceTitre: ex.titre,
          contexte: ex.contexte,
          question: q,
        });
      }
    }
    return list;
  }, [sujet]);

  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.min(Math.max(initialIndex, 0), Math.max(flatList.length - 1, 0))
  );

  const current = flatList[currentIndex];
  const currentQuestion = current?.question;
  const totalSlots = currentQuestion?.etapes_ordonnees.length ?? 0;

  // Shuffled pool of bricks for the current question
  const bricks = useMemo<BrickItem[]>(() => {
    if (!currentQuestion) return [];
    const correctBricks: BrickItem[] = currentQuestion.etapes_ordonnees.map((text, idx) => ({
      id: `step-${idx}`,
      text,
      isIntrus: false,
      correctIndex: idx,
    }));
    const intrusBricks: BrickItem[] = (currentQuestion.intrus ?? []).map((text, idx) => ({
      id: `intrus-${idx}`,
      text,
      isIntrus: true,
      correctIndex: -1,
    }));
    return shuffleArray([...correctBricks, ...intrusBricks]);
  }, [currentQuestion]);

  const [placedIds, setPlacedIds] = useState<(string | null)[]>([]);
  const [feedback, setFeedback] = useState<SlotFeedback[] | null>(null);
  const [isSolved, setIsSolved] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [showContext, setShowContext] = useState(false);

  // Reset puzzle state when switching question
  useEffect(() => {
    setPlacedIds(Array(totalSlots).fill(null));
    setFeedback(null);
    setIsSolved(false);
    setShowHint(false);
    setShowSolution(false);
    setShowContext(false);
  }, [currentIndex, totalSlots]);

  const brickMap = useMemo(() => {
    const map = new Map<string, BrickItem>();
    bricks.forEach((b) => map.set(b.id, b));
    return map;
  }, [bricks]);

  if (!current || !currentQuestion) {
    return null;
  }

  const placedSet = new Set(placedIds.filter((id): id is string => id !== null));
  const availableBricks = bricks.filter((b) => !placedSet.has(b.id));
  const filledCount = placedSet.size;
  const allSlotsFilled = filledCount === totalSlots && totalSlots > 0;

  const status = getQuestionStatus(
    progress,
    sujet.id,
    current.exerciceId,
    currentQuestion.id
  );

  const handlePlaceBrick = (brickId: string) => {
    if (isSolved) return;
    const nextFreeIdx = placedIds.findIndex((id) => id === null);
    if (nextFreeIdx === -1) return;

    const next = [...placedIds];
    next[nextFreeIdx] = brickId;
    setPlacedIds(next);
    setFeedback(null);

    if (status === 'non_fait') {
      onUpdateStatus(current.exerciceId, currentQuestion.id, 'en_cours');
    }
  };

  const handleRemoveSlot = (slotIdx: number) => {
    if (isSolved) return;
    if (placedIds[slotIdx] === null) return;
    const next = [...placedIds];
    next[slotIdx] = null;
    setPlacedIds(next);
    setFeedback(null);
  };

  const handleResetBoard = () => {
    setPlacedIds(Array(totalSlots).fill(null));
    setFeedback(null);
    setIsSolved(false);
  };

  const handleVerify = () => {
    if (!allSlotsFilled) return;

    const nextFeedback: SlotFeedback[] = placedIds.map((id, idx) => {
      if (!id) return 'neutral';
      const brick = brickMap.get(id);
      if (!brick) return 'neutral';
      if (brick.isIntrus) return 'intrus';
      if (brick.correctIndex === idx) return 'correct';
      return 'misplaced';
    });

    setFeedback(nextFeedback);

    const allCorrect = nextFeedback.every((f) => f === 'correct');
    if (allCorrect) {
      setIsSolved(true);
      onUpdateStatus(current.exerciceId, currentQuestion.id, 'maitrise');
    } else if (status === 'non_fait') {
      onUpdateStatus(current.exerciceId, currentQuestion.id, 'en_cours');
    }
  };

  const wrongCount = feedback ? feedback.filter((f) => f !== 'correct').length : 0;
  const intrusCount = feedback ? feedback.filter((f) => f === 'intrus').length : 0;

  return (
    <div className="min-h-screen flex flex-col max-w-lg mx-auto bg-slate-50 dark:bg-slate-950">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-20 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 active:scale-95 transition"
          aria-label="Retour au sujet"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
            Q{currentIndex + 1} / {flatList.length}
          </span>
          {status === 'maitrise' && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Maîtrisée</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 disabled:opacity-30 hover:bg-slate-200/60 dark:hover:bg-slate-800 active:scale-95 transition"
            aria-label="Question précédente"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={currentIndex >= flatList.length - 1}
            onClick={() => setCurrentIndex((i) => Math.min(flatList.length - 1, i + 1))}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 disabled:opacity-30 hover:bg-slate-200/60 dark:hover:bg-slate-800 active:scale-95 transition"
            aria-label="Question suivante"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Scrollable Content: Statement + Construction Zone */}
      <main className="flex-1 px-4 pt-3 pb-4 space-y-4">
        {/* Exercise label + collapsible context */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
              {current.exerciceTitre}
            </span>
            {current.contexte && (
              <button
                type="button"
                onClick={() => setShowContext((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
              >
                <Info className="w-3.5 h-3.5" />
                <span>{showContext ? 'Masquer contexte' : 'Contexte'}</span>
              </button>
            )}
          </div>

          {showContext && current.contexte && (
            <div className="mt-2 p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/60 text-xs text-slate-700 dark:text-slate-300">
              <MathText text={current.contexte} />
            </div>
          )}
        </div>

        {/* Question Card */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <div className="text-[15px] text-slate-900 dark:text-slate-100 font-medium">
            <MathText text={currentQuestion.enonce} />
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHint(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 active:scale-95 transition"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Indice</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSolution(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 active:scale-95 transition"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Voir le corrigé complet</span>
            </button>
          </div>
        </section>

        {/* Construction Zone */}
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Votre démonstration ({filledCount}/{totalSlots})
            </h2>
            {filledCount > 0 && !isSolved && (
              <button
                type="button"
                onClick={handleResetBoard}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Tout retirer</span>
              </button>
            )}
          </div>

          <div className="space-y-2">
            {placedIds.map((brickId, slotIdx) => {
              const brick = brickId ? brickMap.get(brickId) : undefined;
              const slotState: SlotFeedback = feedback ? feedback[slotIdx] : 'neutral';

              if (!brick) {
                return (
                  <div
                    key={slotIdx}
                    className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/60 dark:bg-slate-900/40 px-3.5 py-3 text-xs text-slate-400 dark:text-slate-500"
                  >
                    <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold flex items-center justify-center shrink-0">
                      {slotIdx + 1}
                    </span>
                    <span>Touchez une brique ci-dessous pour la placer ici</span>
                  </div>
                );
              }

              let stateClasses =
                'bg-white dark:bg-slate-900 border-indigo-300 dark:border-indigo-700';
              let numClasses = 'bg-indigo-600 text-white';
              let statusBadge: React.ReactNode = null;

              if (slotState === 'correct') {
                stateClasses =
                  'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700';
                numClasses = 'bg-emerald-600 text-white';
                statusBadge = <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
              } else if (slotState === 'misplaced') {
                stateClasses =
                  'bg-amber-50/70 dark:bg-amber-950/30 border-amber-400 dark:border-amber-700 animate-shake';
                numClasses = 'bg-amber-500 text-white';
                statusBadge = (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Mal placée</span>
                  </span>
                );
              } else if (slotState === 'intrus') {
                stateClasses =
                  'bg-rose-50/80 dark:bg-rose-950/30 border-rose-400 dark:border-rose-700 animate-shake';
                numClasses = 'bg-rose-600 text-white';
                statusBadge = (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 shrink-0">
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Intrus</span>
                  </span>
                );
              }

              return (
                <button
                  key={`${slotIdx}-${brick.id}`}
                  type="button"
                  onClick={() => handleRemoveSlot(slotIdx)}
                  disabled={isSolved}
                  className={`w-full text-left flex items-start gap-3 rounded-2xl border-2 px-3.5 py-3 shadow-sm transition active:scale-[0.99] animate-pop-in ${stateClasses}`}
                >
                  <span
                    className={`w-6 h-6 mt-0.5 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${numClasses}`}
                  >
                    {slotIdx + 1}
                  </span>
                  <div className="flex-1 min-w-0 text-sm text-slate-800 dark:text-slate-100">
                    <MathText text={brick.text} />
                  </div>
                  {statusBadge}
                </button>
              );
            })}
          </div>

          {/* Feedback summary banner on error */}
          {feedback && !isSolved && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <HelpCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>
                {intrusCount > 0
                  ? `${intrusCount} brique(s) intruse(s) détectée(s) et ${wrongCount - intrusCount} étape(s) à replacer. Touchez une carte placée pour la retirer.`
                  : `${wrongCount} étape(s) ne sont pas au bon rang. Touchez les cartes à ajuster pour les retirer.`}
              </span>
            </div>
          )}
        </section>
      </main>

      {/* Thumb Zone: Brick Reserve + Verify Button */}
      <footer className="sticky bottom-0 z-10 bg-slate-100/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-4 pt-3 pb-5 space-y-3 shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.18)]">
        {!isSolved ? (
          <>
            {availableBricks.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Réserve de briques ({availableBricks.length})
                  </span>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    Touchez pour placer
                  </span>
                </div>
                <div className="max-h-48 overflow-y-auto space-y-2 pr-0.5">
                  {availableBricks.map((brick) => (
                    <button
                      key={brick.id}
                      type="button"
                      onClick={() => handlePlaceBrick(brick.id)}
                      disabled={allSlotsFilled}
                      className="w-full text-left rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 shadow-sm hover:border-indigo-400 dark:hover:border-indigo-500 disabled:opacity-50 active:scale-[0.98] transition"
                    >
                      <MathText text={brick.text} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleVerify}
              disabled={!allSlotsFilled}
              className={`w-full py-3.5 px-4 rounded-2xl font-semibold text-sm transition active:scale-[0.98] ${
                allSlotsFilled
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/25'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
              }`}
            >
              {allSlotsFilled
                ? "Vérifier l'enchaînement"
                : `Placez encore ${totalSlots - filledCount} brique${
                    totalSlots - filledCount > 1 ? 's' : ''
                  }`}
            </button>
          </>
        ) : (
          <div className="space-y-2.5 animate-pop-in">
            <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-emerald-800 dark:text-emerald-200">
              <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-sm">Enchaînement exact !</p>
                <p>Question marquée comme maîtrisée.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowSolution(true)}
                className="py-3 px-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold text-sm active:scale-98 transition"
              >
                Corrigé complet
              </button>
              {currentIndex < flatList.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((i) => i + 1)}
                  className="py-3 px-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md active:scale-98 transition"
                >
                  Suivante →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onBack}
                  className="py-3 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-md active:scale-98 transition"
                >
                  Terminer le sujet
                </button>
              )}
            </div>
          </div>
        )}
      </footer>

      {/* Hint Drawer */}
      <BottomDrawer
        open={showHint}
        onClose={() => setShowHint(false)}
        title="Indice méthodologique"
        icon={<Lightbulb className="w-5 h-5 text-amber-500" />}
      >
        <div className="text-[15px] leading-relaxed">
          <MathText text={currentQuestion.indice} />
        </div>
      </BottomDrawer>

      {/* Solution Drawer */}
      <BottomDrawer
        open={showSolution}
        onClose={() => setShowSolution(false)}
        title="Corrigé complet rédigé"
        icon={<BookOpen className="w-5 h-5 text-indigo-500" />}
      >
        <div className="text-[15px] leading-relaxed">
          <MathText text={currentQuestion.correction_complete} />
        </div>
      </BottomDrawer>
    </div>
  );
};
