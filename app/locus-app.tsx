"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowRight, BarChart3, BookOpen, Brain, CalendarDays, Check, ChevronRight, Clock3, Crosshair, ExternalLink, FileCheck2, Gauge, LayoutDashboard, Lightbulb, ListChecks, LogOut, NotebookPen, Pause, Play, RotateCcw, Search, ShieldCheck, Target, TimerReset, Trophy, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import exams from "@/data/fgv-penal-exams.json";
import exercises from "@/data/exercises.json";
import thesisUnits from "@/data/thesis-units.json";
import taxonomy from "@/data/taxonomy.json";
import { evaluateRubric } from "@/lib/learning.mjs";
import { activeTrack, getStudyTrack, type StudyTrack } from "@/lib/study-track";
import { DailyDashboard, AdaptiveTraining } from "@/components/locus/daily-training";
import { RealSimulator } from "@/components/locus/real-simulator";
import { AdaptiveErrorNotebook, SkillMasteryMap } from "@/components/locus/learning-records";
import { StudyOnboarding, type StudyProfile } from "@/components/locus/onboarding";
import { PoliceComparison, PoliceDashboard, PoliceErrorNotebook, PoliceExamOverview, PoliceKnowledgeMap, PolicePerformance, PoliceReviews, PoliceSession } from "@/components/locus/police-study";
import { CpnuStudy, type CpnuView } from "@/components/locus/cpnu-study";
import { getNewNotice } from "@/data/concursos-2026/notices";
import { OabFirstStudy, type OabFirstView } from "@/components/locus/oab-first-study";
import { AdaptiveStudyPlan, StudyPlanWidget } from "@/components/locus/adaptive-study-plan";
import { FlashcardsArea, FlashcardWidget } from "@/components/locus/flashcards";
import { createClient } from "@/lib/supabase/client";

type View = "today" | "plan" | "flashcards" | "diagnostic" | "train" | "reviews" | "compare" | "mastery" | "radar" | "exam" | "errors" | "performance" | "library" | "simulator";
type Exercise = (typeof exercises)[number];
type Feedback = ReturnType<typeof evaluateRubric> & { category?: string; nextReviewAt?: string; persisted?: boolean };
type ProgressData = {
  mastery: { skillId: string; mastery: number; state: string; nextReviewAt: string }[];
  errors: { id: string; exerciseId: string; category: string; confidence: number; excerpt: string; nextReviewAt: string }[];
  average: number;
};

const nav: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "today", label: "Hoje", icon: LayoutDashboard }, { id: "plan", label: "Plano até a prova", icon: CalendarDays }, { id: "flashcards", label: "Flashcards", icon: Brain }, { id: "train", label: "Treinos", icon: Crosshair },
  { id: "mastery", label: "Mapa de domínio", icon: Target }, { id: "radar", label: "Radar FGV", icon: BarChart3 },
  { id: "errors", label: "Caderno de erros", icon: NotebookPen }, { id: "library", label: "Biblioteca", icon: BookOpen },
];
const policeNav: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "today", label: "Hoje", icon: LayoutDashboard }, { id: "plan", label: "Plano até a prova", icon: CalendarDays }, { id: "flashcards", label: "Flashcards", icon: Brain }, { id: "train", label: "Treino adaptativo", icon: Crosshair },
  { id: "reviews", label: "Revisar hoje", icon: TimerReset }, { id: "mastery", label: "Mapa do edital", icon: Target }, { id: "exam", label: "A prova", icon: FileCheck2 },
  { id: "compare", label: "PF × PRF", icon: BarChart3 },
  { id: "errors", label: "Caderno de erros", icon: NotebookPen }, { id: "performance", label: "Desempenho", icon: Gauge },
];
const cpnuNav: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "today", label: "Estudo de hoje", icon: LayoutDashboard }, { id: "plan", label: "Plano até a prova", icon: CalendarDays }, { id: "flashcards", label: "Flashcards", icon: Brain }, { id: "train", label: "Questões", icon: Crosshair },
  { id: "reviews", label: "Revisões de hoje", icon: TimerReset }, { id: "mastery", label: "Mapa do Bloco", icon: Target },
  { id: "errors", label: "Erros", icon: NotebookPen }, { id: "exam", label: "A prova", icon: FileCheck2 },
  { id: "performance", label: "Domínio", icon: Gauge },
];
const contestNav = cpnuNav.map((item) => item.id === "mastery" ? { ...item, label: "Mapa do edital" } : item);
const oabFirstNav: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "today", label: "Estudo de hoje", icon: LayoutDashboard }, { id: "plan", label: "Plano até a prova", icon: CalendarDays }, { id: "flashcards", label: "Flashcards", icon: Brain }, { id: "train", label: "Questões", icon: Crosshair },
  { id: "reviews", label: "Cards de revisão", icon: TimerReset }, { id: "mastery", label: "Disciplinas", icon: Target },
  { id: "errors", label: "Caderno de erros", icon: NotebookPen }, { id: "performance", label: "Desempenho", icon: Gauge },
  { id: "exam", label: "A prova", icon: FileCheck2 }, { id: "simulator", label: "Simulado · 80", icon: ListChecks },
];
const kindLabels: Record<string, string> = { piece_identification: "Identificação de peça", thesis_hunt: "Caça à tese", complete_foundation: "Fundamentação", fact_to_thesis: "Fato → tese", piece_structure: "Estrutura de peça", thesis_writing: "Redação de tese", discursive: "Questão discursiva" };
const pieceFrequency = Object.entries(exams.reduce<Record<string, number>>((acc, exam) => { const key = exam.piece_type.includes("Apelação no") ? "Apelação" : exam.piece_type.replace("Alegações finais por ", ""); acc[key] = (acc[key] ?? 0) + 1; return acc; }, {})).sort((a, b) => b[1] - a[1]);


function useWebMCP(setView: (view: View) => void, objective: boolean) {
  useEffect(() => {
    const context = (navigator as Navigator & { modelContext?: { registerTool?: (tool: unknown) => void; unregisterTool?: (name: string) => void } }).modelContext;
    if (!context?.registerTool) return;
    context.registerTool({ name: "start_daily_training", description: "Abre a sessão adaptativa de treino jurídico do dia.", inputSchema: { type: "object", properties: {} }, execute: async () => { setView("train"); return { content: [{ type: "text", text: "Sessão diária aberta." }] }; } });
    context.registerTool({
      name: "get_mastery_summary",
      description: "Consulta o domínio observado na trilha ativa.",
      annotations: { readOnlyHint: true },
      inputSchema: { type: "object", properties: {} },
      execute: async () => {
        let text = "Ainda não há domínio observado.";
        try {
          const response = await fetch(objective ? "/api/police/overview" : "/api/progress", { cache: "no-store" });
          if (!response.ok) throw new Error();
          const data = await response.json();
          const rows: { name: string; mastery: number | null }[] = objective
            ? data.knowledge.subjects
            : (data as ProgressData).mastery.map((row) => ({ name: taxonomy.skills.find((skill) => skill.id === row.skillId)?.label ?? row.skillId, mastery: row.mastery }));
          const measured = rows.filter((row) => row.mastery !== null);
          if (measured.length) text = measured.map(({ name, mastery }) => `${name}: ${Math.round((mastery ?? 0) * 100)}%`).join(" · ");
        } catch { text = "Não foi possível consultar o domínio agora."; }
        return { content: [{ type: "text", text }] };
      },
    });
    return () => { context.unregisterTool?.("start_daily_training"); context.unregisterTool?.("get_mastery_summary"); };
  }, [setView, objective]);
}

function useProgress() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/progress", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error("progress unavailable");
      const payload = await response.json() as ProgressData;
      if (active) setData(payload);
    }).catch(() => { if (active) setUnavailable(true); });
    return () => { active = false; };
  }, []);
  return { data, unavailable };
}

export default function LocusApp({ accountName }: { accountName: string }) {
  const router = useRouter();
  const [view, setView] = useState<View>("today");
  const [profile, setProfile] = useState<StudyProfile | null>(null);
  const [onboarding, setOnboarding] = useState(false);
  const [policeReviewTopic, setPoliceReviewTopic] = useState<string | null>(null);
  useEffect(() => {
    let mounted = true;
    fetch("/api/profile", { cache: "no-store" }).then((response) => response.ok ? response.json() : null).then((data) => {
      if (!mounted || !data?.profile) return;
      setProfile(data.profile);
      if (!data.profile.onboardingComplete) setOnboarding(true);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);
  const currentTrack = getStudyTrack(profile?.activeTrackId) ?? activeTrack;
  const isPolice = currentTrack.examFamilyId === "public-exams" && currentTrack.stageId === "police" && currentTrack.contentStatus === "complete";
  const isCpnu = currentTrack.id === "public-exams-cpnu-bloco-5";
  const isOabFirst = currentTrack.id === "oab-first-phase";
  const contest = getNewNotice(currentTrack.id);
  useWebMCP(setView, isPolice || isCpnu || isOabFirst || Boolean(contest));
  const startReview = (topicId: string) => { setPoliceReviewTopic(topicId); setView("simulator"); };
  const signOut = async () => { await createClient().auth.signOut(); router.replace("/login"); router.refresh(); };
  return (
    <main className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <Sidebar view={view} setView={setView} track={currentTrack} openOnboarding={() => setOnboarding(true)} />
      <section className="lg:pl-[248px]">
        <Header track={currentTrack} accountName={profile?.name || accountName} openOnboarding={() => setOnboarding(true)} onSignOut={signOut} />
        <MobileNav view={view} setView={setView} police={isPolice} cpnu={isCpnu} contest={Boolean(contest)} oabFirst={isOabFirst} />
        <div className="mx-auto max-w-[1420px] px-4 py-6 sm:px-8 lg:px-10 lg:py-9">
          {view === "today" && <StudyPlanWidget key={currentTrack.id} setView={setView} />}
          {view === "today" && <FlashcardWidget key={`flashcards:${currentTrack.id}`} setView={setView} />}
          {view === "flashcards" ? <FlashcardsArea key={currentTrack.id} /> : view === "plan" ? <AdaptiveStudyPlan key={currentTrack.id} setView={setView} /> : isOabFirst ? (
            <OabFirstStudy view={view as OabFirstView} setView={setView} minutes={profile?.dailyMinutes ?? 30} />
          ) : isCpnu || contest ? (
            <CpnuStudy key={currentTrack.id} contest={contest} view={view as CpnuView} setView={setView} minutes={profile?.dailyMinutes ?? 30} reviewTopic={policeReviewTopic} startReview={startReview} />
          ) : isPolice ? <>
            {view === "today" && <PoliceDashboard setView={setView} minutes={profile?.dailyMinutes ?? 30} startReview={startReview} />}
            {view === "diagnostic" && <PoliceSession mode="diagnostic" setView={setView} minutes={profile?.dailyMinutes ?? 30} />}
            {view === "train" && <PoliceSession mode="daily" setView={setView} minutes={profile?.dailyMinutes ?? 30} />}
            {view === "reviews" && <PoliceReviews setView={setView} startReview={startReview} />}
            {view === "compare" && <PoliceComparison />}
            {view === "mastery" && <PoliceKnowledgeMap />}
            {view === "exam" && <PoliceExamOverview />}
            {view === "errors" && <PoliceErrorNotebook setView={setView} />}
            {view === "performance" && <PolicePerformance />}
            {view === "simulator" && <PoliceSession mode="review" topicId={policeReviewTopic} setView={setView} minutes={10} />}
          </> : <>
            {view === "today" && <DailyDashboard setView={setView} minutes={profile?.dailyMinutes ?? 30} />}
            {view === "train" && <AdaptiveTraining setView={setView} />}
            {view === "mastery" && <SkillMasteryMap />}
            {view === "radar" && <Radar />}
            {view === "errors" && <AdaptiveErrorNotebook setView={setView} />}
            {view === "library" && <Library />}
            {view === "simulator" && <RealSimulator />}
          </>}
        </div>
      </section>
      {onboarding && <StudyOnboarding initialProfile={profile} onClose={() => setOnboarding(false)} onComplete={(nextProfile, track) => { setProfile(nextProfile); setOnboarding(false); setPoliceReviewTopic(null); setView(((track.examFamilyId === "public-exams" && ["police", "cpnu", "municipal", "courts"].includes(track.stageId))) && track.contentStatus === "complete" ? "diagnostic" : "today"); }} />}
    </main>
  );
}

function Sidebar({ view, setView, track, openOnboarding }: { view: View; setView: (view: View) => void; track: StudyTrack; openOnboarding: () => void }) {
  const isPolice = track.examFamilyId === "public-exams" && track.stageId === "police" && track.contentStatus === "complete"; const isCpnu = track.id === "public-exams-cpnu-bloco-5"; const isOabFirst = track.id === "oab-first-phase"; const contest = Boolean(getNewNotice(track.id)); const items = isOabFirst ? oabFirstNav : contest ? contestNav : isCpnu ? cpnuNav : isPolice ? policeNav : nav;
  return <aside className="fixed inset-y-0 left-0 z-20 hidden w-[248px] overflow-y-auto border-r bg-white px-5 py-6 lg:flex lg:flex-col"><button onClick={() => setView("today")} className="flex items-center gap-3 px-2 text-left"><span className="grid size-9 place-items-center rounded-xl bg-[var(--navy)] text-white"><Target className="size-[18px]" /></span><span><span className="font-display block text-lg font-semibold tracking-[-0.03em]">Locus</span><span className="block text-xs font-medium text-[var(--muted-ink)]">Estudo adaptativo</span></span></button><button onClick={openOnboarding} className="mt-6 rounded-2xl border bg-[var(--mist)] p-4 text-left transition hover:border-[var(--blue)]"><span className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[.12em] text-[var(--muted-ink)]"><span>Objetivo ativo</span><span>Alterar</span></span><span className="mt-2 block text-sm font-bold">{track.examFamilyLabel} · {track.stageLabel}</span><span className="mt-1 block text-xs text-[var(--muted-ink)]">{track.specializationLabel}</span></button><nav className="mt-5 space-y-1 text-sm font-medium">{items.map((item) => <button key={item.id} onClick={() => setView(item.id)} className={`nav-item w-full ${view === item.id ? "nav-item-active" : ""}`}><item.icon />{item.label}</button>)}</nav><button onClick={() => setView(isPolice || isCpnu || isOabFirst || contest ? "train" : "simulator")} className="mt-4 flex items-center gap-3 rounded-xl bg-[var(--navy)] px-4 py-3 text-sm font-semibold text-white"><TimerReset className="size-4" />{isOabFirst ? "Questões da 1ª fase" : isCpnu || contest ? "Questões recomendadas" : isPolice ? "Treino de 20 questões" : "Treino longo no papel"}</button></aside>;
}

function Header({ track, accountName, openOnboarding, onSignOut }: { track: StudyTrack; accountName: string; openOnboarding: () => void; onSignOut: () => void }) {
  const now = new Date(); const hour = now.getHours(); const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  return <header className="sticky top-0 z-10 flex h-[72px] items-center justify-between border-b bg-[rgba(245,247,248,.9)] px-4 backdrop-blur-xl sm:px-8 lg:px-10"><div className="min-w-0"><p className="truncate text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted-ink)]">{now.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}</p><p className="mt-0.5 truncate text-sm font-semibold">{greeting}, {accountName}</p></div><div className="ml-2 flex shrink-0 items-center gap-2 sm:gap-3"><Badge variant="outline" className="hidden bg-white lg:flex">{track.shortLabel}</Badge><Button onClick={openOnboarding} variant="outline" className="rounded-xl bg-white px-2 sm:px-4">Objetivo e rotina</Button><button type="button" onClick={onSignOut} className="flex items-center gap-1 rounded-xl border bg-white px-3 py-2 text-xs font-semibold" aria-label="Sair da conta"><LogOut className="size-4" /><span className="hidden sm:inline">Sair</span></button><div className="grid size-9 place-items-center rounded-full bg-[var(--navy)] text-sm font-bold text-white">{accountName.slice(0, 2).toUpperCase()}</div></div></header>;
}
function MobileNav({ view, setView, police, cpnu, contest, oabFirst }: { view: View; setView: (view: View) => void; police: boolean; cpnu: boolean; contest: boolean; oabFirst: boolean }) { const items = oabFirst ? oabFirstNav : contest ? contestNav : cpnu ? cpnuNav : police ? policeNav : [...nav, { id: "simulator" as const, label: "Treino longo", icon: TimerReset }]; return <div className="flex gap-2 overflow-x-auto border-b bg-white px-4 py-3 lg:hidden">{items.map((item) => <button key={item.id} onClick={() => setView(item.id)} className={`whitespace-nowrap rounded-full px-3 py-2 text-xs font-semibold ${view === item.id ? "bg-[var(--navy)] text-white" : "bg-[var(--mist)]"}`}>{item.label}</button>)}</div>; }
function PageTitle({ eyebrow, title, copy, action }: { eyebrow: string; title: string; copy: string; action?: React.ReactNode }) { return <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">{eyebrow}</p><h1 className="font-display mt-2 text-[clamp(2rem,4vw,3.2rem)] font-semibold leading-[1.02] tracking-[-0.055em]">{title}</h1><p className="mt-3 max-w-2xl text-base leading-7 text-[var(--muted-ink)]">{copy}</p></div>{action}</div>; }

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function LegacyDashboard({ setView }: { setView: (view: View) => void }) {
  const session = [["Identificação de peça", "2 casos", "6 min"], ["Teses rápidas", "4 recuperações", "8 min"], ["Estrutura de peça", "1 esqueleto", "7 min"], ["Revisões de erros", "3 pendências", "6 min"]];
  return <><PageTitle eyebrow="Plano adaptado hoje" title="O que treinar hoje" copy="Sua sessão prioriza erros recentes de alta confiança e os fundamentos que mais custaram pontos." action={<Button onClick={() => setView("train")} variant="outline" className="rounded-xl bg-white">Tenho 10 minutos</Button>} /><div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(340px,.75fr)]"><section className="focus-card relative overflow-hidden rounded-[28px] bg-[var(--navy)] p-6 text-white shadow-[0_18px_60px_rgba(15,32,57,.18)] sm:p-8"><div className="relative z-[1] flex min-h-[350px] flex-col"><div className="flex items-center justify-between"><div className="flex items-center gap-2 text-sm font-semibold text-white/70"><Clock3 className="size-4" />Revisão de hoje · 27 min</div><Badge className="border-0 bg-white/10 text-white">11 atividades</Badge></div><div className="mt-8 grid flex-1 gap-3 sm:grid-cols-2">{session.map(([name, count, time], index) => <div key={name} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.055] p-4"><span className="grid size-9 place-items-center rounded-xl bg-white/10 font-display text-sm font-semibold">{String(index + 1).padStart(2, "0")}</span><div className="min-w-0 flex-1"><p className="font-semibold">{name}</p><p className="mt-1 text-xs text-white/55">{count}</p></div><span className="text-xs font-semibold text-white/50">{time}</span></div>)}</div><div className="mt-7 flex flex-wrap items-center gap-4"><Button onClick={() => setView("train")} className="h-12 rounded-xl bg-[var(--acid)] px-6 font-bold text-[var(--navy)] hover:bg-[#c9f277]"><Play className="mr-1 size-4 fill-current" />Começar treino</Button><p className="text-xs text-white/50">Espaçamento + interleaving · recalculado a cada resposta</p></div></div></section><section className="rounded-[28px] border bg-white p-6 sm:p-7"><div className="flex items-start justify-between"><div><p className="eyebrow">Preparação geral</p><p className="font-display mt-2 text-5xl font-semibold tracking-[-0.06em]">68<span className="text-2xl text-[var(--muted-ink)]">%</span></p></div><div className="grid size-11 place-items-center rounded-2xl bg-[var(--acid-soft)]"><Trophy className="size-5" /></div></div><div className="mt-7 space-y-5">{[["Peças",76],["Teses",64],["Fundamentação",58],["Pedidos",71]].map(([label, value]) => <div key={String(label)}><div className="mb-2 flex justify-between text-sm"><span className="font-medium">{label}</span><span className="font-semibold">{value}%</span></div><Progress value={Number(value)} className="h-2" /></div>)}</div><div className="mt-7 rounded-2xl bg-[var(--mist)] p-4"><p className="eyebrow">Maior oportunidade</p><p className="mt-2 font-semibold">Fundamentar a consequência jurídica</p><p className="mt-1 text-sm leading-6 text-[var(--muted-ink)]">Você identifica a tese, mas omite o efeito no pedido em 3 de 5 respostas.</p></div></section></div><div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_.85fr]"><section className="rounded-[24px] border bg-white p-6 sm:p-7"><div className="flex items-center justify-between"><div><p className="eyebrow">Radar FGV</p><h2 className="font-display mt-1 text-2xl font-semibold">Recorrência × domínio</h2></div><Button onClick={() => setView("radar")} variant="ghost" className="text-[var(--blue)]">Ver radar <ChevronRight className="size-4" /></Button></div><div className="mt-5 space-y-2">{pieceFrequency.slice(0,4).map(([piece, count], index) => <div key={piece} className="grid grid-cols-[1fr_80px_100px] items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-[var(--mist)]"><span className="text-sm font-semibold">{piece}</span><span className="text-xs text-[var(--muted-ink)]">{count}/20</span><Progress value={[58,47,82,49][index]} className="h-1.5" /></div>)}</div><p className="mt-4 border-t pt-4 text-xs leading-5 text-[var(--muted-ink)]">Frequência histórica não é previsão. A prioridade combina recorrência, retenção e desempenho individual.</p></section><section className="rounded-[24px] border bg-white p-6 sm:p-7"><p className="eyebrow">Continuar de onde parou</p><div className="mt-5 rounded-2xl border p-5"><div className="flex justify-between"><Badge className="bg-[var(--orange-soft)] text-[var(--orange-deep)]">Erro de alta confiança</Badge><span className="text-xs text-[var(--muted-ink)]">há 2 dias</span></div><h3 className="font-display mt-4 text-xl font-semibold">Tentativa ou desistência voluntária?</h3><p className="mt-2 text-sm leading-6 text-[var(--muted-ink)]">A diferença decisiva estava na possibilidade de continuar a execução.</p><Button onClick={() => setView("train")} variant="outline" className="mt-5 w-full rounded-xl">Refazer agora <ChevronRight className="ml-auto size-4" /></Button></div></section></div></>;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function LegacyTraining() {
  const [index, setIndex] = useState(0), [answer, setAnswer] = useState(""), [confidence, setConfidence] = useState(3), [hint, setHint] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null), [saving, setSaving] = useState(false);
  const started = useRef(0); const exercise = exercises[index] as Exercise;
  useEffect(() => { started.current = Date.now(); }, []);
  const choose = (value: string) => { setAnswer(value); setFeedback(null); };
  async function submit() { if (!answer.trim()) return; setSaving(true); const local = evaluateRubric(answer, exercise.rubric, exercise.answer); try { const response = await fetch("/api/attempts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ exerciseId: exercise.id, answer, confidence, durationSeconds: Math.round((Date.now() - (started.current || Date.now())) / 1000) }) }); if (!response.ok) throw new Error("persistência indisponível"); const data = await response.json(); setFeedback({ ...data.evaluation, category: data.category, nextReviewAt: data.schedule.nextReviewAt, persisted: true }); } catch { setFeedback({ ...local, persisted: false }); } finally { setSaving(false); } }
  function next() { setIndex((index + 1) % exercises.length); setAnswer(""); setFeedback(null); setHint(0); started.current = Date.now(); }
  return <><PageTitle eyebrow={`Sessão adaptativa · ${index + 1}/${exercises.length}`} title={kindLabels[exercise.kind] ?? "Treino"} copy="Recupere da memória antes de consultar pistas. A correção separa tese, aplicação, fundamento e consequência." /><div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]"><section className="rounded-[28px] border bg-white p-6 sm:p-8"><div className="flex flex-wrap items-center justify-between gap-3"><Badge variant="outline">{exercise.exam_id.replace("oab-", "OAB ").replace("-penal", " · Penal")}</Badge><span className="text-xs font-semibold text-[var(--muted-ink)]">Fonte oficial verificada</span></div><p className="mt-6 text-base leading-7 text-[var(--muted-ink)]">{exercise.prompt}</p><h2 className="font-display mt-4 text-2xl font-semibold tracking-[-0.03em]">{"question" in exercise ? exercise.question : "Escreva a resposta jurídica completa."}</h2>{"options" in exercise && exercise.options ? <div className="mt-6 grid gap-3 sm:grid-cols-2">{exercise.options.map((option) => <button key={option} onClick={() => choose(option)} className={`rounded-2xl border p-4 text-left text-sm font-semibold transition ${answer === option ? "border-[var(--blue)] bg-[var(--blue-soft)] text-[var(--blue)]" : "hover:bg-[var(--mist)]"}`}>{option}</button>)}</div> : <Textarea value={answer} onChange={(event) => choose(event.target.value)} placeholder="Estruture: tese → fato → fundamento → consequência/pedido" className="mt-6 min-h-40 resize-y rounded-2xl" />}{"hints" in exercise && exercise.hints && hint > 0 && <div className="mt-4 rounded-2xl bg-[var(--acid-soft)] p-4 text-sm"><p className="flex items-center gap-2 font-semibold"><Lightbulb className="size-4" />Pista {hint}</p><p className="mt-2 text-[var(--muted-ink)]">{exercise.hints[hint - 1]}</p></div>}<div className="mt-6 flex flex-wrap items-center gap-3"><Button onClick={submit} disabled={!answer.trim() || saving} className="h-11 rounded-xl px-6">{saving ? "Corrigindo…" : "Corrigir pela rubrica"}</Button>{"hints" in exercise && exercise.hints && hint < exercise.hints.length && <Button onClick={() => setHint(hint + 1)} variant="outline" className="h-11 rounded-xl"><Lightbulb className="size-4" />Usar pista</Button>}<a href={exercise.source.source_url} target="_blank" rel="noreferrer" className="ml-auto flex items-center gap-1 text-xs font-semibold text-[var(--blue)]">Padrão FGV, p. {exercise.source.page}<ExternalLink className="size-3" /></a></div>{feedback && <LegacyFeedbackPanel feedback={feedback} exercise={exercise} onNext={next} />}</section><aside className="space-y-5"><section className="rounded-[24px] border bg-white p-6"><p className="eyebrow">Antes de corrigir</p><h3 className="font-display mt-2 text-xl font-semibold">Quão confiante está?</h3><div className="mt-5 grid grid-cols-5 gap-2">{[1,2,3,4,5].map((value) => <button key={value} onClick={() => setConfidence(value)} className={`grid aspect-square place-items-center rounded-xl text-sm font-bold ${confidence === value ? "bg-[var(--navy)] text-white" : "bg-[var(--mist)]"}`}>{value}</button>)}</div><div className="mt-2 flex justify-between text-[10px] font-semibold uppercase tracking-wide text-[var(--muted-ink)]"><span>Chute</span><span>Certeza</span></div></section><section className="rounded-[24px] bg-[var(--navy)] p-6 text-white"><ShieldCheck className="size-5 text-[var(--acid)]" /><h3 className="mt-4 font-semibold">Sem pegadinha algorítmica</h3><p className="mt-2 text-sm leading-6 text-white/60">A confiança não aumenta sua nota. Ela antecipa a revisão quando uma certeza estiver errada.</p></section></aside></div></>;
}

function LegacyFeedbackPanel({ feedback, exercise, onNext }: { feedback: Feedback; exercise: Exercise; onNext: () => void }) {
  const pct = Math.round(feedback.ratio * 100);
  return <div className="mt-7 border-t pt-7"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="eyebrow">Correção por critérios</p><h3 className="font-display mt-1 text-2xl font-semibold">{pct >= 80 ? "Boa construção" : pct >= 45 ? "Caminho certo, base incompleta" : "Refaça com o mapa da rubrica"}</h3></div><div className={`grid size-16 place-items-center rounded-full text-lg font-bold ${pct >= 80 ? "bg-[var(--acid-soft)]" : "bg-[var(--orange-soft)] text-[var(--orange-deep)]"}`}>{pct}%</div></div><div className="mt-5 grid gap-2">{feedback.criteria.map((item) => <div key={item.criterion} className="flex items-center gap-3 rounded-xl bg-[var(--mist)] px-4 py-3"><span className={`grid size-6 place-items-center rounded-full ${item.met ? "bg-[var(--acid)]" : "bg-white text-[var(--orange-deep)]"}`}>{item.met ? <Check className="size-3" /> : <X className="size-3" />}</span><span className="flex-1 text-sm font-medium">{item.criterion}</span><span className="text-xs font-bold">{item.earned}/{item.possible}</span></div>)}</div><div className="mt-5 rounded-2xl border border-[var(--blue)]/20 bg-[var(--blue-soft)] p-5"><p className="text-xs font-bold uppercase tracking-[.1em] text-[var(--blue)]">Resposta de referência</p><p className="mt-2 text-sm leading-6">{exercise.answer}</p>{"consequence" in exercise && exercise.consequence && <p className="mt-2 text-sm leading-6"><strong>Consequência:</strong> {exercise.consequence}</p>}</div>{!feedback.persisted && <p className="mt-3 flex items-center gap-2 text-xs text-[var(--orange-deep)]"><AlertTriangle className="size-3" />Correção local concluída; a tentativa será persistida quando o banco estiver disponível.</p>}<div className="mt-5 flex justify-end"><Button onClick={onNext} className="rounded-xl">Próxima atividade <ArrowRight className="size-4" /></Button></div></div>;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function Mastery() {
  const { data, unavailable } = useProgress();
  const rows = (data?.mastery ?? []).map((item) => ({
    id: item.skillId,
    name: kindLabels[exercises.find((exercise) => exercise.id === item.skillId)?.kind ?? ""] ?? item.skillId,
    value: Math.round(item.mastery * 100),
    status: item.state,
    next: new Date(item.nextReviewAt).toLocaleDateString("pt-BR"),
  }));
  return <><PageTitle eyebrow="Mapa de domínio" title="Saiba o que você realmente reteve" copy="Domínio é estimado por recuperação recente, estabilidade e qualidade da fundamentação — não por aulas assistidas." /><div className="grid gap-5 lg:grid-cols-[1fr_360px]"><section className="rounded-[28px] border bg-white p-6 sm:p-8">{rows.length ? <div className="space-y-3">{rows.map((item) => <div key={item.id} className="grid gap-3 rounded-2xl border p-4 sm:grid-cols-[210px_1fr_80px] sm:items-center"><div><p className="text-sm font-semibold">{item.name}</p><p className="mt-1 text-xs capitalize text-[var(--muted-ink)]">{item.status} · rev. {item.next}</p></div><Progress value={item.value} className="h-2.5" /><span className="text-right font-display text-xl font-semibold">{item.value}%</span></div>)}</div> : <div className="grid min-h-64 place-items-center rounded-2xl bg-[var(--mist)] p-8 text-center"><div><Target className="mx-auto size-8 text-[var(--blue)]" /><h2 className="font-display mt-4 text-2xl font-semibold">Seu mapa nasce da prática</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted-ink)]">Conclua o diagnóstico ou uma atividade. Cada competência aparecerá aqui com domínio e próxima revisão reais.</p>{unavailable && <p className="mt-3 text-xs text-[var(--orange-deep)]">O histórico está temporariamente indisponível.</p>}</div></div>}</section><aside className="space-y-5"><section className="rounded-[24px] bg-[var(--navy)] p-6 text-white"><p className="text-xs font-bold uppercase tracking-[.12em] text-white/50">Regra adaptativa</p><p className="font-display mt-3 text-2xl font-semibold">Baixo domínio + alta recorrência = prioridade</p><p className="mt-3 text-sm leading-6 text-white/60">Itens dominados saem do caminho. Erros confiantes retornam em horas, não semanas.</p></section><section className="rounded-[24px] border bg-white p-6"><p className="eyebrow">Domínio médio observado</p><p className="font-display mt-3 text-4xl font-semibold">{Math.round((data?.average ?? 0) * 100)}%</p><p className="mt-2 text-sm text-[var(--muted-ink)]">Calculado apenas a partir de tentativas persistidas.</p></section></aside></div></>;
}

function Radar() {
  const [windowSize, setWindowSize] = useState<5 | 10 | 20>(20); const sample = exams.slice(0, windowSize);
  const rows = useMemo(() => Object.entries(sample.reduce<Record<string, number>>((acc, exam) => { const key = exam.piece_type.includes("Apelação no") ? "Apelação" : exam.piece_type.replace("Alegações finais por ", ""); acc[key] = (acc[key] ?? 0) + 1; return acc; }, {})).sort((a,b) => b[1]-a[1]), [sample]);
  return <><PageTitle eyebrow="Radar FGV" title="Padrões observados, sem adivinhação" copy="Explore frequência de peças na amostra oficial e use isso como uma variável — nunca como promessa do que cairá." action={<div className="flex rounded-xl border bg-white p-1">{([5,10,20] as const).map((value) => <button key={value} onClick={() => setWindowSize(value)} className={`rounded-lg px-3 py-2 text-xs font-bold ${windowSize === value ? "bg-[var(--navy)] text-white" : ""}`}>{value} exames</button>)}</div>} /><div className="grid gap-5 lg:grid-cols-[1fr_380px]"><section className="rounded-[28px] border bg-white p-6 sm:p-8"><div className="space-y-5">{rows.map(([piece, count]) => <div key={piece}><div className="mb-2 flex justify-between"><span className="text-sm font-semibold">{piece}</span><span className="text-sm font-bold">{count} <span className="font-normal text-[var(--muted-ink)]">/ {windowSize}</span></span></div><div className="h-3 overflow-hidden rounded-full bg-[var(--mist)]"><div className="h-full rounded-full bg-[var(--blue)]" style={{ width: `${count / windowSize * 100}%` }} /></div></div>)}</div></section><aside className="space-y-5"><section className="rounded-[24px] border bg-white p-6"><p className="eyebrow">Leitura editorial</p><p className="font-display mt-2 text-3xl font-semibold">{rows[0]?.[1] ?? 0}/{windowSize}</p><p className="mt-2 text-sm leading-6 text-[var(--muted-ink)]">A apelação é a peça mais recorrente desta janela. Ainda assim, dominar somente essa peça cobre mal o espaço de decisão.</p></section><section className="rounded-[24px] bg-[var(--orange-soft)] p-6"><AlertTriangle className="size-5 text-[var(--orange-deep)]" /><p className="mt-3 text-sm font-semibold">Não é previsão de prova</p><p className="mt-2 text-sm leading-6 text-[var(--orange-deep)]">Amostra limitada aos 20 padrões oficiais mais recentes concluídos, do XXVII ao 46º.</p></section></aside></div></>;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function ErrorNotebook({ setView }: { setView: (view: View) => void }) {
  const { data, unavailable } = useProgress();
  const errors = data?.errors ?? [];
  return <><PageTitle eyebrow="Caderno de erros" title="Seus melhores dados de estudo" copy="Cada erro guarda o raciocínio, a confiança e a próxima revisão. O objetivo é corrigir o modelo mental, não colecionar falhas." />{errors.length ? <div className="grid gap-4">{errors.map((error) => { const activity = exercises.find((item) => item.id === error.exerciseId); return <section key={error.id} className="grid gap-4 rounded-[22px] border bg-white p-5 md:grid-cols-[1fr_110px_110px_auto] md:items-center"><div><div className="flex items-center gap-2"><Badge variant="outline">{error.category.replaceAll("-", " ")}</Badge>{error.confidence >= 4 && <Badge className="bg-[var(--orange-soft)] text-[var(--orange-deep)]">Alta confiança</Badge>}</div><h3 className="mt-3 font-display text-xl font-semibold">{activity ? kindLabels[activity.kind] : error.exerciseId}</h3><p className="mt-1 line-clamp-2 text-sm text-[var(--muted-ink)]">Sua resposta: {error.excerpt}</p></div><div><p className="eyebrow">Confiança</p><p className="mt-1 font-semibold">{error.confidence}/5</p></div><div><p className="eyebrow">Revisão</p><p className="mt-1 font-semibold">{new Date(error.nextReviewAt).toLocaleDateString("pt-BR")}</p></div><Button onClick={() => setView("train")} variant="outline" className="rounded-xl">Refazer</Button></section>; })}</div> : <div className="grid min-h-64 place-items-center rounded-[28px] border bg-white p-8 text-center"><div><Check className="mx-auto size-8 text-[var(--blue)]" /><h2 className="font-display mt-4 text-2xl font-semibold">Nenhum erro pendente</h2><p className="mt-2 text-sm text-[var(--muted-ink)]">Erros abaixo de 80% aparecerão aqui automaticamente.</p>{unavailable && <p className="mt-3 text-xs text-[var(--orange-deep)]">O histórico está temporariamente indisponível.</p>}</div></div>}</>;
}

function Library() {
  const [tab, setTab] = useState<"pieces" | "theses" | "exams">("pieces"), [query, setQuery] = useState("");
  const pieceCards = pieceFrequency.map(([name, count]) => ({ name, detail: `${count} ocorrência${count > 1 ? "s" : ""} em 20 exames`, tag: "Peça" }));
  const thesisCards = thesisUnits.units.map((item) => ({ name: item.name, detail: String(item.concept), tag: item.review_status === "curated" ? "Tese curada" : "Tese rastreada" }));
  const examCards = exams.map((item) => ({ name: item.exam_label, detail: `${item.piece_type} · ${new Date(`${item.exam_date}T12:00:00`).toLocaleDateString("pt-BR")}`, tag: "FGV", url: item.source_url }));
  const cards: { name: string; detail: string; tag: string; url?: string }[] = (tab === "pieces" ? pieceCards : tab === "theses" ? thesisCards : examCards).filter((item) => `${item.name} ${item.detail}`.toLowerCase().includes(query.toLowerCase()));
  return <><PageTitle eyebrow="Biblioteca" title="Consulta curta, prática longa" copy="Peças, teses e provas rastreadas até o padrão definitivo da FGV. Use a biblioteca depois da tentativa, não antes." /><div className="rounded-[28px] border bg-white p-5 sm:p-7"><div className="flex flex-wrap gap-3"><div className="flex rounded-xl bg-[var(--mist)] p-1">{([["pieces","Peças"],["theses","Teses"],["exams","Exames"]] as const).map(([id,label]) => <button key={id} onClick={() => setTab(id)} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === id ? "bg-white shadow-sm" : "text-[var(--muted-ink)]"}`}>{label}</button>)}</div><div className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--muted-ink)]" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar peça, tese ou exame" className="h-11 rounded-xl pl-9" /></div></div><div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{cards.map((item) => <article key={item.name} className="rounded-2xl border p-5"><div className="flex items-start justify-between gap-3"><Badge variant="outline">{item.tag}</Badge>{"url" in item && item.url && <a href={item.url} target="_blank" rel="noreferrer" aria-label="Abrir fonte oficial"><ExternalLink className="size-4 text-[var(--blue)]" /></a>}</div><h3 className="mt-4 font-display text-xl font-semibold">{item.name}</h3><p className="mt-2 line-clamp-3 text-sm leading-6 text-[var(--muted-ink)]">{item.detail}</p></article>)}</div></div></>;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function LegacySimulator() {
  const [running, setRunning] = useState(false), [seconds, setSeconds] = useState(5 * 60 * 60), [answers, setAnswers] = useState(["", "", "", "", ""]);
  useEffect(() => { if (!running || seconds <= 0) return; const timer = window.setInterval(() => setSeconds((value) => value - 1), 1000); return () => window.clearInterval(timer); }, [running, seconds]);
  const time = `${String(Math.floor(seconds / 3600)).padStart(2,"0")}:${String(Math.floor(seconds % 3600 / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`;
  return <><PageTitle eyebrow="Simulado completo" title="Cinco horas, uma peça, quatro questões" copy="Ambiente de prova com cronômetro, rascunho e autoavaliação posterior pelo padrão oficial." action={<Button onClick={() => { setSeconds(5 * 60 * 60); setRunning(false); }} variant="outline" className="rounded-xl"><RotateCcw className="size-4" />Reiniciar</Button>} /><div className="sticky top-[88px] z-[5] mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--navy)] px-5 py-4 text-white shadow-lg"><div className="flex items-center gap-3"><Clock3 className="size-5 text-[var(--acid)]" /><span className="font-mono text-2xl font-bold tracking-wider">{time}</span></div><Button onClick={() => setRunning(!running)} className="bg-white text-[var(--navy)] hover:bg-white/90">{running ? <Pause className="size-4" /> : <Play className="size-4" />}{running ? "Pausar" : "Iniciar"}</Button></div><div className="space-y-5">{["Peça profissional","Questão 1","Questão 2","Questão 3","Questão 4"].map((label,index) => <section key={label} className="rounded-[24px] border bg-white p-6"><div className="flex items-center justify-between"><h2 className="font-display text-xl font-semibold">{label}</h2><span className="text-xs font-semibold text-[var(--muted-ink)]">{index === 0 ? "5,00 pontos" : "1,25 ponto"}</span></div><Textarea value={answers[index]} onChange={(event) => setAnswers(answers.map((value,i) => i === index ? event.target.value : value))} placeholder={index === 0 ? "Endereçamento, cabimento, teses, pedidos e fechamento…" : "Responda objetivamente com tese, aplicação, fundamento e consequência…"} className={`mt-4 rounded-2xl ${index === 0 ? "min-h-72" : "min-h-36"}`} /></section>)}</div><div className="mt-6 flex justify-end"><Button disabled={answers.some((answer) => !answer.trim())} className="h-12 rounded-xl px-7">Encerrar e corrigir <ListChecks className="size-4" /></Button></div></>;
}
