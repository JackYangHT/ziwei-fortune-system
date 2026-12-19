'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export type AppLanguage = 'zh-TW' | 'th';

export const LANG_STORAGE_KEY = 'ziwei-lang';

export function loadSavedLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'zh-TW';
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'th' || saved === 'zh-TW') return saved;
  } catch {
    // ignore storage errors
  }
  return 'zh-TW';
}

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'zh-TW',
  setLang: () => {},
  toggleLang: () => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>('zh-TW');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = loadSavedLanguage();
    setLangState(saved);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang === 'th' ? 'th' : 'zh-Hant';
    window.dispatchEvent(new CustomEvent('ziwei-lang-changed', { detail: lang }));
  }, [lang, mounted]);

  const setLang = (next: AppLanguage) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const toggleLang = () => {
    setLang(lang === 'zh-TW' ? 'th' : 'zh-TW');
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
