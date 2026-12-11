import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Download, Search as SearchIcon, X } from 'lucide-react';
import { BIBLE_BOOKS, formatVerseRef, getBookById, parseVerseReference } from '../data/books';
import { getTranslationMeta } from '../data/translations';
import { loadSearchHistory, saveSearchHistory, searchVersesOffline } from '../services/bibleDb';
import { SearchHit } from '../types/bible';

interface SearchViewProps {
  primaryTranslation: string;
  isPrimaryFullDownloaded: boolean;
  onJumpToVerse: (book: number, chapter: number, verse?: number) => void;
  onDownloadPrimary: () => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  primaryTranslation,
  isPrimaryFullDownloaded,
  onJumpToVerse,
  onDownloadPrimary,
}) => {
  const [query, setQuery] = useState('');
  const [testament, setTestament] = useState<'ALL' | 'OT' | 'NT'>('ALL');
  const [bookFilter, setBookFilter] = useState<number | null>(null);
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searchedFull, setSearchedFull] = useState(isPrimaryFullDownloaded);
  const [isSearching, setIsSearching] = useState(false);
  const [history, setHistory] = useState<string[]>(() => loadSearchHistory());

  const parsedRef = useMemo(() => parseVerseReference(query), [query]);
  const parsedBook = parsedRef ? getBookById(parsedRef.book) : undefined;
  const translationMeta = getTranslationMeta(primaryTranslation);

  useEffect(() => {
    let active = true;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setHits([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const result = await searchVersesOffline(trimmed, primaryTranslation, testament, bookFilter, 80);
        if (active) {
          setHits(result.hits);
          setSearchedFull(result.searchedFullBible);
        }
      } finally {
        if (active) setIsSearching(false);
      }
    }, 160);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, primaryTranslation, testament, bookFilter, isPrimaryFullDownloaded]);

  const recordHistory = (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    const next = [clean, ...history.filter((h) => h.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
    setHistory(next);
    saveSearchHistory(next);
  };

  const renderHighlighted = (text: string, term: string) => {
    const needle = term.trim();
    if (needle.length < 2) return text;
    const idx = text.toLowerCase().indexOf(needle.toLowerCase());
    if (idx === -1) return text;
    const before = text.slice(0, idx);
    const match = text.slice(idx, idx + needle.length);
    const after = text.slice(idx + needle.length);
    return (
      <>
        {before}
        <mark className="bg-[#D4A553]/30 text-[#F4F1EA] rounded px-0.5">{match}</mark>
        {after}
      </>
    );
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 pb-24 md:pb-12">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#F4F1EA]">
          Поиск по Писанию
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Мгновенный переход по ссылке (например, Ин 3:16) или поиск по словам · {translationMeta?.name || primaryTranslation}
        </p>
      </div>

      {/* Search Input */}
      <div className="relative">
        <SearchIcon className="w-5 h-5 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Введите слово, фразу или ссылку (Пс 22, Мф 5:3, любовь)..."
          className="w-full min-h-[52px] pl-12 pr-12 rounded-2xl bg-[#13171D] border border-white/10 focus:border-[#D4A553]/60 focus:outline-none text-base text-[#F4F1EA] placeholder:text-zinc-500 transition-colors"
          autoFocus
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white cursor-pointer"
            aria-label="Очистить поиск"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#13171D] border border-white/[0.08]">
          {[
            { id: 'ALL', label: 'Вся Библия' },
            { id: 'OT', label: 'Ветхий Завет' },
            { id: 'NT', label: 'Новый Завет' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTestament(item.id as 'ALL' | 'OT' | 'NT');
                setBookFilter(null);
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                testament === item.id
                  ? 'bg-[#D4A553] text-[#0B0D10]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <select
          value={bookFilter ?? ''}
          onChange={(e) => setBookFilter(e.target.value ? Number(e.target.value) : null)}
          aria-label="Фильтр по книге"
          className="min-h-[40px] px-3 py-2 rounded-xl bg-[#13171D] border border-white/[0.08] text-xs text-zinc-200 focus:outline-none focus:border-[#D4A553]/60"
        >
          <option value="">Все книги (66)</option>
          {BIBLE_BOOKS.filter((b) => testament === 'ALL' || b.testament === testament).map((b) => (
            <option key={b.id} value={b.id}>
              {b.nameRu}
            </option>
          ))}
        </select>
      </div>

      {/* Offline Full Index Notice when not yet downloaded */}
      {!isPrimaryFullDownloaded && (
        <div className="rounded-xl bg-[#13171D] border border-[#D4A553]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm">
            <p className="font-medium text-[#F4F1EA]">
              Поиск работает по встроенным избранным главам
            </p>
            <p className="text-xs text-zinc-400 mt-0.5">
              Скачайте полный перевод ({translationMeta?.approxSizeMb ?? 4.8} МБ), чтобы искать по всем 31 102 стихам мгновенно и офлайн.
            </p>
          </div>
          <button
            type="button"
            onClick={onDownloadPrimary}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#D4A553] text-[#0B0D10] text-xs font-semibold hover:bg-[#E2B768] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Скачать {primaryTranslation}</span>
          </button>
        </div>
      )}

      {/* Direct Reference Jump Card */}
      {parsedRef && parsedBook && (
        <button
          type="button"
          onClick={() => {
            recordHistory(query);
            onJumpToVerse(parsedRef.book, parsedRef.chapter, parsedRef.verseStart);
          }}
          className="w-full rounded-2xl bg-[#181D25] hover:bg-[#1E242E] border border-[#D4A553]/40 p-5 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#D4A553]/15 text-[#D4A553] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-[#D4A553] font-medium">Быстрый переход к месту Писания</p>
              <p className="font-serif text-xl text-white mt-0.5">
                {parsedBook.nameRu}, глава {parsedRef.chapter}
                {parsedRef.verseStart ? `, стих ${parsedRef.verseStart}` : ''}
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-[#D4A553] shrink-0" />
        </button>
      )}

      {/* Search History / Quick Queries when query is empty */}
      {query.trim().length < 2 && (
        <div className="space-y-3 pt-2">
          <p className="text-xs text-zinc-400">Частые запросы и примеры ссылок</p>
          <div className="flex flex-wrap gap-2">
            {history.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setQuery(item)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#13171D] hover:bg-[#1A2029] border border-white/[0.08] text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search Results */}
      {query.trim().length >= 2 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="tabular-nums">
              {isSearching
                ? 'Поиск...'
                : `Найдено совпадений: ${hits.length}${hits.length === 80 ? '+' : ''}`}
            </span>
            <span>{searchedFull ? 'Полный индекс офлайн' : 'Базовый индекс'}</span>
          </div>

          {!isSearching && hits.length === 0 && !parsedRef && (
            <div className="rounded-2xl bg-[#13171D] border border-white/[0.08] p-8 text-center space-y-2">
              <p className="text-base font-medium text-zinc-200">Совпадений не найдено</p>
              <p className="text-sm text-zinc-400">
                Попробуйте другое слово, сократите запрос до корня слова или проверьте, скачан ли полный перевод.
              </p>
            </div>
          )}

          <div className="divide-y divide-white/[0.06] rounded-2xl bg-[#13171D] border border-white/[0.08] overflow-hidden">
            {hits.map((hit) => (
              <button
                key={`${hit.book}:${hit.chapter}:${hit.verse}`}
                type="button"
                onClick={() => {
                  recordHistory(query);
                  onJumpToVerse(hit.book, hit.chapter, hit.verse);
                }}
                className="w-full p-4 sm:p-5 text-left hover:bg-white/[0.03] transition-colors flex flex-col gap-1.5 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#D4A553] tabular-nums">
                    {formatVerseRef(hit.book, hit.chapter, hit.verse)}
                  </span>
                  <span className="text-xs text-zinc-500">{hit.translationCode}</span>
                </div>
                <p className="font-serif text-base leading-relaxed text-[#E9E4DA]">
                  {renderHighlighted(hit.text, query)}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
