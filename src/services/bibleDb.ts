import { STARTER_SYNOD, CompactVerse } from '../data/starterVerses';
import { TRANSLATION_CATALOG } from '../data/translations';
import {
  BibleVerse,
  DownloadedTranslationInfo,
  PlanProgress,
  ReaderSettings,
  SearchHit,
  VerseAnnotation,
} from '../types/bible';

const DB_NAME = 'slovo_bible_offline_v1';
const DB_VERSION = 1;

const STORE_TRANSLATIONS = 'translations';
const STORE_CHAPTERS = 'chapters';
const STORE_ANNOTATIONS = 'annotations';
const STORE_PLANS = 'plans';
const STORE_META = 'meta';

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  theme: 'obsidian',
  fontSize: 19,
  lineHeight: 1.78,
  fontFamily: 'serif',
  showVerseNumbers: true,
  paragraphMode: false,
  cleanMode: false,
  primaryTranslation: 'SYNOD',
  secondaryTranslation: null,
};

interface StoredTranslationRecord {
  code: string;
  verses: CompactVerse[];
  verseCount: number;
  sizeBytes: number;
  downloadedAt: number;
}

interface StoredChapterRecord {
  key: string; // `${code}:${book}:${chapter}`
  verses: CompactVerse[];
  cachedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_TRANSLATIONS)) {
        db.createObjectStore(STORE_TRANSLATIONS, { keyPath: 'code' });
      }
      if (!db.objectStoreNames.contains(STORE_CHAPTERS)) {
        db.createObjectStore(STORE_CHAPTERS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_ANNOTATIONS)) {
        db.createObjectStore(STORE_ANNOTATIONS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_PLANS)) {
        db.createObjectStore(STORE_PLANS, { keyPath: 'planId' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function stripTags(html: string): string {
  return html
    .replace(/<S>\d+<\/S>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getStarterChapter(code: string, book: number, chapter: number): BibleVerse[] {
  if (code !== 'SYNOD') return [];
  return STARTER_SYNOD
    .filter((v) => v.b === book && v.c === chapter)
    .map((v) => ({ book: v.b, chapter: v.c, verse: v.v, text: v.t }));
}

export async function getDownloadedTranslations(): Promise<DownloadedTranslationInfo[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRANSLATIONS, 'readonly');
    const store = tx.objectStore(STORE_TRANSLATIONS);
    const req = store.getAll();
    req.onsuccess = () => {
      const rows = (req.result as StoredTranslationRecord[]) || [];
      resolve(
        rows.map((r) => ({
          code: r.code,
          verseCount: r.verseCount,
          sizeBytes: r.sizeBytes,
          downloadedAt: r.downloadedAt,
        }))
      );
    };
    req.onerror = () => reject(req.error);
  });
}

export async function isTranslationDownloaded(code: string): Promise<boolean> {
  const db = await openDb();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_TRANSLATIONS, 'readonly');
    const req = tx.objectStore(STORE_TRANSLATIONS).getKey(code);
    req.onsuccess = () => resolve(Boolean(req.result));
    req.onerror = () => resolve(false);
  });
}

export async function downloadTranslation(
  code: string,
  onProgress?: (percent: number, loadedBytes: number, totalBytes: number) => void
): Promise<DownloadedTranslationInfo> {
  const meta = TRANSLATION_CATALOG.find((t) => t.code === code);
  if (!meta) {
    throw new Error(`Перевод ${code} не найден в каталоге.`);
  }

  const response = await fetch(meta.url);
  if (!response.ok) {
    throw new Error(`Ошибка загрузки (${response.status})`);
  }

  const totalHeader = response.headers.get('content-length');
  const totalBytes = totalHeader ? parseInt(totalHeader, 10) : Math.round(meta.approxSizeMb * 1024 * 1024);

  let rawText = '';
  let loadedBytes = 0;

  if (response.body) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    const chunks: string[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        loadedBytes += value.byteLength;
        chunks.push(decoder.decode(value, { stream: true }));
        if (onProgress) {
          const pct = totalBytes > 0 ? Math.min(96, Math.round((loadedBytes / totalBytes) * 100)) : 50;
          onProgress(pct, loadedBytes, totalBytes);
        }
      }
    }
    chunks.push(decoder.decode());
    rawText = chunks.join('');
  } else {
    rawText = await response.text();
    loadedBytes = rawText.length;
  }

  if (onProgress) onProgress(98, loadedBytes, totalBytes);

  const parsed = JSON.parse(rawText) as Array<{
    book: number;
    chapter: number;
    verse: number;
    text: string;
  }>;

  const compact: CompactVerse[] = parsed.map((v) => ({
    b: v.book,
    c: v.chapter,
    v: v.verse,
    t: stripTags(v.text),
  }));

  const record: StoredTranslationRecord = {
    code,
    verses: compact,
    verseCount: compact.length,
    sizeBytes: loadedBytes || rawText.length,
    downloadedAt: Date.now(),
  };

  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_TRANSLATIONS, 'readwrite');
    tx.objectStore(STORE_TRANSLATIONS).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  if (onProgress) onProgress(100, record.sizeBytes, record.sizeBytes);

  return {
    code: record.code,
    verseCount: record.verseCount,
    sizeBytes: record.sizeBytes,
    downloadedAt: record.downloadedAt,
  };
}

export async function removeDownloadedTranslation(code: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRANSLATIONS, 'readwrite');
    tx.objectStore(STORE_TRANSLATIONS).delete(code);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getChapterVerses(
  code: string,
  book: number,
  chapter: number
): Promise<{ verses: BibleVerse[]; source: 'full-offline' | 'starter-offline' | 'cached-offline' | 'network' }> {
  const db = await openDb();

  // 1. Check full offline translation in IndexedDB
  const fullRecord = await new Promise<StoredTranslationRecord | undefined>((resolve) => {
    const tx = db.transaction(STORE_TRANSLATIONS, 'readonly');
    const req = tx.objectStore(STORE_TRANSLATIONS).get(code);
    req.onsuccess = () => resolve(req.result as StoredTranslationRecord | undefined);
    req.onerror = () => resolve(undefined);
  });

  if (fullRecord) {
    const verses = fullRecord.verses
      .filter((v) => v.b === book && v.c === chapter)
      .map((v) => ({ book: v.b, chapter: v.c, verse: v.v, text: v.t }))
      .sort((a, b) => a.verse - b.verse);
    return { verses, source: 'full-offline' };
  }

  // 2. Check pre-bundled offline starter chapters
  const starter = getStarterChapter(code, book, chapter);
  if (starter.length > 0) {
    return { verses: starter, source: 'starter-offline' };
  }

  // 3. Check single-chapter cache in IndexedDB
  const chapterKey = `${code}:${book}:${chapter}`;
  const cachedChapter = await new Promise<StoredChapterRecord | undefined>((resolve) => {
    const tx = db.transaction(STORE_CHAPTERS, 'readonly');
    const req = tx.objectStore(STORE_CHAPTERS).get(chapterKey);
    req.onsuccess = () => resolve(req.result as StoredChapterRecord | undefined);
    req.onerror = () => resolve(undefined);
  });

  if (cachedChapter && cachedChapter.verses.length > 0) {
    return {
      verses: cachedChapter.verses.map((v) => ({ book: v.b, chapter: v.c, verse: v.v, text: v.t })),
      source: 'cached-offline',
    };
  }

  // 4. Fetch on-demand from bolls.life and cache in IndexedDB
  const res = await fetch(`https://bolls.life/get-text/${encodeURIComponent(code)}/${book}/${chapter}/`);
  if (!res.ok) {
    throw new Error(`Не удалось загрузить главу (${res.status}).`);
  }
  const data = (await res.json()) as Array<{ verse: number; text: string }>;
  const compact: CompactVerse[] = data.map((item) => ({
    b: book,
    c: chapter,
    v: item.verse,
    t: stripTags(item.text),
  }));

  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_CHAPTERS, 'readwrite');
    tx.objectStore(STORE_CHAPTERS).put({
      key: chapterKey,
      verses: compact,
      cachedAt: Date.now(),
    } satisfies StoredChapterRecord);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });

  return {
    verses: compact.map((v) => ({ book: v.b, chapter: v.c, verse: v.v, text: v.t })),
    source: 'network',
  };
}

export async function searchVersesOffline(
  query: string,
  translationCode: string,
  testamentFilter: 'ALL' | 'OT' | 'NT' = 'ALL',
  bookFilter: number | null = null,
  limit = 80
): Promise<{ hits: SearchHit[]; searchedFullBible: boolean }> {
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) {
    return { hits: [], searchedFullBible: false };
  }

  const db = await openDb();
  const fullRecord = await new Promise<StoredTranslationRecord | undefined>((resolve) => {
    const tx = db.transaction(STORE_TRANSLATIONS, 'readonly');
    const req = tx.objectStore(STORE_TRANSLATIONS).get(translationCode);
    req.onsuccess = () => resolve(req.result as StoredTranslationRecord | undefined);
    req.onerror = () => resolve(undefined);
  });

  let pool: CompactVerse[] = [];
  let searchedFullBible = false;

  if (fullRecord) {
    pool = fullRecord.verses;
    searchedFullBible = true;
  } else {
    // Combine starter verses + any cached chapters for this translation
    const starter = translationCode === 'SYNOD' ? STARTER_SYNOD : [];
    const cachedChapters = await new Promise<StoredChapterRecord[]>((resolve) => {
      const tx = db.transaction(STORE_CHAPTERS, 'readonly');
      const req = tx.objectStore(STORE_CHAPTERS).getAll();
      req.onsuccess = () => resolve((req.result as StoredChapterRecord[]) || []);
      req.onerror = () => resolve([]);
    });

    const prefix = `${translationCode}:`;
    const seen = new Set<string>();
    const combined: CompactVerse[] = [];

    for (const v of starter) {
      const k = `${v.b}:${v.c}:${v.v}`;
      seen.add(k);
      combined.push(v);
    }
    for (const ch of cachedChapters) {
      if (ch.key.startsWith(prefix)) {
        for (const v of ch.verses) {
          const k = `${v.b}:${v.c}:${v.v}`;
          if (!seen.has(k)) {
            seen.add(k);
            combined.push(v);
          }
        }
      }
    }
    pool = combined;
  }

  const hits: SearchHit[] = [];
  for (let i = 0; i < pool.length; i++) {
    const v = pool[i];
    if (bookFilter !== null && v.b !== bookFilter) continue;
    if (testamentFilter === 'OT' && v.b > 39) continue;
    if (testamentFilter === 'NT' && v.b < 40) continue;

    if (v.t.toLowerCase().includes(needle)) {
      hits.push({
        book: v.b,
        chapter: v.c,
        verse: v.v,
        text: v.t,
        translationCode,
      });
      if (hits.length >= limit) break;
    }
  }

  return { hits, searchedFullBible };
}

// Annotations (Highlights, Notes, Bookmarks)
export async function getAllAnnotations(): Promise<VerseAnnotation[]> {
  const db = await openDb();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_ANNOTATIONS, 'readonly');
    const req = tx.objectStore(STORE_ANNOTATIONS).getAll();
    req.onsuccess = () => {
      const list = (req.result as VerseAnnotation[]) || [];
      resolve(list.sort((a, b) => b.updatedAt - a.updatedAt));
    };
    req.onerror = () => resolve([]);
  });
}

export async function saveAnnotation(annotation: VerseAnnotation): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ANNOTATIONS, 'readwrite');
    if (!annotation.highlight && !annotation.note?.trim() && !annotation.bookmark) {
      tx.objectStore(STORE_ANNOTATIONS).delete(annotation.key);
    } else {
      tx.objectStore(STORE_ANNOTATIONS).put(annotation);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Reading Plans Progress
export async function getAllPlanProgress(): Promise<Record<string, PlanProgress>> {
  const db = await openDb();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_PLANS, 'readonly');
    const req = tx.objectStore(STORE_PLANS).getAll();
    req.onsuccess = () => {
      const list = (req.result as PlanProgress[]) || [];
      const map: Record<string, PlanProgress> = {};
      for (const item of list) map[item.planId] = item;
      resolve(map);
    };
    req.onerror = () => resolve({});
  });
}

export async function savePlanProgress(progress: PlanProgress): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PLANS, 'readwrite');
    tx.objectStore(STORE_PLANS).put(progress);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Reader Settings & Last Location (fast localStorage + IndexedDB sync)
const SETTINGS_LS_KEY = 'slovo_reader_settings_v1';
const LAST_LOC_LS_KEY = 'slovo_last_location_v1';
const SEARCH_HIST_LS_KEY = 'slovo_search_history_v1';

export function loadReaderSettings(): ReaderSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_LS_KEY);
    if (!raw) return DEFAULT_READER_SETTINGS;
    const merged: ReaderSettings = { ...DEFAULT_READER_SETTINGS, ...JSON.parse(raw) };
    const validCodes = new Set(TRANSLATION_CATALOG.map((t) => t.code));
    if (!validCodes.has(merged.primaryTranslation)) merged.primaryTranslation = 'SYNOD';
    if (merged.secondaryTranslation && !validCodes.has(merged.secondaryTranslation)) {
      merged.secondaryTranslation = null;
    }
    return merged;
  } catch {
    return DEFAULT_READER_SETTINGS;
  }
}

export function persistReaderSettings(settings: ReaderSettings): void {
  try {
    localStorage.setItem(SETTINGS_LS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLastLocation(): { book: number; chapter: number } {
  try {
    const raw = localStorage.getItem(LAST_LOC_LS_KEY);
    if (!raw) return { book: 43, chapter: 1 }; // От Иоанна 1 глава
    const parsed = JSON.parse(raw);
    if (parsed?.book && parsed?.chapter) return parsed;
  } catch {
    // ignore
  }
  return { book: 43, chapter: 1 };
}

export function persistLastLocation(book: number, chapter: number): void {
  try {
    localStorage.setItem(LAST_LOC_LS_KEY, JSON.stringify({ book, chapter }));
  } catch {
    // ignore
  }
}

export function loadSearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(SEARCH_HIST_LS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : ['любовь', 'пастырь', 'свет', 'мир', 'Ин 3:16'];
  } catch {
    return ['любовь', 'пастырь', 'свет', 'мир'];
  }
}

export function saveSearchHistory(items: string[]): void {
  try {
    localStorage.setItem(SEARCH_HIST_LS_KEY, JSON.stringify(items.slice(0, 8)));
  } catch {
    // ignore
  }
}
