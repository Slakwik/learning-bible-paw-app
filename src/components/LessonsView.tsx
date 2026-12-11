import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Download,
  Flame,
  GraduationCap,
  LogIn,
  LogOut,
  Megaphone,
  Search,
  Users,
} from 'lucide-react';
import { extractBibleReferences, formatVerseRef, getBookById, parseVerseReference } from '../data/books';
import {
  COURSES_CATALOG,
  CourseMeta,
  getCourseMeta,
  getLessonMetaBySlug,
  getLessonsByCourse,
  LessonIndexItem,
} from '../data/courses';
import { READING_PLANS } from '../data/readingPlans';
import { STARTER_SYNOD } from '../data/starterVerses';
import {
  fetchAllUserLessonAnswers,
  fetchClassAnswersForUser,
  fetchLessonAnswersFromSite,
  fetchMyClasses,
  fetchSiteAnnouncements,
  fetchUserProfile,
  LessonAnswerRecord,
  loginToSite,
  logoutFromSite,
  onSiteAuthChanged,
  resetSitePassword,
  saveLessonAnswersToSite,
  SiteAnnouncement,
  SiteClassInfo,
  SiteUserProfile,
} from '../services/bibleLearningFirebase';
import {
  downloadCourseOffline,
  getAllLocalLessonAnswersMap,
  getCachedLessonSlugs,
  getLessonContent,
  getLocalLessonAnswers,
  LessonBlock,
  ParsedLessonContent,
  saveLocalLessonAnswers,
} from '../services/lessonService';
import { ParsedReference, PlanProgress, ReadingPlan } from '../types/bible';
import { assetUrl } from '../utils/assetUrl';
import { PWAInstallButton } from './PWAInstallBanner';
import { VerseQuickViewModal } from './VerseQuickViewModal';

interface LessonsViewProps {
  lastLocation: { book: number; chapter: number };
  primaryTranslation: string;
  planProgress: Record<string, PlanProgress>;
  onOpenChapter: (book: number, chapter: number, highlightVerse?: number) => void;
  onSelectPlanDay: (plan: ReadingPlan, dayNumber: number) => void;
}

const DAILY_VERSE_POOL = [
  { b: 43, c: 1, v: 5 },
  { b: 19, c: 23, v: 1 },
  { b: 45, c: 8, v: 38 },
  { b: 20, c: 3, v: 5 },
  { b: 40, c: 5, v: 14 },
  { b: 50, c: 4, v: 7 },
  { b: 43, c: 14, v: 27 },
];

type RefClickHandler = (label: string, parsed: ParsedReference) => void;

function renderTextWithRefs(text: string, onRefClick?: RefClickHandler): React.ReactNode {
  if (!onRefClick) return text;
  const segments = extractBibleReferences(text);
  if (segments.length === 1 && segments[0].type === 'text') return text;

  return segments.map((seg, idx) => {
    if (seg.type === 'text') {
      return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
    }
    return (
      <button
        key={idx}
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onRefClick(seg.value, seg.parsed);
        }}
        title={`Прочитать ${seg.value}`}
        className="inline text-[#E4B866] hover:text-[#F4D18C] underline decoration-[#D4A553]/45 hover:decoration-[#D4A553] underline-offset-[3px] font-medium transition-colors cursor-pointer text-left"
      >
        {seg.value}
      </button>
    );
  });
}

function renderInlineMarkdown(text: string, onRefClick?: RefClickHandler): React.ReactNode {
  // Safely render **bold**, *italic*, and clickable Bible references without raw HTML injection
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#F4F1EA]">
          {renderTextWithRefs(part.slice(2, -2), onRefClick)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-[#EDE8DF]">
          {renderTextWithRefs(part.slice(1, -1), onRefClick)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{renderTextWithRefs(part, onRefClick)}</React.Fragment>;
  });
}

export const LessonsView: React.FC<LessonsViewProps> = ({
  lastLocation,
  primaryTranslation,
  planProgress,
  onOpenChapter,
  onSelectPlanDay,
}) => {
  // Sub-sections: courses | plans | answers | classes
  const [subTab, setSubTab] = useState<'courses' | 'plans' | 'answers' | 'classes'>('courses');
  const [categoryFilter, setCategoryFilter] = useState<'Все' | 'Новый Завет' | 'Ветхий Завет' | 'Тематические'>('Все');
  const [courseSearch, setCourseSearch] = useState('');

  // Selected Course / Lesson state
  const [activeCourse, setActiveCourse] = useState<CourseMeta | null>(null);
  const [activeLessonMeta, setActiveLessonMeta] = useState<LessonIndexItem | null>(null);
  const [activeClassId, setActiveClassId] = useState<string | null>(null);
  const [lessonContent, setLessonContent] = useState<ParsedLessonContent | null>(null);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [lessonError, setLessonError] = useState<string | null>(null);
  const [quickRef, setQuickRef] = useState<{ label: string; parsed: ParsedReference } | null>(null);

  // Answers state
  const [currentAnswers, setCurrentAnswers] = useState<Record<string, string>>({});
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved-local' | 'saved-cloud'>('idle');
  const [allAnswersMap, setAllAnswersMap] = useState<Record<string, Record<string, string>>>({});
  const [cachedSlugs, setCachedSlugs] = useState<Set<string>>(new Set());
  const [courseDownloading, setCourseDownloading] = useState<Record<string, { done: number; total: number }>>({});

  // Firebase Auth & Classes (Slakwik/bible-learning)
  const [uid, setUid] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<SiteUserProfile | null>(null);
  const [myClasses, setMyClasses] = useState<SiteClassInfo[]>([]);
  const [announcements, setAnnouncements] = useState<SiteAnnouncement[]>([]);
  const [classAnswersMap, setClassAnswersMap] = useState<Record<string, Record<string, LessonAnswerRecord>>>({});

  // Auth form state
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Hero / Plan images error handling
  const [heroError, setHeroError] = useState(false);
  const [planImgErrors, setPlanImgErrors] = useState<Record<string, boolean>>({});
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);

  const saveTimeoutRef = useRef<number | null>(null);

  // Verse of the day
  const now = new Date();
  const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
  const pick = DAILY_VERSE_POOL[dayOfYear % DAILY_VERSE_POOL.length];
  const dailyVerse = STARTER_SYNOD.find((x) => x.b === pick.b && x.c === pick.c && x.v === pick.v) || STARTER_SYNOD[0];
  const lastBook = getBookById(lastLocation.book);

  // Load offline cache state + Firebase auth state
  const refreshLocalMeta = useCallback(async () => {
    const [cached, localAns] = await Promise.all([
      getCachedLessonSlugs(),
      getAllLocalLessonAnswersMap(),
    ]);
    setCachedSlugs(cached);
    setAllAnswersMap((prev) => ({ ...localAns, ...prev }));
  }, []);

  useEffect(() => {
    refreshLocalMeta();
  }, [refreshLocalMeta]);

  useEffect(() => {
    const unsub = onSiteAuthChanged(async (user) => {
      if (!user) {
        setUid(null);
        setUserProfile(null);
        setMyClasses([]);
        setAnnouncements([]);
        const localAns = await getAllLocalLessonAnswersMap();
        setAllAnswersMap(localAns);
        return;
      }

      setUid(user.uid);
      try {
        const [profile, remoteAnswers, generalAnns] = await Promise.all([
          fetchUserProfile(user.uid),
          fetchAllUserLessonAnswers(user.uid),
          fetchSiteAnnouncements(),
        ]);
        setUserProfile(profile || { uid: user.uid, email: user.email || undefined, role: 'user' });
        setAnnouncements(generalAnns);

        const localAns = await getAllLocalLessonAnswersMap();
        const merged: Record<string, Record<string, string>> = { ...localAns };
        for (const [slug, rec] of Object.entries(remoteAnswers)) {
          const cleanRec: Record<string, string> = {};
          for (const [k, v] of Object.entries(rec)) {
            if (!k.startsWith('_') && typeof v === 'string') cleanRec[k] = v;
          }
          merged[slug] = cleanRec;
        }
        setAllAnswersMap(merged);

        const classes = await fetchMyClasses(user.uid, profile?.role);
        setMyClasses(classes.filter((c) => !c.archived));

        const classAnsAcc: Record<string, Record<string, LessonAnswerRecord>> = {};
        await Promise.all(
          classes.map(async (c) => {
            try {
              classAnsAcc[c.id] = await fetchClassAnswersForUser(c.id, user.uid);
            } catch {
              classAnsAcc[c.id] = {};
            }
          })
        );
        setClassAnswersMap(classAnsAcc);
      } catch {
        // Offline or Firestore temporarily unreachable — local answers still remain available
      }
    });
    return () => unsub();
  }, []);

  const openLesson = async (meta: LessonIndexItem, classId: string | null = null) => {
    setActiveLessonMeta(meta);
    setActiveClassId(classId);
    setLessonLoading(true);
    setLessonError(null);
    setSaveState('idle');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const parsed = await getLessonContent(meta);
      setLessonContent(parsed);
      setCachedSlugs((prev) => new Set(prev).add(meta.slug));

      // Load saved answers (prefer remote if logged in, fallback to local)
      let loaded = await getLocalLessonAnswers(meta.slug, classId || undefined);
      if (uid) {
        try {
          const remote = await fetchLessonAnswersFromSite(uid, meta.slug, classId || undefined);
          if (remote) {
            const cleanRemote: Record<string, string> = {};
            for (const [k, v] of Object.entries(remote)) {
              if (!k.startsWith('_') && typeof v === 'string') cleanRemote[k] = v;
            }
            if (Object.keys(cleanRemote).length > 0) {
              loaded = { ...loaded, ...cleanRemote };
              await saveLocalLessonAnswers(meta.slug, loaded, classId || undefined);
            }
          }
        } catch {
          // ignore if offline
        }
      }
      setCurrentAnswers(loaded);
    } catch (err) {
      setLessonError(
        err instanceof Error ? err.message : 'Не удалось загрузить урок. Проверьте интернет.'
      );
    } finally {
      setLessonLoading(false);
    }
  };

  const persistAnswers = useCallback(
    async (slug: string, answers: Record<string, string>, classId: string | null) => {
      setSaveState('saving');
      await saveLocalLessonAnswers(slug, answers, classId || undefined);

      if (!classId) {
        setAllAnswersMap((prev) => ({ ...prev, [slug]: answers }));
      }

      if (uid) {
        try {
          await saveLessonAnswersToSite(uid, slug, answers, classId || undefined);
          setSaveState('saved-cloud');
          return;
        } catch {
          // Offline fallback
        }
      }
      setSaveState('saved-local');
    },
    [uid]
  );

  const handleAnswerChange = (qId: string, value: string) => {
    if (!activeLessonMeta) return;
    const updated = { ...currentAnswers, [qId]: value };
    setCurrentAnswers(updated);

    if (saveTimeoutRef.current) window.clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = window.setTimeout(() => {
      persistAnswers(activeLessonMeta.slug, updated, activeClassId);
    }, 550);
  };

  const handleDownloadCourse = async (courseId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const list = getLessonsByCourse(courseId);
    setCourseDownloading((prev) => ({ ...prev, [courseId]: { done: 0, total: list.length } }));
    try {
      await downloadCourseOffline(courseId, (done, total) => {
        setCourseDownloading((prev) => ({ ...prev, [courseId]: { done, total } }));
      });
      await refreshLocalMeta();
    } finally {
      setCourseDownloading((prev) => {
        const copy = { ...prev };
        delete copy[courseId];
        return copy;
      });
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await loginToSite(email, password);
      setShowAuthModal(false);
      setPassword('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found')) {
        setAuthError('Неверный email или пароль. Проверьте данные от сайта bible-learning.');
      } else {
        setAuthError('Не удалось выполнить вход. Проверьте подключение к сети.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!email.trim()) {
      setAuthError('Сначала введите ваш email.');
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    try {
      await resetSitePassword(email);
      setAuthNotice('Письмо для сброса пароля отправлено на указанный email.');
    } catch {
      setAuthError('Не удалось отправить письмо для сброса пароля.');
    } finally {
      setAuthBusy(false);
    }
  };

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return COURSES_CATALOG.filter((c) => {
      if (categoryFilter !== 'Все' && c.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.booksRange.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, courseSearch]);

  const completedLessonsCount = useMemo(() => {
    return Object.values(allAnswersMap).filter((ans) =>
      Object.values(ans).some((v) => typeof v === 'string' && v.trim().length > 0)
    ).length;
  }, [allAnswersMap]);

  // 1) Interactive Lesson View
  if (activeLessonMeta) {
    const courseLessons = getLessonsByCourse(activeLessonMeta.course);
    const currentIdx = courseLessons.findIndex((l) => l.slug === activeLessonMeta.slug);
    const prevLesson = currentIdx > 0 ? courseLessons[currentIdx - 1] : null;
    const nextLesson =
      currentIdx >= 0 && currentIdx < courseLessons.length - 1 ? courseLessons[currentIdx + 1] : null;
    const courseMeta = getCourseMeta(activeLessonMeta.course);

    // Parse Bible reference from lesson header if possible
    const firstRefToken = activeLessonMeta.reference.split(/[,;]/)[0]?.trim() || '';
    const parsedRef = parseVerseReference(firstRefToken);
    const handleOpenQuickRef: RefClickHandler = (label, parsed) => {
      setQuickRef({ label, parsed });
    };

    const activeClassObj = activeClassId ? myClasses.find((c) => c.id === activeClassId) : null;

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 pb-24 md:pb-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveLessonMeta(null);
              setLessonContent(null);
              setQuickRef(null);
            }}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl bg-[#13171D] border border-white/[0.08] text-xs font-medium text-zinc-200 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{activeClassObj ? `Класс: ${activeClassObj.name}` : courseMeta?.title || 'К курсу'}</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            {saveState === 'saving' && <span>Сохранение...</span>}
            {saveState === 'saved-local' && <span>Сохранено на устройстве</span>}
            {saveState === 'saved-cloud' && (
              <span className="text-emerald-400 inline-flex items-center gap-1">
                <Cloud className="w-3.5 h-3.5" />
                <span>Сохранено на сайте</span>
              </span>
            )}
          </div>
        </div>

        {/* Lesson Header */}
        <header className="rounded-2xl bg-[#13171D] border border-white/[0.08] p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span>{courseMeta?.title}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Урок {activeLessonMeta.order}</span>
            {activeLessonMeta.reference && (
              <>
                <span aria-hidden="true">·</span>
                {parsedRef ? (
                  <button
                    type="button"
                    onClick={() => handleOpenQuickRef(activeLessonMeta.reference, parsedRef)}
                    className="text-[#D4A553] hover:text-[#F0CA82] underline decoration-[#D4A553]/45 underline-offset-[3px] font-medium cursor-pointer"
                  >
                    {activeLessonMeta.reference}
                  </button>
                ) : (
                  <span className="text-[#D4A553] font-medium">{activeLessonMeta.reference}</span>
                )}
              </>
            )}
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#F4F1EA] text-balance">
            {activeLessonMeta.title}
          </h1>

          {activeClassObj && (
            <p className="text-xs text-[#D4A553]">
              Режим класса «{activeClassObj.name}» — ваши ответы видит ведущий класса.
            </p>
          )}

          {parsedRef && (
            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleOpenQuickRef(activeLessonMeta.reference, parsedRef)}
                className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl bg-[#D4A553] text-[#0B0D10] text-xs font-semibold hover:bg-[#E2B768] transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Читать {activeLessonMeta.reference}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenChapter(parsedRef.book, parsedRef.chapter, parsedRef.verseStart)}
                className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-medium text-[#F4F1EA] transition-colors cursor-pointer"
              >
                <span>Открыть в Писании</span>
              </button>
            </div>
          )}
        </header>

        {/* Lesson Body */}
        {lessonLoading ? (
          <div className="rounded-2xl bg-[#13171D] border border-white/[0.08] p-6 space-y-4 animate-pulse">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-4 rounded bg-white/10 w-full" />
            ))}
          </div>
        ) : lessonError ? (
          <div className="rounded-2xl bg-[#13171D] border border-white/[0.08] p-6 space-y-3">
            <p className="font-medium text-white">Не удалось открыть урок</p>
            <p className="text-sm text-zinc-400">{lessonError}</p>
          </div>
        ) : lessonContent ? (
          <article className="space-y-5">
            {lessonContent.blocks.map((block: LessonBlock, i: number) => {
              if (block.type === 'h2') {
                return (
                  <h2 key={i} className="font-serif text-2xl font-medium text-[#F4F1EA] pt-4">
                    {renderInlineMarkdown(block.text, handleOpenQuickRef)}
                  </h2>
                );
              }
              if (block.type === 'h3') {
                return (
                  <h3 key={i} className="font-serif text-xl font-medium text-[#E8DFD0] pt-2">
                    {renderInlineMarkdown(block.text, handleOpenQuickRef)}
                  </h3>
                );
              }
              if (block.type === 'blockquote') {
                return (
                  <blockquote
                    key={i}
                    className="rounded-2xl bg-[#13171D] border border-[#D4A553]/25 p-5 font-serif italic text-base sm:text-lg leading-relaxed text-[#EDE8DF]"
                  >
                    {renderInlineMarkdown(block.text, handleOpenQuickRef)}
                  </blockquote>
                );
              }
              if (block.type === 'list') {
                return (
                  <ul key={i} className="space-y-2 pl-5 list-disc text-base leading-relaxed text-[#D8D3C8]">
                    {block.items.map((item, idx) => (
                      <li key={idx}>{renderInlineMarkdown(item, handleOpenQuickRef)}</li>
                    ))}
                  </ul>
                );
              }
              if (block.type === 'question') {
                const val = currentAnswers[block.id] || '';
                return (
                  <div
                    key={block.id}
                    className="rounded-2xl bg-[#13171D] border border-white/[0.08] p-5 space-y-3"
                  >
                    <label
                      htmlFor={`lesson-q-${block.id}`}
                      className="block text-sm sm:text-base font-medium text-[#F4F1EA] leading-snug"
                    >
                      {renderInlineMarkdown(block.label, handleOpenQuickRef)}
                    </label>
                    <textarea
                      id={`lesson-q-${block.id}`}
                      value={val}
                      onChange={(e) => handleAnswerChange(block.id, e.target.value)}
                      rows={3}
                      placeholder={block.placeholder}
                      className="w-full rounded-xl bg-[#0B0D10] border border-white/10 focus:border-[#D4A553] focus:outline-none p-3.5 text-sm leading-relaxed text-[#F4F1EA] placeholder:text-zinc-500"
                    />
                  </div>
                );
              }
              return (
                <p key={i} className="font-serif text-[17px] leading-[1.78] text-[#DED9CE]">
                  {renderInlineMarkdown(block.text, handleOpenQuickRef)}
                </p>
              );
            })}

            {/* Explicit Save & Lesson Navigation */}
            <div className="pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08]">
              <button
                type="button"
                disabled={!prevLesson}
                onClick={() => prevLesson && openLesson(prevLesson, activeClassId)}
                className="min-h-[44px] px-4 rounded-xl bg-[#13171D] border border-white/[0.08] text-sm font-medium text-zinc-200 disabled:opacity-30 cursor-pointer"
              >
                ← Предыдущий урок
              </button>

              <button
                type="button"
                onClick={() =>
                  persistAnswers(activeLessonMeta.slug, currentAnswers, activeClassId)
                }
                className="min-h-[44px] px-5 rounded-xl bg-[#D4A553] text-[#0B0D10] text-sm font-semibold hover:bg-[#E2B768] transition-colors cursor-pointer"
              >
                {uid ? 'Сохранить ответы на сайте' : 'Сохранить ответы офлайн'}
              </button>

              <button
                type="button"
                disabled={!nextLesson}
                onClick={() => nextLesson && openLesson(nextLesson, activeClassId)}
                className="min-h-[44px] px-4 rounded-xl bg-[#13171D] border border-white/[0.08] text-sm font-medium text-zinc-200 disabled:opacity-30 cursor-pointer"
              >
                Следующий урок →
              </button>
            </div>
          </article>
        ) : null}

        {quickRef && (
          <VerseQuickViewModal
            referenceLabel={quickRef.label}
            parsed={quickRef.parsed}
            defaultTranslation={primaryTranslation}
            onClose={() => setQuickRef(null)}
            onOpenInReader={onOpenChapter}
          />
        )}
      </div>
    );
  }

  // 2) Course Lessons List View
  if (activeCourse) {
    const lessons = getLessonsByCourse(activeCourse.id);
    const dlState = courseDownloading[activeCourse.id];
    const cachedInCourse = lessons.filter((l) => cachedSlugs.has(l.slug)).length;

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 pb-24 md:pb-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveCourse(null)}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl bg-[#13171D] border border-white/[0.08] text-xs font-medium text-zinc-200 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Все курсы (21)</span>
          </button>

          <button
            type="button"
            disabled={Boolean(dlState)}
            onClick={(e) => handleDownloadCourse(activeCourse.id, e)}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl bg-[#13171D] hover:bg-[#191F28] border border-white/[0.1] text-xs font-medium text-[#F4F1EA] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#D4A553]" />
            <span className="tabular-nums">
              {dlState
                ? `Загрузка ${dlState.done} из ${dlState.total}...`
                : cachedInCourse === lessons.length
                  ? 'Курс сохранён офлайн'
                  : `Скачать курс офлайн (${cachedInCourse}/${lessons.length})`}
            </span>
          </button>
        </div>

        <div className="rounded-2xl bg-[#13171D] border border-white/[0.08] p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span>{activeCourse.category}</span>
            <span aria-hidden="true">·</span>
            <span>{activeCourse.booksRange}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{lessons.length} уроков</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#F4F1EA]">
            {activeCourse.title}
          </h1>
          <p className="text-sm text-zinc-400">{activeCourse.description}</p>
        </div>

        <div className="divide-y divide-white/[0.06] rounded-2xl bg-[#13171D] border border-white/[0.08] overflow-hidden">
          {lessons.map((lesson) => {
            const ansObj = allAnswersMap[lesson.slug];
            const answeredCount = ansObj
              ? Object.values(ansObj).filter((v) => typeof v === 'string' && v.trim().length > 0).length
              : 0;
            const isCached = cachedSlugs.has(lesson.slug);

            return (
              <button
                key={lesson.slug}
                type="button"
                onClick={() => openLesson(lesson, null)}
                className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    <span className="tabular-nums text-[#D4A553] font-semibold">Урок {lesson.order}</span>
                    {lesson.reference && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{lesson.reference}</span>
                      </>
                    )}
                    {isCached && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Офлайн</span>
                      </>
                    )}
                    {answeredCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-400 tabular-nums">Ответов: {answeredCount}</span>
                      </>
                    )}
                  </div>
                  <p className="text-base font-medium text-[#F4F1EA]">{lesson.title}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {answeredCount > 0 && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 3) Main Study Hub (Verse of the Day + Site Connection + 21 Courses + Reading Plans + My Answers)
  const totalCompletedPlanDays = Object.values(planProgress).reduce(
    (acc, p) => acc + p.completedDays.length,
    0
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8 pb-24 md:pb-12">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl bg-[#13171D] border border-white/[0.08] p-6 sm:p-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <span>Стих дня</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#D4A553] font-medium">
                {formatVerseRef(dailyVerse.b, dailyVerse.c, dailyVerse.v)}
              </span>
            </div>
            <blockquote className="font-serif text-xl sm:text-2xl leading-[1.55] text-[#F4F1EA] text-balance">
              «{dailyVerse.t}»
            </blockquote>
          </div>

          <div className="mt-8 pt-6 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenChapter(dailyVerse.b, dailyVerse.c, dailyVerse.v)}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D4A553] text-[#0B0D10] text-sm font-semibold hover:bg-[#E2B768] transition-colors cursor-pointer"
              >
                <span>Читать в контексте</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onOpenChapter(lastLocation.book, lastLocation.chapter)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-sm font-medium text-[#F4F1EA] transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#D4A553]" />
                <span>
                  {lastBook?.shortRu || 'Ин'}. {lastLocation.chapter}
                </span>
              </button>
            </div>

            <PWAInstallButton variant="compact" />
          </div>
        </div>

        {/* Visual Sanctuary + Site Connection Card */}
        <div className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#13171D] min-h-[240px] lg:min-h-full flex flex-col justify-end">
          {!heroError ? (
            <img
              src={assetUrl('/src/assets/images/hero_sanctuary_1797019593300.jpg')}
              alt="Раскрытое Писание при свечах"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#1B1F27] via-[#12151B] to-[#0B0D10]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D10]/95 via-[#0B0D10]/55 to-transparent" />

          <div className="relative z-10 p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs text-zinc-300">
              <GraduationCap className="w-4 h-4 text-[#D4A553]" />
              <span>Платформа изучения Библии · 21 курс, 227 уроков</span>
            </div>

            {uid ? (
              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {userProfile?.name || userProfile?.email || 'Участник курса'}
                  </p>
                  <p className="text-xs text-emerald-400">
                    Синхронизация с сайтом включена · Пройдено уроков: {completedLessonsCount}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => logoutFromSite()}
                  className="min-h-[38px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Выйти</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <p className="text-sm font-medium text-white">Аккаунт сайта bible-learning</p>
                  <p className="text-xs text-zinc-300">Войдите, чтобы синхронизировать ответы и классы</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="min-h-[40px] px-4 rounded-xl bg-[#D4A553] text-[#0B0D10] text-xs font-semibold hover:bg-[#E2B768] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Войти</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Site Announcements (if logged in and present) */}
      {announcements.length > 0 && (
        <section className="rounded-2xl bg-[#13171D] border border-[#D4A553]/25 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D4A553]">
            <Megaphone className="w-4 h-4" />
            <span>Объявления курса</span>
          </div>
          <div className="space-y-3">
            {announcements.map((a) => (
              <div key={a.id} className="space-y-1">
                <p className="text-sm font-semibold text-white">{a.title}</p>
                <p className="text-sm text-zinc-300 leading-relaxed">{a.body}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sub-Tabs Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#13171D] border border-white/[0.08] overflow-x-auto">
          {[
            { id: 'courses', label: `Курсы (21)` },
            { id: 'classes', label: `Классы${myClasses.length ? ` (${myClasses.length})` : ''}` },
            { id: 'plans', label: `Планы чтения (${totalCompletedPlanDays})` },
            { id: 'answers', label: `Мои ответы (${completedLessonsCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as typeof subTab)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === tab.id
                  ? 'bg-[#D4A553] text-[#0B0D10]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: 21 COURSES */}
      {subTab === 'courses' && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#13171D] border border-white/[0.08] overflow-x-auto">
              {(['Все', 'Новый Завет', 'Ветхий Завет', 'Тематические'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-white/10 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="Поиск курса..."
                className="w-full min-h-[40px] pl-10 pr-3 rounded-xl bg-[#13171D] border border-white/[0.08] focus:border-[#D4A553] focus:outline-none text-xs text-[#F4F1EA] placeholder:text-zinc-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCourses.map((course) => {
              const lessons = getLessonsByCourse(course.id);
              const doneInCourse = lessons.filter((l) => {
                const ans = allAnswersMap[l.slug];
                return ans && Object.values(ans).some((v) => typeof v === 'string' && v.trim().length > 0);
              }).length;
              const cachedInCourse = lessons.filter((l) => cachedSlugs.has(l.slug)).length;
              const dlState = courseDownloading[course.id];

              return (
                <article
                  key={course.id}
                  onClick={() => setActiveCourse(course)}
                  className="rounded-2xl bg-[#13171D] hover:bg-[#171C23] border border-white/[0.08] p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span>{course.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{lessons.length} уроков</span>
                      {doneInCourse > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#D4A553] tabular-nums">
                            {doneInCourse}/{lessons.length}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-serif text-xl font-medium text-[#F4F1EA]">{course.title}</h3>
                    <p className="text-xs text-[#D4A553]">{course.booksRange}</p>
                    <p className="text-sm text-zinc-400 leading-relaxed">{course.description}</p>
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-200 inline-flex items-center gap-1">
                      <span>Открыть уроки</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#D4A553]" />
                    </span>

                    <button
                      type="button"
                      disabled={Boolean(dlState)}
                      onClick={(e) => handleDownloadCourse(course.id, e)}
                      className="min-h-[34px] px-2.5 rounded-lg text-xs text-zinc-400 hover:text-white hover:bg-white/[0.06] inline-flex items-center gap-1.5 cursor-pointer"
                      title="Сохранить уроки курса офлайн"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="tabular-nums">
                        {dlState
                          ? `${dlState.done}/${dlState.total}`
                          : cachedInCourse === lessons.length
                            ? 'Офлайн'
                            : 'Скачать'}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: MY CLASSES (from bible-learning Firestore) */}
      {subTab === 'classes' && (
        <section className="space-y-4">
          {!uid ? (
            <div className="rounded-2xl bg-[#13171D] border border-white/[0.08] p-8 text-center space-y-4">
              <Users className="w-9 h-9 text-[#D4A553] mx-auto" />
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-lg font-medium text-white">Учебные классы и домашние группы</h3>
                <p className="text-sm text-zinc-400">
                  Войдите под учётной записью сайта bible-learning, чтобы увидеть назначенные классы, расписание встреч и отправлять ответы ведущему.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#D4A553] text-[#0B0D10] text-sm font-semibold hover:bg-[#E2B768] cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Войти в аккаунт</span>
              </button>
            </div>
          ) : myClasses.length === 0 ? (
            <div className="rounded-2xl bg-[#13171D] border border-white/[0.08] p-8 text-center space-y-2">
              <Users className="w-8 h-8 text-zinc-500 mx-auto" />
              <p className="text-base font-medium text-zinc-200">Вы пока не добавлены ни в один класс</p>
              <p className="text-sm text-zinc-400">
                Вы можете свободно проходить любой из 21 курсов самостоятельно во вкладке «Курсы».
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {myClasses.map((cls) => {
                const clsAns = classAnswersMap[cls.id] || {};
                return (
                  <div
                    key={cls.id}
                    className="rounded-2xl bg-[#13171D] border border-white/[0.08] p-5 space-y-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-zinc-400">
                        {cls.dayOfWeek && <span>{cls.dayOfWeek}</span>}
                        {cls.startTime && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{cls.startTime} (МСК)</span>
                          </>
                        )}
                        {cls.location && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{cls.location}</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-serif text-xl font-medium text-white">{cls.name}</h3>
                      {cls.description && (
                        <p className="text-sm text-zinc-400">{cls.description}</p>
                      )}
                    </div>

                    <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                      {(cls.lessonSlugs || []).map((slug) => {
                        const meta = getLessonMetaBySlug(slug);
                        const answered = Boolean(clsAns[slug]);
                        if (!meta) return null;
                        return (
                          <button
                            key={slug}
                            type="button"
                            onClick={() => openLesson(meta, cls.id)}
                            className="w-full py-3 flex items-center justify-between gap-3 text-left hover:text-[#D4A553] transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-xs text-zinc-400">{meta.reference || meta.course}</p>
                              <p className="text-sm font-medium text-zinc-200 truncate">{meta.title}</p>
                            </div>
                            {answered ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: DAILY READING PLANS */}
      {subTab === 'plans' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {READING_PLANS.map((plan) => {
            const prog = planProgress[plan.id];
            const completedCount = prog?.completedDays.length || 0;
            const nextDay =
              plan.days.find((d) => !prog?.completedDays.includes(d.day)) || plan.days[plan.days.length - 1];
            const pct = Math.round((completedCount / plan.durationDays) * 100);
            const isExpanded = expandedPlanId === plan.id;

            return (
              <article
                key={plan.id}
                className="rounded-2xl bg-[#13171D] border border-white/[0.08] overflow-hidden flex flex-col"
              >
                <div className="relative h-44 overflow-hidden bg-[#191E26]">
                  {!planImgErrors[plan.id] ? (
                    <img
                      src={assetUrl(plan.image)}
                      alt={plan.title}
                      referrerPolicy="no-referrer"
                      onError={() => setPlanImgErrors((prev) => ({ ...prev, [plan.id]: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#1F2530] to-[#11151B]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#13171D] via-[#13171D]/45 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5">
                    <div className="flex items-center gap-2 text-xs text-zinc-300 mb-1">
                      <span>{plan.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{plan.durationDays} дней</span>
                      {completedCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#D4A553] tabular-nums">
                            {completedCount} из {plan.durationDays}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-serif text-xl font-medium text-white">{plan.title}</h3>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <p className="text-sm text-zinc-400 leading-relaxed">{plan.subtitle}</p>
                    <div className="space-y-1.5">
                      <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                        <div className="h-full bg-[#D4A553]" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 text-[#D4A553]" />
                        <span>
                          {completedCount === plan.durationDays
                            ? 'План завершён'
                            : `День ${nextDay.day}: ${nextDay.title}`}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => onSelectPlanDay(plan, nextDay.day)}
                      className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#D4A553] text-[#0B0D10] text-sm font-semibold hover:bg-[#E2B768] cursor-pointer"
                    >
                      <span>{completedCount === 0 ? 'Начать план' : `Читать день ${nextDay.day}`}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedPlanId(isExpanded ? null : plan.id)}
                      className="min-h-[42px] px-3 text-xs font-medium text-zinc-300 hover:text-white cursor-pointer"
                    >
                      {isExpanded ? 'Свернуть' : 'Все дни'}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="pt-3 border-t border-white/[0.06] space-y-1.5 max-h-56 overflow-y-auto">
                      {plan.days.map((d) => {
                        const done = prog?.completedDays.includes(d.day);
                        return (
                          <button
                            key={d.day}
                            type="button"
                            onClick={() => onSelectPlanDay(plan, d.day)}
                            className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-white/[0.05] text-left cursor-pointer"
                          >
                            <span className={`text-xs ${done ? 'text-zinc-500 line-through' : 'text-zinc-200'}`}>
                              День {d.day}. {d.title}
                            </span>
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 ${done ? 'text-[#D4A553]' : 'text-zinc-600'}`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* TAB 4: MY ANSWERS */}
      {subTab === 'answers' && (
        <section className="space-y-4">
          {completedLessonsCount === 0 ? (
            <div className="rounded-2xl bg-[#13171D] border border-white/[0.08] p-10 text-center space-y-2">
              <p className="text-base font-medium text-zinc-200">У вас пока нет сохранённых ответов на уроки</p>
              <p className="text-sm text-zinc-400">
                Откройте любой курс во вкладке «Курсы» и ответьте на вопросы в конце урока.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(allAnswersMap)
                .filter(([, ans]) => Object.values(ans).some((v) => typeof v === 'string' && v.trim().length > 0))
                .map(([slug, ans]) => {
                  const meta = getLessonMetaBySlug(slug);
                  if (!meta) return null;
                  const course = getCourseMeta(meta.course);
                  return (
                    <div
                      key={slug}
                      className="rounded-2xl bg-[#13171D] border border-white/[0.08] p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs text-[#D4A553]">
                            {course?.title} · Урок {meta.order}
                          </p>
                          <h3 className="font-serif text-lg font-medium text-white">{meta.title}</h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => openLesson(meta, null)}
                          className="min-h-[38px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-zinc-200 cursor-pointer"
                        >
                          Открыть урок
                        </button>
                      </div>
                      <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                        {Object.entries(ans)
                          .filter(([, val]) => typeof val === 'string' && val.trim().length > 0)
                          .map(([qId, val]) => (
                            <div key={qId} className="text-sm text-zinc-300 bg-[#0B0D10]/70 rounded-xl px-3.5 py-2.5">
                              <span className="text-xs font-semibold text-[#D4A553] mr-2 uppercase">
                                {qId}:
                              </span>
                              <span>{val}</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </section>
      )}

      {/* Firebase Auth Modal (bible-learning-b4b4d) */}
      {showAuthModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowAuthModal(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#13171D] border border-white/10 p-6 text-[#F4F1EA] shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="text-xs text-[#D4A553] font-medium">Платформа bible-learning</p>
              <h3 className="font-serif text-2xl font-medium mt-0.5">Вход в личный кабинет</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Используйте email и пароль, выданные на сайте изучения Библии, чтобы синхронизировать ответы и классы.
              </p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-zinc-300" htmlFor="site-login-email">
                  Электронная почта
                </label>
                <input
                  id="site-login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B0D10] border border-white/10 focus:border-[#D4A553] focus:outline-none text-sm text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-300" htmlFor="site-login-pass">
                  Пароль
                </label>
                <input
                  id="site-login-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B0D10] border border-white/10 focus:border-[#D4A553] focus:outline-none text-sm text-white"
                />
              </div>

              {authError && <p className="text-xs text-rose-400">{authError}</p>}
              {authNotice && <p className="text-xs text-emerald-400">{authNotice}</p>}

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full min-h-[44px] rounded-xl bg-[#D4A553] text-[#0B0D10] text-sm font-semibold hover:bg-[#E2B768] disabled:opacity-50 cursor-pointer"
                >
                  {authBusy ? 'Вход...' : 'Войти'}
                </button>

                <button
                  type="button"
                  onClick={handlePasswordReset}
                  disabled={authBusy}
                  className="w-full min-h-[40px] text-xs text-zinc-400 hover:text-white cursor-pointer"
                >
                  Забыли пароль? Отправить ссылку на почту
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
