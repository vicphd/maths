import { useCallback, useEffect, useState } from 'react';
import {
  AppSettings,
  Catalogue,
  CatalogueItem,
  ProgressMap,
  QuestionStatus,
  Sujet,
} from './types/maths';
import {
  loadProgress,
  loadSettings,
  makeQuestionKey,
  saveProgress,
  saveSettings,
} from './services/storage';
import {
  clearAllJsonCache,
  getCachedSubject,
  loadCatalogue,
  loadSubject,
  syncAllSubjects,
} from './services/dataService';
import { HomeScreen } from './components/HomeScreen';
import { SubjectScreen } from './components/SubjectScreen';
import { TrainingScreen } from './components/TrainingScreen';
import { SettingsDrawer } from './components/SettingsDrawer';

type ViewState =
  | { name: 'home' }
  | { name: 'subject'; sujet: Sujet }
  | { name: 'training'; sujet: Sujet; questionIndex: number };

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress());
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [cachedSubjects, setCachedSubjects] = useState<Record<string, Sujet>>({});
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [view, setView] = useState<ViewState>({ name: 'home' });

  // Apply theme mode (auto / light / dark)
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark =
        settings.theme === 'dark' || (settings.theme === 'auto' && media.matches);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [settings.theme]);

  const hydrateCachedSubjects = useCallback(async (cat: Catalogue) => {
    const entries = await Promise.all(
      cat.sujets.map(async (item) => {
        const cached = await getCachedSubject(item.id);
        return cached ? ([item.id, cached.sujet] as const) : null;
      })
    );
    const map: Record<string, Sujet> = {};
    for (const entry of entries) {
      if (entry) map[entry[0]] = entry[1];
    }
    setCachedSubjects(map);
  }, []);

  const fetchCatalogueAndWarm = useCallback(
    async (url: string, forceRefresh = false) => {
      if (forceRefresh) setSyncing(true);
      else setLoading(true);

      try {
        const result = await loadCatalogue(url, forceRefresh);
        setCatalogue(result.catalogue);
        setStatusNote(result.error ?? null);

        if (forceRefresh) {
          const syncStats = await syncAllSubjects(result.catalogue, url);
          if (syncStats.failed > 0) {
            setStatusNote(
              `${syncStats.updated} sujet(s) synchronisé(s), ${syncStats.failed} inaccessible(s).`
            );
          }
        } else {
          // Pre-warm uncached subjects quietly in background so progress bars appear right away
          await Promise.all(
            result.catalogue.sujets.map((item) =>
              loadSubject(item, url, false).catch(() => undefined)
            )
          );
        }

        await hydrateCachedSubjects(result.catalogue);
      } catch (err) {
        setStatusNote(err instanceof Error ? err.message : 'Erreur de chargement du catalogue');
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [hydrateCachedSubjects]
  );

  useEffect(() => {
    fetchCatalogueAndWarm(settings.catalogueUrl, false);
  }, [fetchCatalogueAndWarm, settings.catalogueUrl]);

  const handleSaveSettings = (next: AppSettings) => {
    const urlChanged = next.catalogueUrl !== settings.catalogueUrl;
    setSettings(next);
    saveSettings(next);
    if (urlChanged) {
      fetchCatalogueAndWarm(next.catalogueUrl, true);
    }
  };

  const handleToggleFilter = () => {
    const next = { ...settings, filterUnmastered: !settings.filterUnmastered };
    setSettings(next);
    saveSettings(next);
  };

  const handleSelectSubject = async (item: CatalogueItem) => {
    try {
      const { sujet } = await loadSubject(item, settings.catalogueUrl, false);
      setCachedSubjects((prev) => ({ ...prev, [sujet.id]: sujet }));
      setView({ name: 'subject', sujet });
    } catch (err) {
      setStatusNote(
        err instanceof Error ? err.message : `Impossible de charger le sujet ${item.titre}`
      );
    }
  };

  const handleUpdateQuestionStatus = (
    sujetId: string,
    exerciceId: string,
    questionId: string,
    status: QuestionStatus
  ) => {
    const key = makeQuestionKey(sujetId, exerciceId, questionId);
    setProgress((prev) => {
      const next = { ...prev, [key]: status };
      saveProgress(next);
      return next;
    });
  };

  const handleClearCache = async () => {
    await clearAllJsonCache();
    setCachedSubjects({});
  };

  const handleResetProgress = () => {
    setProgress({});
    saveProgress({});
  };

  return (
    <>
      {view.name === 'home' && (
        <HomeScreen
          catalogue={catalogue}
          cachedSubjects={cachedSubjects}
          progress={progress}
          loading={loading}
          syncing={syncing}
          statusNote={statusNote}
          filterUnmastered={settings.filterUnmastered}
          onToggleFilter={handleToggleFilter}
          onRefresh={() => fetchCatalogueAndWarm(settings.catalogueUrl, true)}
          onSelectSubject={handleSelectSubject}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {view.name === 'subject' && (
        <SubjectScreen
          sujet={view.sujet}
          progress={progress}
          filterUnmastered={settings.filterUnmastered}
          onBack={() => setView({ name: 'home' })}
          onStartQuestion={(index) =>
            setView({ name: 'training', sujet: view.sujet, questionIndex: index })
          }
        />
      )}

      {view.name === 'training' && (
        <TrainingScreen
          sujet={view.sujet}
          initialIndex={view.questionIndex}
          progress={progress}
          onBack={() => setView({ name: 'subject', sujet: view.sujet })}
          onUpdateStatus={(exerciceId, questionId, status) =>
            handleUpdateQuestionStatus(view.sujet.id, exerciceId, questionId, status)
          }
        />
      )}

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        onClearCache={handleClearCache}
        onResetProgress={handleResetProgress}
      />
    </>
  );
}

export default App;
