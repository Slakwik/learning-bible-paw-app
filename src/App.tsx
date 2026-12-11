import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  GraduationCap,
  Highlighter,
  Maximize2,
  Search,
  WifiOff,
} from 'lucide-react';
import { BrandMark } from './components/BrandMark';
import { LessonsView } from './components/LessonsView';
import { NotesView } from './components/NotesView';
import { ReaderView } from './components/ReaderView';
import { SearchView } from './components/SearchView';
import { TranslationsView } from './components/TranslationsView';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  downloadTranslation,
  getAllAnnotations,
  getAllPlanProgress,
  getDownloadedTranslations,
  loadLastLocation,
  loadReaderSettings,
  persistLastLocation,
  persistReaderSettings,
  removeDownloadedTranslation,
  saveAnnotation,
  savePlanProgress,
} from './services/bibleDb';
import {
  AppTab,
  DownloadedTranslationInfo,
  PlanProgress,
  ReaderSettings,
  ReadingPlan,
  VerseAnnotation,
} from './types/bible';

export default function App() {
  const isOnline = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [location, setLocation] = useState<{ book: number; chapter: number }>(() =>
    loadLastLocation()
  );
  const [targetVerse, setTargetVerse] = useState<number | undefined>(undefined);
  const [settings, setSettings] = useState<ReaderSettings>(() => loadReaderSettings());

  const [annotations, setAnnotations] = useState<VerseAnnotation[]>([]);
  const [planProgress, setPlanProgress] = useState<Record<string, PlanProgress>>({});
  const [downloadedList, setDownloadedList] = useState<DownloadedTranslationInfo[]>([]);
  const [downloadingProgress, setDownloadingProgress] = useState<Record<string, number>>({});
  const [downloadErrors, setDownloadErrors] = useState<Record<string, string>>({});

  const [activePlanContext, setActivePlanContext] = useState<{
    plan: ReadingPlan;
    day: number;
  } | null>(null);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const isDark = settings.theme === 'obsidian';
    document.documentElement.classList.toggle('dark', isDark);
  }, [settings.theme]);

  // Initial load from IndexedDB
  useEffect(() => {
    Promise.all([
      getAllAnnotations(),
      getAllPlanProgress(),
      getDownloadedTranslations(),
    ]).then(([anns, plans, downloaded]) => {
      setAnnotations(anns);
      setPlanProgress(plans);
      setDownloadedList(downloaded);
    });
  }, []);

  const downloadedMap = useMemo(() => {
    const map: Record<string, DownloadedTranslationInfo> = {};
    for (const d of downloadedList) map[d.code] = d;
    return map;
  }, [downloadedList]);

  const annotationsMap = useMemo(() => {
    const map: Record<string, VerseAnnotation> = {};
    for (const a of annotations) map[a.key] = a;
    return map;
  }, [annotations]);

  const updateSettings = useCallback((patch: Partial<ReaderSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      persistReaderSettings(next);
      return next;
    });
  }, []);

  const navigateReader = useCallback((book: number, chapter: number, verse?: number) => {
    setLocation({ book, chapter });
    setTargetVerse(verse);
    persistLastLocation(book, chapter);
    setActiveTab('reader');
  }, []);

  const handleOpenChapterFromPlan = useCallback((plan: ReadingPlan, dayNumber: number) => {
    const dayObj = plan.days.find((d) => d.day === dayNumber);
    if (!dayObj || dayObj.readings.length === 0) return;
    setActivePlanContext({ plan, day: dayNumber });
    const first = dayObj.readings[0];
    navigateReader(first.book, first.chapter);
  }, [navigateReader]);

  const handleSaveAnnotation = useCallback(async (updated: VerseAnnotation) => {
    await saveAnnotation(updated);
    const all = await getAllAnnotations();
    setAnnotations(all);
  }, []);

  const handleTogglePlanDayComplete = useCallback(async (planId: string, day: number) => {
    setPlanProgress((prev) => {
      const existing = prev[planId] || {
        planId,
        startedAt: Date.now(),
        completedDays: [],
      };
      const exists = existing.completedDays.includes(day);
      const nextDays = exists
        ? existing.completedDays.filter((d) => d !== day)
        : [...existing.completedDays, day].sort((a, b) => a - b);
      const updated: PlanProgress = {
        ...existing,
        completedDays: nextDays,
        lastReadAt: Date.now(),
      };
      savePlanProgress(updated);
      return { ...prev, [planId]: updated };
    });
  }, []);

  const handleDownloadTranslation = useCallback(async (code: string) => {
    setDownloadErrors((prev) => {
      const copy = { ...prev };
      delete copy[code];
      return copy;
    });
    setDownloadingProgress((prev) => ({ ...prev, [code]: 1 }));

    try {
      await downloadTranslation(code, (pct) => {
        setDownloadingProgress((prev) => ({ ...prev, [code]: pct }));
      });
      const updated = await getDownloadedTranslations();
      setDownloadedList(updated);
      setDownloadingProgress((prev) => {
        const copy = { ...prev };
        delete copy[code];
        return copy;
      });
    } catch (err) {
      setDownloadingProgress((prev) => {
        const copy = { ...prev };
        delete copy[code];
        return copy;
      });
      setDownloadErrors((prev) => ({
        ...prev,
        [code]: err instanceof Error ? err.message : 'Не удалось загрузить перевод.',
      }));
    }
  }, []);

  const handleRemoveTranslation = useCallback(async (code: string) => {
    await removeDownloadedTranslation(code);
    const updated = await getDownloadedTranslations();
    setDownloadedList(updated);
  }, []);

  // Global keyboard shortcuts (Escape exits Clean Mode, '/' opens Search)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape' && settings.cleanMode) {
        updateSettings({ cleanMode: false });
      } else if (e.key === '/' && !settings.cleanMode) {
        e.preventDefault();
        setActiveTab('search');
      } else if (e.key.toLowerCase() === 'f' && activeTab === 'reader') {
        updateSettings({ cleanMode: !settings.cleanMode });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settings.cleanMode, activeTab, updateSettings]);

  const navItems: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'today', label: 'Уроки', icon: GraduationCap },
    { id: 'reader', label: 'Писание', icon: BookOpen },
    { id: 'search', label: 'Поиск', icon: Search },
    { id: 'notes', label: 'Заметки', icon: Highlighter },
    { id: 'translations', label: 'Офлайн', icon: Download },
  ];

  const hideShell = activeTab === 'reader' && settings.cleanMode;

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F4F1EA]">
      {/* Desktop & Mobile Top Navigation Bar (Strict 3-Zone Top Bar Contract) */}
      {!hideShell && (
        <header className="sticky top-0 z-30 h-14 bg-[#0B0D10]/90 backdrop-blur-md border-b border-white/[0.08]">
          <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
            {/* Zone 1: Single-element Brand */}
            <button
              type="button"
              onClick={() => setActiveTab('today')}
              className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-[#F4F1EA] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BrandMark size="sm" />
              <span className="font-serif text-xl tracking-normal">Слово</span>
            </button>

            {/* Zone 2: 5 Single-Line Navigation Links (Desktop) */}
            <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active ? 'text-[#F4F1EA]' : 'text-zinc-400 hover:text-[#F4F1EA]'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#D4A553]" />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Single Primary Action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('reader');
                  updateSettings({ cleanMode: true });
                }}
                className="inline-flex items-center gap-2 min-h-[38px] px-4 rounded-xl bg-[#D4A553] text-[#0B0D10] text-xs font-semibold hover:bg-[#E2B768] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Режим чтения</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Active View */}
      {activeTab === 'today' && (
        <LessonsView
          lastLocation={location}
          primaryTranslation={settings.primaryTranslation}
          planProgress={planProgress}
          onOpenChapter={(b, c, v) => navigateReader(b, c, v)}
          onSelectPlanDay={handleOpenChapterFromPlan}
        />
      )}

      {activeTab === 'reader' && (
        <ReaderView
          book={location.book}
          chapter={location.chapter}
          targetVerse={targetVerse}
          settings={settings}
          annotationsMap={annotationsMap}
          downloadedMap={downloadedMap}
          activePlanContext={activePlanContext}
          planProgress={planProgress}
          onNavigate={(b, c) => navigateReader(b, c)}
          onUpdateSettings={updateSettings}
          onSaveAnnotation={handleSaveAnnotation}
          onTogglePlanDayComplete={handleTogglePlanDayComplete}
          onDismissPlanContext={() => setActivePlanContext(null)}
        />
      )}

      {activeTab === 'search' && (
        <SearchView
          primaryTranslation={settings.primaryTranslation}
          isPrimaryFullDownloaded={Boolean(downloadedMap[settings.primaryTranslation])}
          onJumpToVerse={(b, c, v) => navigateReader(b, c, v)}
          onDownloadPrimary={() => {
            setActiveTab('translations');
            handleDownloadTranslation(settings.primaryTranslation);
          }}
        />
      )}

      {activeTab === 'notes' && (
        <NotesView
          annotations={annotations}
          onJumpToVerse={(b, c, v) => navigateReader(b, c, v)}
          onUpdateAnnotation={handleSaveAnnotation}
        />
      )}

      {activeTab === 'translations' && (
        <TranslationsView
          downloadedMap={downloadedMap}
          downloadingProgress={downloadingProgress}
          downloadErrors={downloadErrors}
          primaryTranslation={settings.primaryTranslation}
          secondaryTranslation={settings.secondaryTranslation}
          onDownload={handleDownloadTranslation}
          onRemove={handleRemoveTranslation}
          onSetPrimary={(code) => updateSettings({ primaryTranslation: code })}
          onSetSecondary={(code) => updateSettings({ secondaryTranslation: code })}
        />
      )}

      {/* Mobile Bottom Thumb-Zone Navigation Bar (Hidden in Clean Reading Mode) */}
      {!hideShell && (
        <nav
          aria-label="Основная навигация"
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0B0D10]/94 backdrop-blur-md border-t border-white/[0.08] pb-safe"
        >
          <div className="grid grid-cols-5 h-15 items-center">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                    active ? 'text-[#D4A553]' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Offline Connectivity Indicator (only visible when actually offline) */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#1A1F28] border border-[#D4A553]/40 px-3.5 py-2 text-xs font-medium text-[#F4F1EA] shadow-xl">
          <WifiOff className="w-3.5 h-3.5 text-[#D4A553]" />
          <span>Офлайн-режим · Используются сохранённые данные</span>
        </div>
      )}
    </div>
  );
}
