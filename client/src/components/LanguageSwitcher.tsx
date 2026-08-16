import { Languages } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { languages } from "@/lib/i18n";

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();
  return <div className="inline-flex items-center rounded-lg border border-[#d9e4ec] bg-white p-1 shadow-sm dark:border-[#3a5069] dark:bg-[#17283c]" role="group" aria-label={t("language.label")}>
    <Languages className="ml-1 size-4 text-[#52708c] dark:text-[#d4e7f5]" aria-hidden="true" />
    {languages.map(item => <button key={item} type="button" onClick={() => setLanguage(item)} aria-pressed={language === item} className={`rounded-md px-2 py-1 text-[11px] font-bold transition active:scale-[0.97] ${language === item ? "bg-[#102e52] text-white" : "text-[#52708c] hover:bg-[#f3f8fb] dark:text-[#c9dceb] dark:hover:bg-[#29425d]"}`}>{item.toUpperCase()}</button>)}
  </div>;
}
