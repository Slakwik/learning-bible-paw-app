import React, { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, Highlighter, MessageSquareText, Trash2 } from 'lucide-react';
import { formatVerseRef, HIGHLIGHT_COLORS } from '../data/books';
import { HighlightColor, VerseAnnotation } from '../types/bible';

interface NotesViewProps {
  annotations: VerseAnnotation[];
  onJumpToVerse: (book: number, chapter: number, verse: number) => void;
  onUpdateAnnotation: (updated: VerseAnnotation) => Promise<void>;
}

export const NotesView: React.FC<NotesViewProps> = ({
  annotations,
  onJumpToVerse,
  onUpdateAnnotation,
}) => {
  const [kindFilter, setKindFilter] = useState<'all' | 'highlights' | 'notes' | 'bookmarks'>('all');
  const [colorFilter, setColorFilter] = useState<HighlightColor | 'all'>('all');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');

  const filtered = useMemo(() => {
    return annotations.filter((item) => {
      if (kindFilter === 'highlights' && !item.highlight) return false;
      if (kindFilter === 'notes' && !item.note?.trim()) return false;
      if (kindFilter === 'bookmarks' && !item.bookmark) return false;
      if (colorFilter !== 'all' && item.highlight !== colorFilter) return false;
      return true;
    });
  }, [annotations, kindFilter, colorFilter]);

  const startEdit = (item: VerseAnnotation) => {
    setEditingKey(item.key);
    setDraftNote(item.note || '');
  };

  const saveEdit = async (item: VerseAnnotation) => {
    await onUpdateAnnotation({
      ...item,
      note: draftNote.trim() || undefined,
      updatedAt: Date.now(),
    });
    setEditingKey(null);
  };

  const clearItem = async (item: VerseAnnotation) => {
    await onUpdateAnnotation({
      ...item,
      highlight: undefined,
      note: undefined,
      bookmark: false,
      updatedAt: Date.now(),
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 pb-24 md:pb-12">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#F4F1EA]">
          Выделения и заметки
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Ваши сохранённые стихи, цветные выделения, закладки и личные размышления офлайн
        </p>
      </div>

      {/* Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#13171D] border border-white/[0.08] overflow-x-auto">
          {[
            { id: 'all', label: 'Все' },
            { id: 'highlights', label: 'Выделения' },
            { id: 'notes', label: 'Заметки' },
            { id: 'bookmarks', label: 'Закладки' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKindFilter(tab.id as typeof kindFilter)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                kindFilter === tab.id
                  ? 'bg-[#D4A553] text-[#0B0D10]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Color Filter */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setColorFilter('all')}
            className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              colorFilter === 'all'
                ? 'border-[#D4A553] text-[#D4A553] bg-[#D4A553]/10'
                : 'border-white/[0.08] text-zinc-400 hover:text-white'
            }`}
          >
            Все цвета
          </button>
          {HIGHLIGHT_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setColorFilter(colorFilter === c.id ? 'all' : c.id)}
              title={`${c.label}: ${c.meaning}`}
              aria-label={`Фильтр: ${c.label}`}
              className={`w-7 h-7 rounded-full ${c.swatchClass} transition-transform cursor-pointer ${
                colorFilter === c.id ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#13171D] border border-white/[0.08] p-10 text-center space-y-3">
          <Highlighter className="w-8 h-8 text-zinc-500 mx-auto" />
          <p className="text-base font-medium text-zinc-200">
            {annotations.length === 0
              ? 'Пока нет выделенных стихов и заметок'
              : 'По выбранным фильтрам ничего не найдено'}
          </p>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            Нажмите на любой стих в режиме чтения, чтобы выделить его цветом, добавить закладку или записать мысль.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const colorMeta = item.highlight
              ? HIGHLIGHT_COLORS.find((c) => c.id === item.highlight)
              : undefined;
            const dateStr = new Date(item.updatedAt).toLocaleDateString('ru-RU', {
              day: 'numeric',
              month: 'short',
            });

            return (
              <article
                key={item.key}
                className="rounded-2xl bg-[#13171D] border border-white/[0.08] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs text-zinc-400">
                    {colorMeta && (
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${colorMeta.swatchClass} shrink-0`}
                        title={colorMeta.label}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => onJumpToVerse(item.book, item.chapter, item.verse)}
                      className="text-sm font-semibold text-[#D4A553] hover:underline tabular-nums cursor-pointer"
                    >
                      {formatVerseRef(item.book, item.chapter, item.verse)}
                    </button>
                    {colorMeta && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{colorMeta.meaning}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{dateStr}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    {item.bookmark && (
                      <Bookmark className="w-4 h-4 text-[#D4A553] mr-1" aria-label="Закладка" />
                    )}
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                      aria-label="Редактировать заметку"
                    >
                      <MessageSquareText className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => clearItem(item)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-white/[0.06] cursor-pointer"
                      aria-label="Удалить запись"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {item.previewText && (
                  <p
                    className={`font-serif text-base leading-relaxed text-[#EDE8DF] rounded-lg px-2 py-1 ${
                      colorMeta ? colorMeta.bgClassDark : ''
                    }`}
                  >
                    «{item.previewText}»
                  </p>
                )}

                {editingKey === item.key ? (
                  <div className="space-y-2 pt-1">
                    <textarea
                      value={draftNote}
                      onChange={(e) => setDraftNote(e.target.value)}
                      rows={3}
                      placeholder="Ваше размышление или комментарий..."
                      className="w-full rounded-xl bg-[#0B0D10] border border-white/15 focus:border-[#D4A553] focus:outline-none p-3 text-sm text-[#F4F1EA]"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingKey(null)}
                        className="min-h-[36px] px-3 rounded-lg text-xs text-zinc-400 hover:text-white cursor-pointer"
                      >
                        Отмена
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(item)}
                        className="min-h-[36px] px-4 rounded-lg bg-[#D4A553] text-[#0B0D10] text-xs font-semibold hover:bg-[#E2B768] cursor-pointer"
                      >
                        Сохранить
                      </button>
                    </div>
                  </div>
                ) : (
                  item.note && (
                    <p className="text-sm text-zinc-300 bg-[#0B0D10]/60 rounded-xl px-4 py-3 leading-relaxed border border-white/[0.05]">
                      {item.note}
                    </p>
                  )
                )}

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onJumpToVerse(item.book, item.chapter, item.verse)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-[#D4A553] transition-colors cursor-pointer"
                  >
                    <span>Открыть главу</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
