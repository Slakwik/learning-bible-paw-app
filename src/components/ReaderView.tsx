import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { BIBLE_BOOKS, formatVerseRef, getBookById, HIGHLIGHT_COLORS } from '../data/books';
import { TRANSLATION_CATALOG, getTranslationMeta } from '../data/translations';
import { getChapterVerses } from '../services/bibleDb';
import {
  BibleVerse,
  DownloadedTranslationInfo,
  HighlightColor,
  PlanProgress,
  ReaderSettings,
  ReadingPlan,
  VerseAnnotation,
} from '../types/bible';

interface ReaderViewProps {
  book: number;
  chapter: number;
  targetVerse?: number;
  settings: ReaderSettings;
  annotationsMap: Record<string, VerseAnnotation>;
  downloadedMap: Record<string, DownloadedTranslationInfo>;
  activePlanContext: { plan: ReadingPlan; day: number } | null;
  planProgress: Record<string, PlanProgress>;
  onNavigate: (book: number, chapter: number) => void;
  onUpdateSettings: (patch: Partial<ReaderSettings>) => void;
  onSaveAnnotation: (annotation: VerseAnnotation) => Promise<void>;
  onTogglePlanDayComplete: (planId: string, day: number) => Promise<void>;
  onDismissPlanContext: () => void;
}

export const ReaderView: React.FC<ReaderViewProps> = ({
  book,
  chapter,
  targetVerse,
  settings,
  annotationsMap,
  downloadedMap,
  activePlanContext,
  planProgress,
  onNavigate,
  onUpdateSettings,
  onSaveAnnotation,
  onTogglePlanDayComplete,
  onDismissPlanContext,
}) => {
  const [verses, setVerses] = useState<BibleVerse[]>([]);
  const [parallelVerses, setParallelVerses] = useState<BibleVerse[]>([]);
  const [dataSource, setDataSource] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showBookDrawer, setShowBookDrawer] = useState(false);
  const [drawerBookId, setDrawerBookId] = useState<number>(book);
  const [drawerTestament, setDrawerTestament] = useState<'ALL' | 'OT' | 'NT'>('ALL');
  const [bookSearch, setBookSearch] = useState('');

  const [showTypography, setShowTypography] = useState(false);
  const [selectedVerses, setSelectedVerses] = useState<number[]>([]);
  const [noteDraft, setNoteDraft] = useState('');
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [compareModalVerse, setCompareModalVerse] = useState<number | null>(null);
  const [compareResults, setCompareResults] = useState<Array<{ code: string; name: string; text: string }>>([]);
  const [cleanPeekControls, setCleanPeekControls] = useState(true);

  const verseRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const currentBook = getBookById(book) || BIBLE_BOOKS[42];
  const primaryMeta = getTranslationMeta(settings.primaryTranslation);
  const secondaryMeta = settings.secondaryTranslation
    ? getTranslationMeta(settings.secondaryTranslation)
    : null;

  useEffect(() => {
    setDrawerBookId(book);
    setSelectedVerses([]);
    setShowNoteEditor(false);
  }, [book, chapter]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getChapterVerses(settings.primaryTranslation, book, chapter);
        if (!active) return;
        setVerses(res.verses);
        setDataSource(res.source);

        if (settings.secondaryTranslation) {
          try {
            const sec = await getChapterVerses(settings.secondaryTranslation, book, chapter);
            if (active) setParallelVerses(sec.verses);
          } catch {
            if (active) setParallelVerses([]);
          }
        } else {
          setParallelVerses([]);
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? `${err.message} Проверьте подключение или скачайте перевод для работы офлайн.`
            : 'Глава недоступна без интернета. Скачайте полный перевод в разделе «Переводы».'
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [book, chapter, settings.primaryTranslation, settings.secondaryTranslation, downloadedMap]);

  useEffect(() => {
    if (!loading && targetVerse && verseRefs.current[targetVerse]) {
      const el = verseRefs.current[targetVerse];
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (!loading && !targetVerse) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [loading, targetVerse, book, chapter]);

  const parallelLookup = useMemo(() => {
    const map: Record<number, string> = {};
    for (const v of parallelVerses) map[v.verse] = v.text;
    return map;
  }, [parallelVerses]);

  const goPrevChapter = () => {
    if (chapter > 1) {
      onNavigate(book, chapter - 1);
    } else if (book > 1) {
      const prevBook = getBookById(book - 1);
      if (prevBook) onNavigate(prevBook.id, prevBook.chapters);
    }
  };

  const goNextChapter = () => {
    if (chapter < currentBook.chapters) {
      onNavigate(book, chapter + 1);
    } else if (book < 66) {
      onNavigate(book + 1, 1);
    }
  };

  const toggleSelectVerse = (vNum: number) => {
    setSelectedVerses((prev) =>
      prev.includes(vNum) ? prev.filter((x) => x !== vNum) : [...prev, vNum].sort((a, b) => a - b)
    );
    setShowNoteEditor(false);
  };

  const primarySelectedVerse = selectedVerses.length > 0 ? selectedVerses[0] : null;
  const primarySelectedKey = primarySelectedVerse ? `${book}:${chapter}:${primarySelectedVerse}` : null;
  const primarySelectedAnnotation = primarySelectedKey ? annotationsMap[primarySelectedKey] : undefined;

  const applyHighlight = async (color: HighlightColor | undefined) => {
    for (const vNum of selectedVerses) {
      const key = `${book}:${chapter}:${vNum}`;
      const existing = annotationsMap[key];
      const verseObj = verses.find((v) => v.verse === vNum);
      await onSaveAnnotation({
        key,
        book,
        chapter,
        verse: vNum,
        highlight: color,
        note: existing?.note,
        bookmark: existing?.bookmark,
        updatedAt: Date.now(),
        translationCode: settings.primaryTranslation,
        previewText: verseObj?.text || existing?.previewText,
      });
    }
  };

  const toggleBookmarkSelected = async () => {
    for (const vNum of selectedVerses) {
      const key = `${book}:${chapter}:${vNum}`;
      const existing = annotationsMap[key];
      const verseObj = verses.find((v) => v.verse === vNum);
      await onSaveAnnotation({
        key,
        book,
        chapter,
        verse: vNum,
        highlight: existing?.highlight,
        note: existing?.note,
        bookmark: !existing?.bookmark,
        updatedAt: Date.now(),
        translationCode: settings.primaryTranslation,
        previewText: verseObj?.text || existing?.previewText,
      });
    }
  };

  const openNoteForSelected = () => {
    if (!primarySelectedVerse) return;
    setNoteDraft(primarySelectedAnnotation?.note || '');
    setShowNoteEditor(true);
  };

  const saveNoteForSelected = async () => {
    if (!primarySelectedVerse) return;
    const key = `${book}:${chapter}:${primarySelectedVerse}`;
    const existing = annotationsMap[key];
    const verseObj = verses.find((v) => v.verse === primarySelectedVerse);
    await onSaveAnnotation({
      key,
      book,
      chapter,
      verse: primarySelectedVerse,
      highlight: existing?.highlight,
      note: noteDraft.trim() || undefined,
      bookmark: existing?.bookmark,
      updatedAt: Date.now(),
      translationCode: settings.primaryTranslation,
      previewText: verseObj?.text || existing?.previewText,
    });
    setShowNoteEditor(false);
  };

  const copySelected = async () => {
    if (selectedVerses.length === 0) return;
    const picked = verses.filter((v) => selectedVerses.includes(v.verse));
    const joined = picked.map((v) => `${v.verse} ${v.text}`).join(' ');
    const rangeStr =
      selectedVerses.length === 1
        ? `${selectedVerses[0]}`
        : `${selectedVerses[0]}–${selectedVerses[selectedVerses.length - 1]}`;
    const citation = `«${joined}» — ${currentBook.shortRu}. ${chapter}:${rangeStr} (${settings.primaryTranslation})`;
    try {
      await navigator.clipboard.writeText(citation);
      setCopiedFeedback(true);
      window.setTimeout(() => setCopiedFeedback(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const openCompareModal = async () => {
    if (!primarySelectedVerse) return;
    setCompareModalVerse(primarySelectedVerse);
    const candidates = TRANSLATION_CATALOG.filter(
      (t) => downloadedMap[t.code] || t.hasStarter || t.code === settings.primaryTranslation
    );
    const out: Array<{ code: string; name: string; text: string }> = [];
    for (const t of candidates) {
      try {
        const res = await getChapterVerses(t.code, book, chapter);
        const found = res.verses.find((v) => v.verse === primarySelectedVerse);
        if (found) out.push({ code: t.code, name: t.name, text: found.text });
      } catch {
        // skip offline unavailable translation
      }
    }
    setCompareResults(out);
  };

  // Theme tokens for Reading Surface
  const themeClasses =
    settings.theme === 'obsidian'
      ? {
          page: 'bg-[#0B0D10] text-[#EBE6DC]',
          surface: 'bg-[#13171D] border-white/[0.08] text-[#F4F1EA]',
          muted: 'text-zinc-400',
          verseNum: 'text-[#D4A553]/80',
          hoverVerse: 'hover:bg-white/[0.03]',
          selectedVerse: 'bg-[#D4A553]/12 ring-1 ring-[#D4A553]/40',
        }
      : settings.theme === 'sepia'
        ? {
            page: 'bg-[#F4ECD8] text-[#2C241B]',
            surface: 'bg-[#EAE0C8] border-[#2C241B]/10 text-[#2C241B]',
            muted: 'text-[#6E5D4B]',
            verseNum: 'text-[#9A6B27]',
            hoverVerse: 'hover:bg-[#2C241B]/[0.04]',
            selectedVerse: 'bg-[#9A6B27]/12 ring-1 ring-[#9A6B27]/40',
          }
        : {
            page: 'bg-[#FAFAF8] text-[#1A1C1E]',
            surface: 'bg-white border-zinc-200 text-[#111315]',
            muted: 'text-zinc-500',
            verseNum: 'text-[#9E6E1E]',
            hoverVerse: 'hover:bg-zinc-100',
            selectedVerse: 'bg-amber-100/70 ring-1 ring-amber-500/40',
          };

  const getHighlightBg = (color: HighlightColor) => {
    const meta = HIGHLIGHT_COLORS.find((c) => c.id === color);
    if (!meta) return '';
    if (settings.theme === 'obsidian') return meta.bgClassDark;
    if (settings.theme === 'sepia') return meta.bgClassSepia;
    return meta.bgClassLight;
  };

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return BIBLE_BOOKS.filter((b) => {
      if (drawerTestament !== 'ALL' && b.testament !== drawerTestament) return false;
      if (!q) return true;
      return b.nameRu.toLowerCase().includes(q) || b.shortRu.toLowerCase().includes(q);
    });
  }, [drawerTestament, bookSearch]);

  const activeDayObj = activePlanContext
    ? activePlanContext.plan.days.find((d) => d.day === activePlanContext.day)
    : undefined;
  const isDayDone =
    activePlanContext &&
    planProgress[activePlanContext.plan.id]?.completedDays.includes(activePlanContext.day);

  return (
    <div className={`min-h-[calc(100vh-56px)] transition-colors duration-200 ${themeClasses.page}`}>
      {/* Sticky Reader Toolbar (hidden or floating in Clean Mode) */}
      {!settings.cleanMode ? (
        <div
          className={`sticky top-14 z-20 border-b backdrop-blur-md ${
            settings.theme === 'obsidian'
              ? 'bg-[#0B0D10]/90 border-white/[0.08]'
              : settings.theme === 'sepia'
                ? 'bg-[#F4ECD8]/92 border-[#2C241B]/10'
                : 'bg-[#FAFAF8]/92 border-zinc-200'
          }`}
        >
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-13 flex items-center justify-between gap-2">
            {/* Book & Chapter Trigger */}
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={goPrevChapter}
                disabled={book === 1 && chapter === 1}
                className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30 cursor-pointer"
                aria-label="Предыдущая глава"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowBookDrawer(true)}
                className={`min-h-[40px] px-3.5 rounded-xl border text-sm font-semibold flex items-center gap-2 truncate cursor-pointer ${themeClasses.surface}`}
              >
                <BookOpen className="w-4 h-4 text-[#D4A553] shrink-0" />
                <span className="truncate">
                  {currentBook.nameRu} {chapter}
                </span>
              </button>

              <button
                type="button"
                onClick={goNextChapter}
                disabled={book === 66 && chapter === 22}
                className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30 cursor-pointer"
                aria-label="Следующая глава"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <select
                value={settings.primaryTranslation}
                onChange={(e) => onUpdateSettings({ primaryTranslation: e.target.value })}
                aria-label="Выбор перевода"
                className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-semibold focus:outline-none cursor-pointer ${themeClasses.surface}`}
              >
                {TRANSLATION_CATALOG.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.shortLabel} ({t.code})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    secondaryTranslation: settings.secondaryTranslation
                      ? null
                      : settings.primaryTranslation === 'SYNOD'
                        ? 'NRT'
                        : 'SYNOD',
                  })
                }
                title="Параллельный перевод"
                aria-label="Параллельный перевод"
                className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  settings.secondaryTranslation
                    ? 'bg-[#D4A553] text-[#0B0D10] border-[#D4A553]'
                    : `${themeClasses.surface} opacity-85 hover:opacity-100`
                }`}
              >
                <Columns2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowTypography((v) => !v)}
                title="Настройки текста и темы"
                aria-label="Настройки текста и темы"
                className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${themeClasses.surface}`}
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setCleanPeekControls(true);
                  onUpdateSettings({ cleanMode: true });
                }}
                title="Чистый режим чтения"
                aria-label="Чистый режим чтения"
                className={`hidden sm:flex min-h-[40px] px-3 items-center gap-1.5 rounded-xl border text-xs font-medium cursor-pointer ${themeClasses.surface}`}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Фокус</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Floating Clean Mode Controls */
        <div
          className={`fixed top-4 right-4 z-40 flex items-center gap-2 transition-opacity duration-200 ${
            cleanPeekControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={() => setShowTypography((v) => !v)}
            className={`min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full border shadow-lg backdrop-blur-md cursor-pointer ${themeClasses.surface}`}
            aria-label="Настройки шрифта"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ cleanMode: false })}
            className={`min-h-[42px] px-4 flex items-center gap-2 rounded-full border shadow-lg backdrop-blur-md text-xs font-semibold cursor-pointer ${themeClasses.surface}`}
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>Выйти из режима чтения</span>
          </button>
        </div>
      )}

      {/* Typography Popover */}
      {showTypography && (
        <div className="fixed inset-0 z-40 flex items-start justify-end p-4 pt-20 sm:pr-8 bg-black/30" onClick={() => setShowTypography(false)}>
          <div
            className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl space-y-5 ${themeClasses.surface}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Оформление чтения</h3>
              <button
                type="button"
                onClick={() => setShowTypography(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Theme Selector */}
            <div className="space-y-2">
              <p className={`text-xs ${themeClasses.muted}`}>Тема страницы</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'obsidian', label: 'Тёмная', swatch: 'bg-[#0B0D10] text-[#F4F1EA] border-white/20' },
                  { id: 'sepia', label: 'Сепия', swatch: 'bg-[#F4ECD8] text-[#2C241B] border-[#9A6B27]/30' },
                  { id: 'daylight', label: 'Светлая', swatch: 'bg-white text-zinc-900 border-zinc-300' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: t.id as ReaderSettings['theme'] })}
                    className={`min-h-[40px] rounded-xl border text-xs font-semibold transition-all cursor-pointer ${t.swatch} ${
                      settings.theme === t.id ? 'ring-2 ring-[#D4A553]' : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Font Family */}
            <div className="space-y-2">
              <p className={`text-xs ${themeClasses.muted}`}>Шрифт текста</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ fontFamily: 'serif' })}
                  className={`min-h-[40px] rounded-xl border font-serif text-sm cursor-pointer ${
                    settings.fontFamily === 'serif'
                      ? 'border-[#D4A553] bg-[#D4A553]/15 font-semibold'
                      : 'border-current/15 opacity-75'
                  }`}
                >
                  Книжный (Lora)
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ fontFamily: 'sans' })}
                  className={`min-h-[40px] rounded-xl border font-sans text-sm cursor-pointer ${
                    settings.fontFamily === 'sans'
                      ? 'border-[#D4A553] bg-[#D4A553]/15 font-semibold'
                      : 'border-current/15 opacity-75'
                  }`}
                >
                  Современный
                </button>
              </div>
            </div>

            {/* Font Size */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className={themeClasses.muted}>Размер шрифта</span>
                <span className="tabular-nums font-semibold">{settings.fontSize} px</span>
              </div>
              <input
                type="range"
                min={15}
                max={26}
                step={1}
                value={settings.fontSize}
                onChange={(e) => onUpdateSettings({ fontSize: Number(e.target.value) })}
                className="w-full accent-[#D4A553]"
              />
            </div>

            {/* Line Height */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className={themeClasses.muted}>Межстрочный интервал</span>
                <span className="tabular-nums font-semibold">{settings.lineHeight.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={1.55}
                max={2.1}
                step={0.05}
                value={settings.lineHeight}
                onChange={(e) => onUpdateSettings({ lineHeight: Number(e.target.value) })}
                className="w-full accent-[#D4A553]"
              />
            </div>

            {/* Toggles */}
            <div className="space-y-2 pt-2 border-t border-current/10">
              <label className="flex items-center justify-between min-h-[38px] text-sm cursor-pointer">
                <span>Номера стихов</span>
                <input
                  type="checkbox"
                  checked={settings.showVerseNumbers}
                  onChange={(e) => onUpdateSettings({ showVerseNumbers: e.target.checked })}
                  className="w-4 h-4 accent-[#D4A553]"
                />
              </label>
              <label className="flex items-center justify-between min-h-[38px] text-sm cursor-pointer">
                <span>Сплошной книжный поток</span>
                <input
                  type="checkbox"
                  checked={settings.paragraphMode}
                  onChange={(e) => onUpdateSettings({ paragraphMode: e.target.checked })}
                  className="w-4 h-4 accent-[#D4A553]"
                />
              </label>
            </div>

            {/* Parallel Translation Picker */}
            <div className="space-y-2 pt-2 border-t border-current/10">
              <p className={`text-xs ${themeClasses.muted}`}>Параллельный перевод</p>
              <select
                value={settings.secondaryTranslation ?? ''}
                onChange={(e) =>
                  onUpdateSettings({ secondaryTranslation: e.target.value || null })
                }
                className={`w-full min-h-[40px] px-3 rounded-xl border text-xs ${themeClasses.surface}`}
              >
                <option value="">Отключён</option>
                {TRANSLATION_CATALOG.filter((t) => t.code !== settings.primaryTranslation).map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.name} ({t.code})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Main Reading Canvas */}
      <main
        onClick={() => {
          if (settings.cleanMode && selectedVerses.length === 0) {
            setCleanPeekControls((v) => !v);
          }
        }}
        className={`mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-36 ${
          settings.secondaryTranslation ? 'max-w-5xl' : 'max-w-2xl'
        }`}
      >
        {/* Active Reading Plan Banner */}
        {activePlanContext && activeDayObj && !settings.cleanMode && (
          <div className={`mb-8 rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${themeClasses.surface}`}>
            <div className="space-y-1">
              <div className={`flex items-center gap-2 text-xs ${themeClasses.muted}`}>
                <span className="text-[#D4A553] font-medium">{activePlanContext.plan.title}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">День {activePlanContext.day}</span>
              </div>
              <p className="font-medium text-sm">{activeDayObj.title}</p>
              <p className={`text-xs leading-relaxed ${themeClasses.muted}`}>{activeDayObj.reflection}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onTogglePlanDayComplete(activePlanContext.plan.id, activePlanContext.day)
                }
                className={`inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  isDayDone
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-[#D4A553] text-[#0B0D10] hover:bg-[#E2B768]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isDayDone ? 'День отмечен' : 'Отметить выполненным'}</span>
              </button>
              <button
                type="button"
                onClick={onDismissPlanContext}
                className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-xl opacity-60 hover:opacity-100 cursor-pointer"
                aria-label="Скрыть панель плана"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Chapter Header */}
        <header className="mb-8 sm:mb-10 space-y-2">
          <div className={`flex items-center gap-2 text-xs ${themeClasses.muted}`}>
            <span>{currentBook.categoryRu}</span>
            <span aria-hidden="true">·</span>
            <span>{primaryMeta?.name || settings.primaryTranslation}</span>
            {secondaryMeta && (
              <>
                <span aria-hidden="true">·</span>
                <span>Параллельно: {secondaryMeta.shortLabel}</span>
              </>
            )}
            {dataSource === 'full-offline' && (
              <>
                <span aria-hidden="true">·</span>
                <span>Офлайн</span>
              </>
            )}
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-balance">
            {currentBook.nameRu}, глава {chapter}
          </h1>
        </header>

        {/* Loading / Error / Verses */}
        {loading ? (
          <div className="space-y-4 animate-pulse py-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-5 rounded bg-current/10 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className={`rounded-2xl border p-6 space-y-3 ${themeClasses.surface}`}>
            <p className="font-medium">Не удалось открыть главу</p>
            <p className={`text-sm ${themeClasses.muted}`}>{error}</p>
          </div>
        ) : settings.paragraphMode && !settings.secondaryTranslation ? (
          /* Continuous Literary Paragraph Mode */
          <div
            className={`${settings.fontFamily === 'serif' ? 'font-serif' : 'font-sans'} select-text`}
            style={{ fontSize: `${settings.fontSize}px`, lineHeight: settings.lineHeight }}
          >
            {verses.map((v) => {
              const key = `${book}:${chapter}:${v.verse}`;
              const ann = annotationsMap[key];
              const isSelected = selectedVerses.includes(v.verse);
              const isTarget = targetVerse === v.verse;

              return (
                <span
                  key={v.verse}
                  ref={(el) => {
                    verseRefs.current[v.verse] = el as unknown as HTMLDivElement | null;
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSelectVerse(v.verse);
                  }}
                  className={`inline cursor-pointer rounded px-0.5 py-0.5 transition-colors ${
                    ann?.highlight ? getHighlightBg(ann.highlight) : ''
                  } ${isSelected ? themeClasses.selectedVerse : themeClasses.hoverVerse} ${
                    isTarget ? 'underline decoration-[#D4A553] decoration-2 underline-offset-4' : ''
                  }`}
                >
                  {settings.showVerseNumbers && (
                    <sup className={`text-[0.68em] font-sans font-semibold tabular-nums mr-1 select-none ${themeClasses.verseNum}`}>
                      {v.verse}
                    </sup>
                  )}
                  <span>{v.text} </span>
                </span>
              );
            })}
          </div>
        ) : (
          /* Verse-by-Verse (or Parallel Columns) Mode */
          <div
            className={`space-y-2.5 ${settings.fontFamily === 'serif' ? 'font-serif' : 'font-sans'}`}
            style={{ fontSize: `${settings.fontSize}px`, lineHeight: settings.lineHeight }}
          >
            {verses.map((v) => {
              const key = `${book}:${chapter}:${v.verse}`;
              const ann = annotationsMap[key];
              const isSelected = selectedVerses.includes(v.verse);
              const isTarget = targetVerse === v.verse;
              const parallelText = parallelLookup[v.verse];

              return (
                <div
                  key={v.verse}
                  ref={(el) => {
                    verseRefs.current[v.verse] = el;
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSelectVerse(v.verse);
                  }}
                  className={`group rounded-xl px-2.5 py-1.5 -mx-2.5 cursor-pointer transition-colors ${
                    ann?.highlight ? getHighlightBg(ann.highlight) : ''
                  } ${isSelected ? themeClasses.selectedVerse : themeClasses.hoverVerse} ${
                    isTarget ? 'ring-1 ring-[#D4A553]/70' : ''
                  }`}
                >
                  <div
                    className={
                      settings.secondaryTranslation
                        ? 'grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-8'
                        : ''
                    }
                  >
                    <p>
                      {settings.showVerseNumbers && (
                        <sup
                          className={`text-[0.68em] font-sans font-semibold tabular-nums mr-1.5 select-none ${themeClasses.verseNum}`}
                        >
                          {v.verse}
                        </sup>
                      )}
                      <span>{v.text}</span>
                      {ann?.bookmark && (
                        <Bookmark className="inline w-3.5 h-3.5 ml-1.5 text-[#D4A553] align-baseline" />
                      )}
                    </p>

                    {settings.secondaryTranslation && (
                      <p className={`text-[0.94em] opacity-85 md:border-l md:border-current/10 md:pl-6`}>
                        {settings.showVerseNumbers && (
                          <sup
                            className={`text-[0.68em] font-sans font-semibold tabular-nums mr-1.5 select-none ${themeClasses.verseNum}`}
                          >
                            {v.verse}
                          </sup>
                        )}
                        <span>{parallelText || '—'}</span>
                      </p>
                    )}
                  </div>

                  {ann?.note && (
                    <div className={`mt-2 font-sans text-xs px-3 py-2 rounded-lg bg-black/15 dark:bg-black/30 ${themeClasses.muted}`}>
                      {ann.note}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Chapter Bottom Navigation */}
        {!loading && !error && (
          <div className="mt-12 pt-8 border-t border-current/10 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={goPrevChapter}
              disabled={book === 1 && chapter === 1}
              className={`min-h-[44px] px-4 rounded-xl border text-sm font-medium inline-flex items-center gap-2 disabled:opacity-30 cursor-pointer ${themeClasses.surface}`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Предыдущая</span>
            </button>

            <span className={`text-xs tabular-nums ${themeClasses.muted}`}>
              {currentBook.shortRu}. {chapter} / {currentBook.chapters}
            </span>

            <button
              type="button"
              onClick={goNextChapter}
              disabled={book === 66 && chapter === 22}
              className={`min-h-[44px] px-4 rounded-xl border text-sm font-medium inline-flex items-center gap-2 disabled:opacity-30 cursor-pointer ${themeClasses.surface}`}
            >
              <span>Следующая</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </main>

      {/* Verse Selection & Highlighting Bottom Sheet */}
      {selectedVerses.length > 0 && (
        <div className="fixed bottom-16 md:bottom-4 left-0 right-0 z-40 px-4 pointer-events-none">
          <div
            className="max-w-xl mx-auto rounded-2xl bg-[#151921] border border-white/15 text-[#F4F1EA] shadow-2xl p-4 space-y-3.5 pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#D4A553] tabular-nums">
                {formatVerseRef(book, chapter)}:{' '}
                {selectedVerses.length === 1
                  ? `стих ${selectedVerses[0]}`
                  : `стихи ${selectedVerses.join(', ')}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedVerses([]);
                  setShowNoteEditor(false);
                }}
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Снять выделение"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Highlight Color Picker */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5">
                {HIGHLIGHT_COLORS.map((c) => {
                  const active = primarySelectedAnnotation?.highlight === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => applyHighlight(active ? undefined : c.id)}
                      title={`${c.label} — ${c.meaning}`}
                      aria-label={`Выделить: ${c.label} (${c.meaning})`}
                      className={`w-9 h-9 rounded-full ${c.swatchClass} flex items-center justify-center transition-transform cursor-pointer ${
                        active ? 'ring-2 ring-white scale-110' : 'hover:scale-105'
                      }`}
                    >
                      {active && <Check className="w-4 h-4 text-[#0B0D10]" />}
                    </button>
                  );
                })}
                {primarySelectedAnnotation?.highlight && (
                  <button
                    type="button"
                    onClick={() => applyHighlight(undefined)}
                    className="min-h-[36px] px-2.5 rounded-lg text-xs text-zinc-400 hover:text-white border border-white/10 cursor-pointer"
                  >
                    Снять цвет
                  </button>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
              <button
                type="button"
                onClick={openNoteForSelected}
                className="min-h-[38px] px-3.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-xs font-medium cursor-pointer"
              >
                {primarySelectedAnnotation?.note ? 'Изменить заметку' : 'Заметка'}
              </button>

              <button
                type="button"
                onClick={toggleBookmarkSelected}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  primarySelectedAnnotation?.bookmark
                    ? 'bg-[#D4A553]/20 text-[#D4A553]'
                    : 'bg-white/[0.07] hover:bg-white/[0.12]'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{primarySelectedAnnotation?.bookmark ? 'В закладках' : 'Закладка'}</span>
              </button>

              <button
                type="button"
                onClick={copySelected}
                className="min-h-[38px] px-3.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedFeedback ? 'Скопировано' : 'Копировать'}</span>
              </button>

              <button
                type="button"
                onClick={openCompareModal}
                className="min-h-[38px] px-3.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-xs font-medium cursor-pointer"
              >
                Сравнить переводы
              </button>
            </div>

            {showNoteEditor && (
              <div className="space-y-2 pt-2 border-t border-white/10">
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  rows={3}
                  placeholder="Напишите размышление к этому стиху..."
                  className="w-full rounded-xl bg-[#0B0D10] border border-white/15 focus:border-[#D4A553] focus:outline-none p-3 text-sm text-[#F4F1EA]"
                  autoFocus
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNoteEditor(false)}
                    className="min-h-[36px] px-3 text-xs text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={saveNoteForSelected}
                    className="min-h-[36px] px-4 rounded-xl bg-[#D4A553] text-[#0B0D10] text-xs font-semibold hover:bg-[#E2B768] cursor-pointer"
                  >
                    Сохранить заметку
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Book & Chapter Drawer Modal */}
      {showBookDrawer && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowBookDrawer(false)}
        >
          <div
            className="w-full sm:max-w-3xl h-[85vh] sm:h-[78vh] rounded-t-3xl sm:rounded-2xl bg-[#13171D] border border-white/10 text-[#F4F1EA] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-5 border-b border-white/[0.08] flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0B0D10] border border-white/[0.06]">
                {[
                  { id: 'ALL', label: 'Все 66' },
                  { id: 'OT', label: 'Ветхий' },
                  { id: 'NT', label: 'Новый' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDrawerTestament(t.id as 'ALL' | 'OT' | 'NT')}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                      drawerTestament === t.id ? 'bg-[#D4A553] text-[#0B0D10]' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                placeholder="Найти книгу..."
                className="flex-1 max-w-xs min-h-[38px] px-3 rounded-xl bg-[#0B0D10] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D4A553]"
              />

              <button
                type="button"
                onClick={() => setShowBookDrawer(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Закрыть выбор книги"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 overflow-hidden">
              {/* Books List */}
              <div className="sm:col-span-6 overflow-y-auto border-b sm:border-b-0 sm:border-r border-white/[0.08] p-2 space-y-0.5 max-h-[42vh] sm:max-h-none">
                {filteredBooks.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setDrawerBookId(b.id)}
                    className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl flex items-center justify-between text-left text-sm transition-colors cursor-pointer ${
                      drawerBookId === b.id
                        ? 'bg-[#D4A553]/15 text-[#D4A553] font-semibold'
                        : 'text-zinc-200 hover:bg-white/[0.04]'
                    }`}
                  >
                    <span>{b.nameRu}</span>
                    <span className="text-xs text-zinc-500 tabular-nums">{b.chapters} гл.</span>
                  </button>
                ))}
              </div>

              {/* Chapter Grid */}
              <div className="sm:col-span-6 overflow-y-auto p-4 sm:p-5">
                {(() => {
                  const selectedBookObj = getBookById(drawerBookId) || currentBook;
                  return (
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-zinc-400">{selectedBookObj.categoryRu}</p>
                        <h3 className="font-serif text-xl font-medium text-white">
                          {selectedBookObj.nameRu}
                        </h3>
                      </div>
                      <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                        {Array.from({ length: selectedBookObj.chapters }, (_, i) => i + 1).map((ch) => {
                          const isCurrent = selectedBookObj.id === book && ch === chapter;
                          return (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => {
                                onNavigate(selectedBookObj.id, ch);
                                setShowBookDrawer(false);
                              }}
                              className={`min-h-[44px] rounded-xl text-sm font-medium tabular-nums transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'bg-[#D4A553] text-[#0B0D10] font-semibold'
                                  : 'bg-white/[0.05] hover:bg-white/[0.12] text-zinc-200'
                              }`}
                            >
                              {ch}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compare Translations Modal */}
      {compareModalVerse !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setCompareModalVerse(null)}
        >
          <div
            className="w-full sm:max-w-xl max-h-[80vh] rounded-t-3xl sm:rounded-2xl bg-[#13171D] border border-white/10 text-[#F4F1EA] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-white/[0.08] flex items-center justify-between">
              <div>
                <p className="text-xs text-[#D4A553] font-medium">Сравнение переводов</p>
                <h3 className="font-serif text-lg font-medium">
                  {formatVerseRef(book, chapter, compareModalVerse)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCompareModalVerse(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              {compareResults.map((row) => (
                <div key={row.code} className="space-y-1 pb-4 border-b border-white/[0.06] last:border-0">
                  <p className="text-xs font-semibold text-[#D4A553]">
                    {row.name} ({row.code})
                  </p>
                  <p className="font-serif text-base leading-relaxed text-[#EDE8DF]">{row.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
