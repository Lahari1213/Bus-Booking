import { Volume2, ArrowRight, Globe } from 'lucide-react';
import { LANGUAGE_LIST, getDict } from '../i18n';
import type { LanguageCode } from '../types';
import { speakText } from '../utils/voice';

interface LanguageWelcomeProps {
  selectedLang: LanguageCode;
  onSelect: (lang: LanguageCode) => void;
  onContinue: () => void;
}

export function LanguageWelcome({ selectedLang, onSelect, onContinue }: LanguageWelcomeProps) {
  const t = getDict(selectedLang);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center px-4 py-12">
      <div className="max-w-3xl w-full mx-auto">
        <div className="flex items-center justify-center gap-2.5 mb-8">
          <div className="w-10 h-10 rounded-xl bg-blue-700 flex items-center justify-center text-white font-display font-bold text-lg">
            B
          </div>
          <span className="font-display font-extrabold text-2xl tracking-tight text-slate-900 dark:text-white">
            BusGo
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10">
          <div className="text-center max-w-xl mx-auto mb-8">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 mb-4">
              <Globe className="w-6 h-6" />
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white headline-balance mb-3">
              {t.welcome.title}
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
              {t.welcome.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-8">
            {LANGUAGE_LIST.map((item) => {
              const active = item.code === selectedLang;
              const itemDict = getDict(item.code);
              return (
                <div
                  key={item.code}
                  className={`rounded-xl border transition-all p-4 flex flex-col justify-between gap-3 ${
                    active
                      ? 'border-blue-700 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item.code);
                      speakText(itemDict.greetingSpoken, item.code);
                    }}
                    className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                  >
                    <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-0.5">
                      {item.nativeName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {item.englishName} · {item.regionHint}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakText(itemDict.greetingSpoken, item.code)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline w-fit"
                    aria-label={`${itemDict.welcome.listen} ${item.nativeName}`}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{itemDict.welcome.listen}</span>
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={onContinue}
              className="w-full sm:w-auto min-h-[48px] px-8 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <span>{t.welcome.continueBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
              {t.welcome.hint}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
