import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Copy, ExternalLink, Loader2, X } from 'lucide-react';
import { getBookById } from '../data/books';
import { getTranslationMeta, TRANSLATION_CATALOG } from '../data/translations';
import { getChapterVerses } from '../services/bibleDb';
import { BibleVerse, ParsedReference } from '../types/bible';

interface VerseQuickViewModalProps {
  referenceLabel: string;
  parsed: ParsedReference;
  defaultTranslation: string;
  onClose: () => void;
  onOpenInReader: (book: number, chapter: number, highlightVerse?: number) => void;
}

export const VerseQuickViewModal: React.FC<VerseQuickViewModalProps> = ({
  referenceLabel,
  parsed,
  defaultTranslation,
  onClose,
  onOpenInReader,
}) => {
  const [translationCode, setTranslationCode] = useState<string>(defaultTranslation || 'SYNOD');
  const [showFullChapter, setShowFullChapter] = useState<boolean>(!parsed.verseStart);
  const [chaptersData, setChaptersData] = useState<BibleVerse[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const bookMeta = getBookById(parsed.book);
  const translationMeta = getTranslationMeta(translationCode);

  useEffect(() => {
    setTranslationCode(defaultTranslation || 'SYNOD');
    setShowFullChapter(!parsed.verseStart);
  }, [defaultTranslation, parsed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const startCh = parsed.chapter;
        const rawEndCh = parsed.endChapter && parsed.endChapter >= startCh ? parsed.endChapter : startCh;
        const endCh = Math.min(rawEndCh, startCh + 3); // Safety cap for multi-chapter spans

        const chapterNums: number[] = [];
        for (let ch = startCh; ch <= endCh; ch++) {
          chapterNums.push(ch);
        }

        const results = await Promise.all(
          chapterNums.map((ch) => getChapterVerses(translationCode, parsed.book, ch))
        );

        if (cancelled) return;
        const combined = results.flatMap((r) => r.verses);
        if (combined.length === 0) {
          setError(
            `Текст этого отрывка отсутствует в переводе «${translationMeta?.shortLabel || translationCode}». Попробуйте выбрать другой перевод.`
          );
        }
        setChaptersData(combined);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не удалось загрузить текст стиха. Проверьте подключение к интернету.'
          );
          setChaptersData([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [translationCode, parsed, translationMeta?.shortLabel]);

  const isVerseHighlighted = (v: BibleVerse): boolean => {
    if (!parsed.verseStart) return false;
    const startCh = parsed.chapter;
    const endCh = parsed.endChapter || parsed.chapter;
    const startV = parsed.verseStart;
    const endV = parsed.verseEnd ?? parsed.verseStart;

    if (startCh === endCh) {
      return v.chapter === startCh && v.verse >= startV && v.verse <= endV;
    }
    if (v.chapter === startCh) return v.verse >= startV;
    if (v.chapter === endCh) return v.verse <= endV;
    return v.chapter > startCh && v.chapter < endCh;
  };

  const visibleVerses = useMemo(() => {
    if (showFullChapter || !parsed.verseStart) return chaptersData;
    const filtered = chaptersData.filter(isVerseHighlighted);
    return filtered.length > 0 ? filtered : chaptersData;
  }, [chaptersData, showFullChapter, parsed]);

  const formattedTitle = useMemo(() => {
    const bookName = bookMeta?.nameRu || referenceLabel;
    if (!parsed.verseStart) {
      return `${bookName}, глава ${parsed.chapter}`;
    }
    if (parsed.endChapter && parsed.endChapter !== parsed.chapter) {
      return `${bookName} ${parsed.chapter}:${parsed.verseStart}–${parsed.endChapter}:${parsed.verseEnd ?? ''}`;
    }
    if (parsed.verseEnd && parsed.verseEnd !== parsed.verseStart) {
      return `${bookName} ${parsed.chapter}:${parsed.verseStart}–${parsed.verseEnd}`;
    }
    return `${bookName} ${parsed.chapter}:${parsed.verseStart}`;
  }, [bookMeta?.nameRu, referenceLabel, parsed]);

  const handleCopy = async () => {
    if (visibleVerses.length === 0) return;
    const textBody = visibleVerses
      .map((v) => `${v.verse}. ${v.text}`)
      .join(' ');
    const fullText = `${formattedTitle} (${translationMeta?.shortLabel || translationCode}):\n${textBody}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-verse-title"
    >
      <div
        className="w-full sm:max-w-xl max-h-[86vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#13171D] border border-white/10 text-[#F4F1EA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-white/[0.08] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span className="text-[#D4A553] font-medium">Быстрый просмотр</span>
              <span aria-hidden="true">·</span>
              <span>{translationMeta?.name || translationCode}</span>
            </div>
            <h3 id="quick-verse-title" className="font-serif text-xl sm:text-2xl font-medium text-[#F4F1EA] leading-snug">
              {formattedTitle}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-zinc-300 hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Translation bar */}
        <div className="px-5 py-2.5 bg-[#0E1217] border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <label className="flex items-center gap-2 text-xs text-zinc-400">
            <span>Перевод:</span>
            <select
              value={translationCode}
              onChange={(e) => setTranslationCode(e.target.value)}
              className="min-h-[34px] px-2.5 rounded-lg bg-[#13171D] border border-white/10 focus:border-[#D4A553] focus:outline-none text-xs font-medium text-[#F4F1EA] cursor-pointer"
            >
              {TRANSLATION_CATALOG.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.name} ({t.shortLabel})
                </option>
              ))}
            </select>
          </label>

          {parsed.verseStart && !parsed.endChapter && (
            <button
              type="button"
              onClick={() => setShowFullChapter((v) => !v)}
              className="min-h-[34px] px-2.5 rounded-lg text-xs font-medium text-[#D4A553] hover:bg-[#D4A553]/10 transition-colors cursor-pointer"
            >
              {showFullChapter ? 'Только отрывок' : 'Показать всю главу'}
            </button>
          )}
        </div>

        {/* Verse content */}
        <div className="px-5 py-5 overflow-y-auto flex-1 space-y-3">
          {loading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-zinc-400">
              <Loader2 className="w-6 h-6 animate-spin text-[#D4A553]" />
              <span className="text-xs">Загрузка текста Писания...</span>
            </div>
          ) : error ? (
            <div className="rounded-xl bg-[#0B0D10] border border-white/[0.08] p-4 space-y-3">
              <p className="text-sm text-zinc-300 leading-relaxed">{error}</p>
              {translationCode !== 'SYNOD' && (
                <button
                  type="button"
                  onClick={() => setTranslationCode('SYNOD')}
                  className="min-h-[38px] px-3.5 rounded-lg bg-[#D4A553] text-[#0B0D10] text-xs font-semibold hover:bg-[#E2B768] cursor-pointer"
                >
                  Открыть в Синодальном переводе
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleVerses.map((v, idx) => {
                const prev = idx > 0 ? visibleVerses[idx - 1] : null;
                const chapterChanged = prev && prev.chapter !== v.chapter;
                const highlighted = showFullChapter && isVerseHighlighted(v);

                return (
                  <React.Fragment key={`${v.book}:${v.chapter}:${v.verse}`}>
                    {(idx === 0 && parsed.endChapter && parsed.endChapter !== parsed.chapter) || chapterChanged ? (
                      <p className="text-xs font-semibold text-[#D4A553] pt-1">
                        Глава {v.chapter}
                      </p>
                    ) : null}
                    <p
                      className={`font-serif text-[17px] leading-[1.72] rounded-lg transition-colors ${
                        highlighted
                          ? 'bg-[#D4A553]/14 px-3 py-1.5 -mx-3 text-[#F9F6F0]'
                          : 'text-[#EAE5DA]'
                      }`}
                    >
                      <sup className="font-sans text-[11px] font-semibold text-[#D4A553] mr-1.5 tabular-nums select-none">
                        {v.verse}
                      </sup>
                      <span>{v.text}</span>
                    </p>
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-5 py-3.5 border-t border-white/[0.08] bg-[#10141A] flex flex-wrap items-center justify-between gap-2.5 shrink-0 pb-safe">
          <button
            type="button"
            disabled={loading || visibleVerses.length === 0}
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-40 text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Скопировано' : 'Копировать'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenInReader(parsed.book, parsed.chapter, parsed.verseStart);
            }}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl bg-[#D4A553] text-[#0B0D10] text-xs font-semibold hover:bg-[#E2B768] transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Открыть в Писании</span>
            <ExternalLink className="w-3 h-3 opacity-75" />
          </button>
        </div>
      </div>
    </div>
  );
};
