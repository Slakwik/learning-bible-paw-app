import React from 'react';
import { Check, Download, HardDrive, Trash2, Columns2, AlertCircle, FileText } from 'lucide-react';
import { TRANSLATION_CATALOG } from '../data/translations';
import { DownloadedTranslationInfo } from '../types/bible';
import { assetUrl } from '../utils/assetUrl';
import { PWAInstallButton } from './PWAInstallBanner';

interface TranslationsViewProps {
  downloadedMap: Record<string, DownloadedTranslationInfo>;
  downloadingProgress: Record<string, number>;
  downloadErrors: Record<string, string>;
  primaryTranslation: string;
  secondaryTranslation: string | null;
  onDownload: (code: string) => void;
  onRemove: (code: string) => void;
  onSetPrimary: (code: string) => void;
  onSetSecondary: (code: string | null) => void;
}

export const TranslationsView: React.FC<TranslationsViewProps> = ({
  downloadedMap,
  downloadingProgress,
  downloadErrors,
  primaryTranslation,
  secondaryTranslation,
  onDownload,
  onRemove,
  onSetPrimary,
  onSetSecondary,
}) => {
  const totalBytes = Object.values(downloadedMap).reduce((sum, t) => sum + t.sizeBytes, 0);
  const totalMb = (totalBytes / (1024 * 1024)).toFixed(1);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8 pb-24 md:pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#F4F1EA]">
            Русские переводы и офлайн-доступ
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Загрузите полные тексты Библии на русском языке в память устройства для чтения и поиска без интернета
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-zinc-300 bg-[#13171D] border border-white/[0.08] rounded-xl px-4 py-2.5 self-start">
          <HardDrive className="w-4 h-4 text-[#D4A553]" />
          <span className="tabular-nums">
            Занято офлайн: {totalMb} МБ · {Object.keys(downloadedMap).length} полн. перев.
          </span>
        </div>
      </div>

      {/* Downloadable Task Spec & APK Handoff Card */}
      <div className="rounded-2xl bg-[#13171D] border border-[#D4A553]/30 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#D4A553] font-medium">
            <FileText className="w-3.5 h-3.5" />
            <span>Документация для передачи и сборки</span>
          </div>
          <h2 className="text-base font-semibold text-[#F4F1EA]">
            Файл задания по формированию приложения и сборке APK
          </h2>
          <p className="text-sm text-zinc-400">
            Содержит архитектуру, настройки подключения к Firebase-проекту сайта bible-learning, структуру 21 курса и пошаговую инструкцию сборки APK.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href={assetUrl('/Zadanie_Slovo_Bible_App.md')}
            download="Zadanie_Slovo_Bible_App.md"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D4A553] text-[#0B0D10] text-sm font-semibold hover:bg-[#E2B768] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Скачать файл задачи (.md)</span>
          </a>
          <PWAInstallButton variant="card" />
        </div>
      </div>

      {/* Translations List (Russian only) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {TRANSLATION_CATALOG.map((meta) => {
          const downloaded = downloadedMap[meta.code];
          const progress = downloadingProgress[meta.code];
          const isDownloading = progress !== undefined && progress < 100;
          const errorMsg = downloadErrors[meta.code];
          const isPrimary = primaryTranslation === meta.code;
          const isSecondary = secondaryTranslation === meta.code;

          return (
            <div
              key={meta.code}
              className={`rounded-2xl bg-[#13171D] border p-5 flex flex-col justify-between gap-4 transition-colors ${
                isPrimary ? 'border-[#D4A553]/50' : 'border-white/[0.08]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
                      <span className="font-semibold text-zinc-200">{meta.shortLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{meta.languageLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{meta.year}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">~{meta.approxSizeMb} МБ</span>
                    </div>
                    <h3 className="font-serif text-xl font-medium text-[#F4F1EA]">{meta.name}</h3>
                  </div>
                </div>

                <p className="text-sm text-zinc-400 leading-relaxed">{meta.description}</p>

                {downloaded ? (
                  <p className="text-xs text-emerald-400 flex items-center gap-1.5 pt-1 tabular-nums">
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      Сохранено офлайн · {downloaded.verseCount.toLocaleString('ru-RU')} стихов (
                      {(downloaded.sizeBytes / (1024 * 1024)).toFixed(1)} МБ)
                    </span>
                  </p>
                ) : meta.hasStarter ? (
                  <p className="text-xs text-zinc-400 pt-1">
                    22 избранные главы встроены офлайн · Остальные главы загружаются по мере чтения или целиком
                  </p>
                ) : null}

                {isDownloading && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-xs text-zinc-300 tabular-nums">
                      <span>Загрузка и индексация...</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full bg-[#D4A553] transition-all duration-200"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <p className="text-xs text-rose-400 flex items-center gap-1.5 pt-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errorMsg}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/[0.06]">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSetPrimary(meta.code)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      isPrimary
                        ? 'bg-[#D4A553] text-[#0B0D10]'
                        : 'bg-white/[0.06] hover:bg-white/[0.1] text-zinc-200'
                    }`}
                  >
                    {isPrimary ? 'Основной перевод' : 'Сделать основным'}
                  </button>

                  {!isPrimary && (
                    <button
                      type="button"
                      onClick={() => onSetSecondary(isSecondary ? null : meta.code)}
                      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        isSecondary
                          ? 'border-[#D4A553]/60 text-[#D4A553] bg-[#D4A553]/10'
                          : 'border-white/[0.08] text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Columns2 className="w-3.5 h-3.5" />
                      <span>{isSecondary ? 'В параллели' : 'Параллельно'}</span>
                    </button>
                  )}
                </div>

                {downloaded ? (
                  <button
                    type="button"
                    onClick={() => onRemove(meta.code)}
                    className="min-h-[38px] min-w-[38px] px-3 flex items-center justify-center gap-1.5 rounded-xl text-xs text-zinc-400 hover:text-rose-400 hover:bg-white/[0.05] transition-colors cursor-pointer"
                    title="Удалить с устройства"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Удалить</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isDownloading}
                    onClick={() => onDownload(meta.code)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] disabled:opacity-50 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#D4A553]" />
                    <span>{isDownloading ? 'Загрузка...' : 'Скачать'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
