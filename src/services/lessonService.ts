import { getLessonsByCourse, LessonIndexItem } from '../data/courses';

export type LessonBlock =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'blockquote'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'question'; id: string; label: string; placeholder: string };

export interface ParsedLessonContent {
  slug: string;
  title: string;
  reference: string;
  course: string;
  order: number;
  blocks: LessonBlock[];
  questionIds: string[];
  rawUpdatedAt: number;
}

const LESSON_DB_NAME = 'slovo_lessons_offline_v1';
const LESSON_DB_VERSION = 1;
const STORE_LESSONS = 'lessons';
const STORE_LOCAL_ANSWERS = 'local_answers';

function openLessonsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(LESSON_DB_NAME, LESSON_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_LESSONS)) {
        db.createObjectStore(STORE_LESSONS, { keyPath: 'slug' });
      }
      if (!db.objectStoreNames.contains(STORE_LOCAL_ANSWERS)) {
        db.createObjectStore(STORE_LOCAL_ANSWERS, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&nbsp;/g, ' ')
    .replace(/&laquo;/g, '«')
    .replace(/&raquo;/g, '»')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, '')
    .trim();
}

export function parseLessonMarkdown(raw: string, meta: LessonIndexItem): ParsedLessonContent {
  // Strip frontmatter
  const body = raw.replace(/^---\s*\n[\s\S]*?\n---\s*\n?/, '').trim();

  // Extract question blocks first by splitting around <div class="question-block">...</div>
  const blocks: LessonBlock[] = [];
  const questionIds: string[] = [];

  const qBlockRegex =
    /<div\s+class=["']question-block["'][^>]*>([\s\S]*?)<\/div>/gi;

  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const pushMarkdownChunk = (chunk: string) => {
    const lines = chunk.split(/\r?\n/);
    let listAcc: string[] = [];
    let quoteAcc: string[] = [];

    const flushList = () => {
      if (listAcc.length > 0) {
        blocks.push({ type: 'list', items: listAcc });
        listAcc = [];
      }
    };

    const flushQuote = () => {
      if (quoteAcc.length > 0) {
        blocks.push({ type: 'blockquote', text: quoteAcc.join(' ') });
        quoteAcc = [];
      }
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        flushList();
        flushQuote();
        continue;
      }

      if (line.startsWith('### ')) {
        flushList();
        flushQuote();
        blocks.push({ type: 'h3', text: line.slice(4).trim() });
      } else if (line.startsWith('## ')) {
        flushList();
        flushQuote();
        blocks.push({ type: 'h2', text: line.slice(3).trim() });
      } else if (line.startsWith('# ')) {
        flushList();
        flushQuote();
        blocks.push({ type: 'h2', text: line.slice(2).trim() });
      } else if (line.startsWith('> ')) {
        flushList();
        quoteAcc.push(line.slice(2).trim());
      } else if (/^[-*•]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
        flushQuote();
        listAcc.push(line.replace(/^([-*•]|\d+\.)\s+/, '').trim());
      } else {
        flushList();
        flushQuote();
        blocks.push({ type: 'paragraph', text: line });
      }
    }

    flushList();
    flushQuote();
  };

  while ((match = qBlockRegex.exec(body)) !== null) {
    const before = body.slice(lastIdx, match.index);
    if (before.trim()) pushMarkdownChunk(before);

    const inner = match[1];
    const labelMatch = inner.match(/<label[^>]*>([\s\S]*?)<\/label>/i);
    const qAttrMatch =
      inner.match(/data-question=["']([^"']+)["']/i) || inner.match(/id=["']([^"']+)["']/i);
    const placeholderMatch = inner.match(/placeholder=["']([^"']*)["']/i);

    const qId = qAttrMatch ? qAttrMatch[1] : `q${questionIds.length + 1}`;
    const label = labelMatch ? decodeHtmlEntities(labelMatch[1]) : `Вопрос ${questionIds.length + 1}`;
    const placeholder = placeholderMatch ? decodeHtmlEntities(placeholderMatch[1]) : 'Ваш ответ...';

    questionIds.push(qId);
    blocks.push({ type: 'question', id: qId, label, placeholder });

    lastIdx = match.index + match[0].length;
  }

  const tail = body.slice(lastIdx);
  if (tail.trim()) pushMarkdownChunk(tail);

  return {
    slug: meta.slug,
    title: meta.title,
    reference: meta.reference,
    course: meta.course,
    order: meta.order,
    blocks,
    questionIds,
    rawUpdatedAt: Date.now(),
  };
}

export async function getLessonContent(meta: LessonIndexItem): Promise<ParsedLessonContent> {
  const db = await openLessonsDb();
  const cached = await new Promise<ParsedLessonContent | undefined>((resolve) => {
    const tx = db.transaction(STORE_LESSONS, 'readonly');
    const req = tx.objectStore(STORE_LESSONS).get(meta.slug);
    req.onsuccess = () => resolve(req.result as ParsedLessonContent | undefined);
    req.onerror = () => resolve(undefined);
  });

  if (cached) return cached;

  const url = `https://raw.githubusercontent.com/Slakwik/bible-learning/main/_lessons/${encodeURIComponent(meta.file)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Не удалось загрузить урок (${res.status}).`);
  }
  const raw = await res.text();
  const parsed = parseLessonMarkdown(raw, meta);

  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_LESSONS, 'readwrite');
    tx.objectStore(STORE_LESSONS).put(parsed);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });

  return parsed;
}

export async function getCachedLessonSlugs(): Promise<Set<string>> {
  const db = await openLessonsDb();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_LESSONS, 'readonly');
    const req = tx.objectStore(STORE_LESSONS).getAllKeys();
    req.onsuccess = () => resolve(new Set((req.result as string[]) || []));
    req.onerror = () => resolve(new Set());
  });
}

export async function downloadCourseOffline(
  courseId: string,
  onProgress?: (done: number, total: number) => void
): Promise<void> {
  const lessons = getLessonsByCourse(courseId);
  let done = 0;
  const total = lessons.length;
  for (const lesson of lessons) {
    await getLessonContent(lesson);
    done += 1;
    onProgress?.(done, total);
  }
}

export async function getLocalLessonAnswers(
  slug: string,
  classId?: string
): Promise<Record<string, string>> {
  const key = classId ? `class:${classId}:${slug}` : `personal:${slug}`;
  const db = await openLessonsDb();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_LOCAL_ANSWERS, 'readonly');
    const req = tx.objectStore(STORE_LOCAL_ANSWERS).get(key);
    req.onsuccess = () => resolve((req.result?.answers as Record<string, string>) || {});
    req.onerror = () => resolve({});
  });
}

export async function saveLocalLessonAnswers(
  slug: string,
  answers: Record<string, string>,
  classId?: string
): Promise<void> {
  const key = classId ? `class:${classId}:${slug}` : `personal:${slug}`;
  const db = await openLessonsDb();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_LOCAL_ANSWERS, 'readwrite');
    tx.objectStore(STORE_LOCAL_ANSWERS).put({
      key,
      slug,
      classId: classId || null,
      answers,
      updatedAt: Date.now(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function getAllLocalLessonAnswersMap(): Promise<Record<string, Record<string, string>>> {
  const db = await openLessonsDb();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_LOCAL_ANSWERS, 'readonly');
    const req = tx.objectStore(STORE_LOCAL_ANSWERS).getAll();
    req.onsuccess = () => {
      const rows = (req.result as Array<{ key: string; slug: string; classId: string | null; answers: Record<string, string> }>) || [];
      const out: Record<string, Record<string, string>> = {};
      for (const r of rows) {
        if (!r.classId && r.answers && Object.values(r.answers).some((v) => v.trim().length > 0)) {
          out[r.slug] = r.answers;
        }
      }
      resolve(out);
    };
    req.onerror = () => resolve({});
  });
}
