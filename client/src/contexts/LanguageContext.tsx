import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { detectBrowserLanguage, normalizeLanguage, translate, type Language, type TranslationKey } from "@/lib/i18n";

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
  setOverride: (language: Language, key: TranslationKey, value: string) => void;
};

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function resolveInitialLanguage(search: string, storedLanguage: string | null, browserLanguages: readonly string[] = []): Language {
  const languageFromUrl = new URLSearchParams(search).get("lang");
  if (languageFromUrl) return normalizeLanguage(languageFromUrl);
  if (storedLanguage) return normalizeLanguage(storedLanguage);
  return detectBrowserLanguage(browserLanguages);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    return resolveInitialLanguage(window.location.search, localStorage.getItem("revora-language"), navigator.languages);
  });
  const [overrides, setOverrides] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem("revora-translation-overrides") ?? "{}"); } catch { return {}; }
  });

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem("revora-language", language);
  }, [language]);

  useEffect(() => { localStorage.setItem("revora-translation-overrides", JSON.stringify(overrides)); }, [overrides]);

  const value = useMemo(() => ({
    language,
    setLanguage,
    t: (key: TranslationKey) => overrides[`${language}:${key}`] ?? translate(language, key),
    setOverride: (targetLanguage: Language, key: TranslationKey, value: string) => setOverrides(current => ({ ...current, [`${targetLanguage}:${key}`]: value })),
  }), [language, overrides]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
