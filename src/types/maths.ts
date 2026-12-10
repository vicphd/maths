export interface CatalogueItem {
  id: string;
  titre: string;
  session: string;
  epreuve: string;
  url: string;
}

export interface Catalogue {
  version?: string;
  updatedAt?: string;
  sujets: CatalogueItem[];
}

export interface Question {
  id: string;
  enonce: string;
  indice: string;
  etapes_ordonnees: string[];
  intrus: string[];
  correction_complete: string;
}

export interface Exercice {
  id: string;
  titre: string;
  contexte?: string;
  questions: Question[];
}

export interface Sujet {
  id: string;
  titre: string;
  exercices: Exercice[];
}

export type QuestionStatus = 'non_fait' | 'en_cours' | 'maitrise';

export type ThemeMode = 'auto' | 'light' | 'dark';

export interface AppSettings {
  catalogueUrl: string;
  theme: ThemeMode;
  filterUnmastered: boolean;
}

export interface ProgressMap {
  /** Keyed by `${sujetId}::${exerciceId}::${questionId}` */
  [questionKey: string]: QuestionStatus;
}

export interface CachedSubjectEntry {
  sujet: Sujet;
  cachedAt: string;
  sourceUrl: string;
}
