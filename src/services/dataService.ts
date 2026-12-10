import { CachedSubjectEntry, Catalogue, CatalogueItem, Sujet } from '../types/maths';
import { DEFAULT_CATALOGUE_URL } from './storage';

const DB_NAME = 'briques_capes_cache_db';
const DB_VERSION = 1;
const STORE_NAME = 'json_cache';
const CATALOGUE_CACHE_KEY = '__catalogue__';
const LS_FALLBACK_PREFIX = 'briques_cache_fb_';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openDb();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(LS_FALLBACK_PREFIX + key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      localStorage.setItem(LS_FALLBACK_PREFIX + key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export async function clearAllJsonCache(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback cleanup
  }
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(LS_FALLBACK_PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore
  }
}

function resolveUrl(baseUrl: string, targetUrl: string): string {
  if (/^https?:\/\//i.test(targetUrl) || targetUrl.startsWith('./') || targetUrl.startsWith('/')) {
    // If targetUrl is relative (`./...`) and baseUrl is remote (`https://...`), resolve relative to baseUrl
    if (targetUrl.startsWith('./') && /^https?:\/\//i.test(baseUrl)) {
      return new URL(targetUrl, baseUrl).toString();
    }
    return targetUrl;
  }
  if (/^https?:\/\//i.test(baseUrl)) {
    return new URL(targetUrl, baseUrl).toString();
  }
  return targetUrl;
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} lors du chargement de ${url}`);
  }
  return (await response.json()) as T;
}

export interface CatalogueLoadResult {
  catalogue: Catalogue;
  source: 'remote' | 'local-fallback' | 'offline-cache';
  error?: string;
}

export async function loadCatalogue(
  configuredUrl: string,
  forceRefresh = false
): Promise<CatalogueLoadResult> {
  const url = configuredUrl.trim() || DEFAULT_CATALOGUE_URL;

  if (!forceRefresh) {
    const cached = await idbGet<{ catalogue: Catalogue; url: string }>(CATALOGUE_CACHE_KEY);
    if (cached && cached.url === url && cached.catalogue?.sujets?.length) {
      // Return cached immediately, or try network if online
      if (!navigator.onLine) {
        return { catalogue: cached.catalogue, source: 'offline-cache' };
      }
    }
  }

  try {
    const catalogue = await fetchJson<Catalogue>(url);
    if (!catalogue || !Array.isArray(catalogue.sujets)) {
      throw new Error('Format de catalogue.json invalide');
    }
    await idbSet(CATALOGUE_CACHE_KEY, { catalogue, url });
    return {
      catalogue,
      source: url === DEFAULT_CATALOGUE_URL ? 'local-fallback' : 'remote',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur réseau';
    // 1. Try offline cache
    const cached = await idbGet<{ catalogue: Catalogue }>(CATALOGUE_CACHE_KEY);
    if (cached?.catalogue?.sujets?.length) {
      return {
        catalogue: cached.catalogue,
        source: 'offline-cache',
        error: `Mode hors-ligne (${message})`,
      };
    }
    // 2. Fallback to bundled local catalogue if configuredUrl was remote
    if (url !== DEFAULT_CATALOGUE_URL) {
      try {
        const localCatalogue = await fetchJson<Catalogue>(DEFAULT_CATALOGUE_URL);
        await idbSet(CATALOGUE_CACHE_KEY, { catalogue: localCatalogue, url: DEFAULT_CATALOGUE_URL });
        return {
          catalogue: localCatalogue,
          source: 'local-fallback',
          error: `URL distante inaccessible (${message}). Repli sur le catalogue local.`,
        };
      } catch {
        // Fall through
      }
    }
    throw new Error(`Impossible de charger le catalogue : ${message}`);
  }
}

export async function getCachedSubject(sujetId: string): Promise<CachedSubjectEntry | null> {
  return idbGet<CachedSubjectEntry>(`subject_${sujetId}`);
}

export async function loadSubject(
  item: CatalogueItem,
  catalogueUrl: string,
  forceRefresh = false
): Promise<{ sujet: Sujet; fromCache: boolean }> {
  const cacheKey = `subject_${item.id}`;
  const cached = await idbGet<CachedSubjectEntry>(cacheKey);

  if (cached && !forceRefresh) {
    return { sujet: cached.sujet, fromCache: true };
  }

  const resolvedUrl = resolveUrl(catalogueUrl || DEFAULT_CATALOGUE_URL, item.url);
  try {
    const sujet = await fetchJson<Sujet>(resolvedUrl);
    if (!sujet || !Array.isArray(sujet.exercices)) {
      throw new Error('Format de sujet JSON invalide');
    }
    const entry: CachedSubjectEntry = {
      sujet,
      cachedAt: new Date().toISOString(),
      sourceUrl: resolvedUrl,
    };
    await idbSet(cacheKey, entry);
    return { sujet, fromCache: false };
  } catch (err) {
    if (cached) {
      return { sujet: cached.sujet, fromCache: true };
    }
    throw err;
  }
}

export async function syncAllSubjects(
  catalogue: Catalogue,
  catalogueUrl: string
): Promise<{ updated: number; failed: number }> {
  let updated = 0;
  let failed = 0;
  await Promise.all(
    catalogue.sujets.map(async (item) => {
      try {
        await loadSubject(item, catalogueUrl, true);
        updated += 1;
      } catch {
        failed += 1;
      }
    })
  );
  return { updated, failed };
}
