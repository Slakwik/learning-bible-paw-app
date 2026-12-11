import React, { useState } from 'react';
import { Download, Smartphone, X, Share, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return variant === 'card' ? (
      <div className="flex items-center gap-3 text-sm text-emerald-400">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Установлено как автономное приложение</span>
      </div>
    ) : null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleAction}
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#D4A553] text-[#0B0D10] text-xs font-semibold hover:bg-[#E2B768] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{isInstallable ? 'Установить' : 'На телефон'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleAction}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D4A553] text-[#0B0D10] text-sm font-semibold hover:bg-[#E2B768] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-4 h-4" />
          <span>{isInstallable ? 'Установить приложение' : 'Установить на Android / iOS'}</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#13171D] border border-white/10 p-6 text-[#F4F1EA] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Установка на смартфон</h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                aria-label="Закрыть"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-3 text-sm text-zinc-300 leading-relaxed">
                <p>Чтобы использовать «Слово» как полноценное офлайн-приложение на iPhone или iPad:</p>
                <ol className="list-decimal list-inside space-y-2 text-zinc-200">
                  <li className="flex items-start gap-2">
                    <span className="tabular-nums font-semibold text-[#D4A553]">1.</span>
                    <span>
                      Нажмите кнопку <strong className="inline-flex items-center gap-1 text-white"><Share className="w-3.5 h-3.5" /> Поделиться</strong> в нижней панели Safari.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="tabular-nums font-semibold text-[#D4A553]">2.</span>
                    <span>Выберите пункт <strong className="text-white">«На экран Домой»</strong>.</span>
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-4 text-sm text-zinc-300 leading-relaxed">
                <div>
                  <p className="font-medium text-white mb-1">Быстрая установка на Android (PWA)</p>
                  <p className="text-zinc-400">
                    Откройте эту страницу в Chrome на телефоне, нажмите меню браузера (три точки) и выберите <strong className="text-zinc-200">«Установить приложение»</strong>. Иконка появится на рабочем столе и будет работать без интернета.
                  </p>
                </div>
                <div className="pt-3 border-t border-white/10">
                  <p className="font-medium text-white mb-1">Сборка APK (TWA / Capacitor)</p>
                  <p className="text-zinc-400">
                    Манифест и Service Worker уже настроены. Вы можете сгенерировать подписанный <span className="text-zinc-200 font-medium">.apk</span> за минуту через <span className="text-zinc-200">PWABuilder</span> или <span className="text-zinc-200">Bubblewrap</span>, указав URL этого приложения.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </>
  );
};
