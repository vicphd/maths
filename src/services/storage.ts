import { AppSettings, ProgressMap, QuestionStatus } from '../types/maths';

const SETTINGS_KEY = 'briques_capes_settings_v1';
const PROGRESS_KEY = 'briques_capes_progress_v1';

export const DEFAULT_CATALOGUE_URL = './data/catalogue.json';

export const DEFAULT_SETTINGS: AppSettings = {
  catalogueUrl: DEFAULT_CATALOGUE_URL,
  theme: 'auto',
  filterUnmastered: false,
};

export function makeQuestionKey(sujetId: string, exerciceId: string, questionId: string): string {
  return `${sujetId}::${exerciceId}::${questionId}`;
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors in restricted environments
  }
}

export function loadProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as ProgressMap;
  } catch {
    return {};
  }
}

export function saveProgress(progress: ProgressMap): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors
  }
}

export function getQuestionStatus(
  progress: ProgressMap,
  sujetId: string,
  exerciceId: string,
  questionId: string
): QuestionStatus {
  return progress[makeQuestionKey(sujetId, exerciceId, questionId)] ?? 'non_fait';
}
