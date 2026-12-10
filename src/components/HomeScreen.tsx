import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CloudOff,
  Filter,
  RefreshCw,
  Settings,
  Sparkles,
} from 'lucide-react';
import { Catalogue, CatalogueItem, ProgressMap, Sujet } from '../types/maths';
import { getQuestionStatus } from '../services/storage';

interface HomeScreenProps {
  catalogue: Catalogue | null;
  cachedSubjects: Record<string, Sujet>;
  progress: ProgressMap;
  loading: boolean;
  syncing: boolean;
  statusNote: string | null;
  filterUnmastered: boolean;
  onToggleFilter: () => void;
  onRefresh: () => void;
  onSelectSubject: (item: CatalogueItem) => void;
  onOpenSettings: () => void;
}

function getSubjectStats(sujet: Sujet | undefined, progress: ProgressMap) {
  if (!sujet) return { total: 0, mastered: 0, inProgress: 0 };
  let total = 0;
  let mastered = 0;
  let inProgress = 0;
  for (const ex of sujet.exercices) {
    for (const q of ex.questions) {
      total += 1;
      const status = getQuestionStatus(progress, sujet.id, ex.id, q.id);
      if (status === 'maitrise') mastered += 1;
      else if (status === 'en_cours') inProgress += 1;
    }
  }
  return { total, mastered, inProgress };
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  catalogue,
  cachedSubjects,
  progress,
  loading,
  syncing,
  statusNote,
  filterUnmastered,
  onToggleFilter,
  onRefresh,
  onSelectSubject,
  onOpenSettings,
}) => {
  const sujets = catalogue?.sujets ?? [];

  const visibleSubjects = sujets.filter((item) => {
    if (!filterUnmastered) return true;
    const sujet = cachedSubjects[item.id];
    if (!sujet) return true; // Keep uncached subjects visible
    const stats = getSubjectStats(sujet, progress);
    return stats.total === 0 || stats.mastered < stats.total;
  });

  return (
    <div className="min-h-screen flex flex-col max-w-lg mx-auto bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 px-4 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                Briques CAPES
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Démonstrations tactiles sans clavier
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 shadow-sm active:scale-95 transition"
            aria-label="Paramètres"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>

        {/* Filter + Sync row */}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleFilter}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium border transition active:scale-98 ${
              filterUnmastered
                ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>{filterUnmastered ? 'Non maîtrisées uniquement' : 'Toutes les questions'}</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={syncing || loading}
            className="flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl text-xs font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white shadow-sm active:scale-95 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>Rafraîchir</span>
          </button>
        </div>

        {statusNote && (
          <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
            <CloudOff className="w-4 h-4 shrink-0" />
            <span>{statusNote}</span>
          </div>
        )}
      </header>

      {/* Subject List */}
      <main className="flex-1 px-4 py-4 space-y-3 pb-10">
        {loading && sujets.length === 0 ? (
          <div className="space-y-3 pt-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : visibleSubjects.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {filterUnmastered
                ? 'Tous les sujets chargés sont maîtrisés !'
                : 'Aucun sujet disponible.'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {filterUnmastered
                ? 'Désactivez le filtre pour revoir tous les sujets.'
                : 'Vérifiez votre connexion ou l’URL du catalogue dans les paramètres.'}
            </p>
          </div>
        ) : (
          visibleSubjects.map((item) => {
            const sujet = cachedSubjects[item.id];
            const stats = getSubjectStats(sujet, progress);
            const pct = stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0;
            const isComplete = stats.total > 0 && stats.mastered === stats.total;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSubject(item)}
                className="w-full text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-sm hover:border-indigo-300 dark:hover:border-indigo-700 active:scale-[0.99] transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
                        Session {item.session}
                      </span>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                        {item.epreuve}
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                      {item.titre}
                    </h2>
                  </div>

                  <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400">
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-3.5">
                  {sujet ? (
                    <>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-slate-600 dark:text-slate-300">
                          {stats.mastered} / {stats.total} question{stats.total > 1 ? 's' : ''} validée
                          {stats.mastered > 1 ? 's' : ''}
                        </span>
                        <span
                          className={`font-semibold ${
                            isComplete
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-indigo-600 dark:text-indigo-400'
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isComplete ? 'bg-emerald-500' : 'bg-indigo-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Touchez pour charger et mettre en cache hors-ligne</span>
                    </div>
                  )}
                </div>
              </button>
            );
          })
        )}
      </main>
    </div>
  );
};
