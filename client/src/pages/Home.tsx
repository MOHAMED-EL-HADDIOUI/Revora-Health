import { startLogin } from "@/const";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/contexts/LanguageContext";
import { ArrowRight, BadgeCheck, Bot, CheckCircle2, FileCheck2, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import { useLocation } from "wouter";

export default function Home() {
  const [, setLocation] = useLocation();
  const { t } = useLanguage();
  const outcomes = [
    [t("home.outcome1Title"), t("home.outcome1Description")],
    [t("home.outcome2Title"), t("home.outcome2Description")],
    [t("home.outcome3Title"), t("home.outcome3Description")],
  ];
  return (
    <div className="min-h-screen overflow-hidden bg-[#f7f9fc] text-[#10233e]">
      <header className="container flex h-20 items-center justify-between">
        <button className="flex items-center gap-3" onClick={() => setLocation("/")} aria-label="Revora Health">
          <span className="grid size-10 place-items-center rounded-xl bg-[#102e52] shadow-lg shadow-[#173860]/20"><span className="h-4 w-4 rotate-45 rounded-[4px] border-2 border-white" /></span>
          <span className="text-lg font-semibold tracking-[-0.03em]">Revora <span className="font-normal text-[#52708f]">Health</span></span>
          </button>
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          <ThemeToggle />
          <button onClick={() => startLogin()} className="hidden px-4 py-2 text-sm font-medium text-[#334e68] sm:block">{t("home.signIn")}</button>
          <button onClick={() => setLocation("/workspace")} className="rounded-lg bg-[#102e52] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(16,46,82,0.18)] transition hover:bg-[#17446f] active:scale-[0.97]">{t("home.demo")}</button>
        </div>
      </header>

      <main>
        <section className="container relative grid gap-14 pb-24 pt-14 lg:grid-cols-[1fr_0.9fr] lg:items-center lg:pb-32 lg:pt-24">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#c6dbea] bg-white px-3 py-1.5 text-xs font-semibold text-[#28577e] shadow-sm"><Sparkles className="size-3.5" /> {t("home.eyebrow")}</div>
            <h1 className="text-balance text-5xl font-semibold leading-[1.04] tracking-[-0.055em] text-[#10233e] sm:text-6xl">{t("home.title")} <span className="text-[#1b7b79]">{t("home.titleAccent")}</span></h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-[#52677f]">{t("home.intro")}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <button onClick={() => setLocation("/workspace")} className="inline-flex items-center gap-2 rounded-lg bg-[#102e52] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(16,46,82,0.22)] transition hover:-translate-y-0.5 hover:bg-[#17446f] active:scale-[0.97]">{t("home.explore")} <ArrowRight className="size-4" /></button>
              <button onClick={() => startLogin()} className="rounded-lg border border-[#c9d6e3] bg-white px-5 py-3.5 text-sm font-semibold text-[#284560] transition hover:border-[#8baac5] hover:bg-[#fbfdff] active:scale-[0.97]">{t("home.requestDemo")}</button>
            </div>
            <p className="mt-5 flex items-center gap-2 text-xs text-[#71859a]"><ShieldCheck className="size-4 text-[#1b7b79]" /> {t("home.disclaimer")}</p>
          </div>
          <div className="relative mx-auto w-full max-w-[570px]">
            <div className="absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(circle_at_30%_30%,rgba(56,177,169,0.18),transparent_46%),radial-gradient(circle_at_75%_75%,rgba(81,150,199,0.17),transparent_42%)] blur-2xl" />
            <div className="rounded-[26px] border border-[#d8e3ed] bg-white p-4 shadow-[0_26px_70px_rgba(24,52,79,0.16)]">
              <div className="flex items-center justify-between border-b border-[#edf1f5] px-2 pb-3"><div className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-[#eb7773]" /><span className="size-2.5 rounded-full bg-[#edbe6d]" /><span className="size-2.5 rounded-full bg-[#73bfa6]" /></div><span className="rounded-md bg-[#f7e7bd] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#80580a]">{t("home.simulation")}</span></div>
              <div className="grid gap-3 p-3 sm:grid-cols-[1.35fr_0.65fr]">
                <div className="rounded-2xl bg-[#f6f9fb] p-4"><div className="flex items-start justify-between"><div><p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6b8298]">{t("home.case")}</p><h2 className="mt-1 text-base font-semibold">{t("home.denial")}</h2></div><span className="rounded-full bg-[#fff0dd] px-2.5 py-1 text-[10px] font-bold text-[#9b5c10]">{t("home.due24h")}</span></div><div className="mt-5 rounded-xl border border-[#dde8ef] bg-white p-3"><div className="flex items-center gap-2 text-xs font-semibold text-[#29445c]"><Bot className="size-4 text-[#1b7b79]" /> {t("home.assistedAnalysis")}</div><p className="mt-2 text-xs leading-5 text-[#60778d]">{t("home.analysisDescription")}</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#e7eef2]"><div className="h-full w-[82%] rounded-full bg-[#1b7b79]" /></div></div></div>
                <div className="rounded-2xl bg-[#102e52] p-4 text-white"><p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9fc5de]">{t("home.riskIdentified")}</p><p className="mt-3 text-3xl font-semibold tracking-tight">8 420 $</p><p className="mt-1 text-xs text-[#b7d0e1]">{t("home.amountAtRisk")}</p><div className="mt-7 border-t border-white/15 pt-4"><p className="text-xs font-semibold">{t("home.submissionControl")}</p><p className="mt-1 text-[11px] leading-4 text-[#b7d0e1]">{t("home.submissionDescription")}</p></div></div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-[#dde7ef] bg-white"><div className="container grid gap-px py-0 md:grid-cols-3">{outcomes.map(([title, description], index) => <div key={title} className="border-[#e8eef3] px-1 py-9 md:border-r md:px-8 md:last:border-0"><div className="mb-4 grid size-9 place-items-center rounded-lg bg-[#e8f4f2] text-[#1b7b79]">{index === 0 ? <FileCheck2 className="size-4" /> : index === 1 ? <BadgeCheck className="size-4" /> : <LockKeyhole className="size-4" />}</div><h2 className="font-semibold tracking-[-0.02em]">{title}</h2><p className="mt-2 text-sm leading-6 text-[#60758a]">{description}</p></div>)}</div></section>

        <section className="container grid gap-10 py-24 lg:grid-cols-[0.75fr_1fr] lg:items-center"><div><p className="text-sm font-bold uppercase tracking-[0.14em] text-[#1b7b79]">{t("home.operational")}</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">{t("home.trace")}</h2></div><div className="grid gap-3 sm:grid-cols-2">{[t("home.feature1"), t("home.feature2"), t("home.feature3"), t("home.feature4")].map(item => <div key={item} className="flex items-center gap-3 rounded-xl border border-[#dfe8ef] bg-white p-4 text-sm font-medium text-[#36516a] shadow-sm"><CheckCircle2 className="size-4 shrink-0 text-[#1b7b79]" />{item}</div>)}</div></section>
      </main>
      <footer className="border-t border-[#dde7ef] bg-white"><div className="container flex flex-col gap-2 py-7 text-xs text-[#71859a] sm:flex-row sm:justify-between"><p>{t("home.footer")}</p><p>{t("home.noAdvice")}</p></div></footer>
    </div>
  );
}
