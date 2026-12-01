"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Gauge, Plus, RefreshCw, Settings2, TimerReset } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import type { StudyTrack } from "@/lib/study-track";

type PlanView = "today" | "plan" | "train" | "reviews" | "mastery" | "simulator" | "flashcards" | "exam";
type Settings = { examDate: string; dailyMinutes: number; availableWeekdays: number[]; preparationLevel: "starting" | "studying" | "advanced" };
type Activity = {
  id: string; activityDate: string; kind: string; title: string; focusLabel: string | null; reason: string;
  estimatedMinutes: number; actualMinutes: number | null; source: string; status: string; note: string | null;
  metadata: { launchView?: PlanView; phase?: string };
};
type Day = { date: string; weekday: number; available: boolean; isPast: boolean; estimatedMinutes: number; phase: { id: string; label: string; remaining: number }; activities: Activity[] };
type PlanData = {
  configured: boolean;
  track: StudyTrack;
  settings?: Settings;
  defaults?: Partial<Settings>;
  days?: Day[];
  horizon?: { examDate: string; totalDays: number; studyDays: number; weeks: number; currentPhase: { id: string; label: string; remaining: number } };
  progress?: { completed: number; total: number; minutesCompleted: number; overdue: number };
  carryover?: number;
  focusPreview?: { id: string; label: string; state: string; reason: string }[];
};

const weekdays = [[1, "Seg"], [2, "Ter"], [3, "Qua"], [4, "Qui"], [5, "Sex"], [6, "Sáb"], [0, "Dom"]] as const;
const kindLabels: Record<string, string> = { new_content: "Conteúdo novo", review: "Revisão", flashcards: "Flashcards", questions: "Questões", simulation: "Simulado", manual_piece: "Fora da plataforma", written_practice: "Prática escrita", external_reference: "Fonte oficial", external_custom: "Atividade externa" };
const kindTone: Record<string, string> = { new_content: "bg-sky-50 text-sky-800", review: "bg-amber-50 text-amber-800", flashcards: "bg-cyan-50 text-cyan-800", questions: "bg-indigo-50 text-indigo-800", simulation: "bg-violet-50 text-violet-800", manual_piece: "bg-emerald-50 text-emerald-800", external_reference: "bg-emerald-50 text-emerald-800", external_custom: "bg-slate-100 text-slate-800" };

function localDate() { return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date()); }
function addDays(key: string, amount: number) { const date = new Date(`${key}T12:00:00-03:00`); date.setDate(date.getDate() + amount); return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(date); }
function displayDate(key: string, options: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" }) { return new Date(`${key}T12:00:00-03:00`).toLocaleDateString("pt-BR", options); }

function usePlan(start?: string) {
  const [data, setData] = useState<PlanData | null>(null), [error, setError] = useState(""), [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/study-plan${start ? `?start=${start}` : ""}`, { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Plano indisponível");
      setData(body); setError("");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Plano indisponível"); }
    finally { setLoading(false); }
  }, [start]);
  useEffect(() => {
    let active = true;
    const query = start ? `?start=${start}` : "";
    fetch(`/api/study-plan${query}`, { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "Plano indisponível");
        if (active) { setData(body); setError(""); }
      })
      .catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : "Plano indisponível"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [start]);
  return { data, error, loading, load };
}

export function StudyPlanWidget({ setView }: { setView: (view: PlanView) => void }) {
  const { data, error, loading } = usePlan();
  if (loading) return <section className="mb-5 animate-pulse rounded-[24px] border bg-white p-5"><div className="h-5 w-48 rounded bg-[var(--mist)]" /></section>;
  if (error || !data) return null;
  if (!data.configured) return <section className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-[var(--navy)] p-5 text-white"><div><p className="text-sm font-semibold text-[var(--acid)]">Plano até a prova</p><p className="mt-1 text-sm text-white/65">Defina sua data e disponibilidade para criar o calendário adaptativo.</p></div><Button onClick={() => setView("plan")} className="bg-[var(--acid)] text-[var(--navy)]">Configurar plano</Button></section>;
  const today = data.days?.find((day) => day.date === localDate());
  const pending = today?.activities.filter((item) => item.status !== "completed") ?? [];
  return <section className="mb-5 rounded-[24px] border bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-4"><div><div className="flex items-center gap-2"><CalendarDays className="size-4 text-[var(--blue)]" /><p className="font-semibold">Plano de hoje</p><Badge variant="outline">{data.horizon?.currentPhase.label}</Badge></div><p className="mt-2 text-sm text-[var(--muted-ink)]">{pending.length ? `${pending.length} atividades · ${pending.reduce((sum, item) => sum + item.estimatedMinutes, 0)} min` : "Dia concluído ou reservado para descanso."}</p></div><Button onClick={() => setView("plan")} variant="outline">Abrir calendário</Button></div>{pending.length > 0 && <div className="mt-4 grid gap-2 md:grid-cols-3">{pending.slice(0, 3).map((item) => <div key={item.id} className="rounded-xl bg-[var(--mist)] p-3"><p className="text-xs font-bold text-[var(--blue)]">{kindLabels[item.kind] ?? item.kind}</p><p className="mt-1 text-sm font-semibold">{item.focusLabel ?? item.title}</p></div>)}</div>}</section>;
}

export function AdaptiveStudyPlan({ setView }: { setView: (view: PlanView) => void }) {
  const [weekStart, setWeekStart] = useState<string | undefined>();
  const { data, error, loading, load } = usePlan(weekStart);
  const [editing, setEditing] = useState(false), [busy, setBusy] = useState(false), [actionError, setActionError] = useState("");
  const [settingsOverride, setSettingsOverride] = useState<Settings | null>(null);
  const [external, setExternal] = useState({ open: false, date: localDate(), title: "", minutes: 30, kind: "external_custom" });
  const source = data?.settings ?? data?.defaults;
  const settings = settingsOverride ?? { examDate: source?.examDate ?? "", dailyMinutes: source?.dailyMinutes ?? 30, availableWeekdays: source?.availableWeekdays ?? [1, 2, 3, 4, 5], preparationLevel: (source?.preparationLevel as Settings["preparationLevel"]) ?? "starting" };
  const setSettings = setSettingsOverride;
  const showEditing = editing || Boolean(data && !data.configured);

  const weekLabel = useMemo(() => data?.days?.length ? `${displayDate(data.days[0].date)} – ${displayDate(data.days[6].date)}` : "", [data]);

  async function saveSettings() {
    setBusy(true); setActionError("");
    try {
      const response = await fetch("/api/study-plan", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(settings) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Não foi possível salvar");
      setEditing(false); setSettingsOverride(null); setWeekStart(undefined); await load();
    } catch (caught) { setActionError(caught instanceof Error ? caught.message : "Não foi possível salvar"); }
    finally { setBusy(false); }
  }

  async function updateActivity(activity: Activity, action: "complete" | "postpone") {
    setBusy(true); setActionError("");
    try {
      const response = await fetch("/api/study-plan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, activityId: activity.id, minutes: activity.estimatedMinutes }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Não foi possível atualizar");
      await load();
    } catch (caught) { setActionError(caught instanceof Error ? caught.message : "Não foi possível atualizar"); }
    finally { setBusy(false); }
  }

  async function addExternal() {
    setBusy(true); setActionError("");
    try {
      const response = await fetch("/api/study-plan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "add_external", ...external }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Não foi possível adicionar");
      setExternal({ open: false, date: localDate(), title: "", minutes: 30, kind: "external_custom" }); await load();
    } catch (caught) { setActionError(caught instanceof Error ? caught.message : "Não foi possível adicionar"); }
    finally { setBusy(false); }
  }

  if (loading && !data) return <section className="grid min-h-[420px] place-items-center rounded-[28px] border bg-white"><RefreshCw className="size-6 animate-spin text-[var(--blue)]" /></section>;
  if (error || !data) return <section className="rounded-[24px] border bg-white p-6 text-red-700">{error || "Plano indisponível"}</section>;
  const progressValue = data.progress?.total ? data.progress.completed / data.progress.total * 100 : 0;
  return <>
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Plano adaptativo até a prova</p><h1 className="font-display mt-2 text-[clamp(2rem,4vw,3.2rem)] font-semibold leading-[1.02] tracking-[-.055em]">Sua semana acompanha seu aprendizado</h1><p className="mt-3 max-w-3xl text-base leading-7 text-[var(--muted-ink)]">O calendário reorganiza conteúdo, questões, revisões e simulados a partir da memória de cada assunto.</p></div><div className="flex gap-2"><Button onClick={() => setExternal((value) => ({ ...value, open: !value.open }))} variant="outline"><Plus className="size-4" />Atividade externa</Button><Button onClick={() => setEditing((value) => !value)} variant="outline"><Settings2 className="size-4" />Disponibilidade</Button></div></div>

    {showEditing && <section className="mb-5 rounded-[24px] border bg-white p-5 sm:p-6"><h2 className="font-display text-xl font-semibold">Configurar plano</h2><div className="mt-5 grid gap-4 lg:grid-cols-3"><label className="text-sm font-semibold">Data da prova<Input type="date" min={localDate()} value={settings.examDate} onChange={(event) => setSettings({ ...settings, examDate: event.target.value })} className="mt-2" /></label><label className="text-sm font-semibold">Minutos por dia<Input type="number" min={10} max={360} value={settings.dailyMinutes} onChange={(event) => setSettings({ ...settings, dailyMinutes: Number(event.target.value) })} className="mt-2" /></label><label className="text-sm font-semibold">Nível<select value={settings.preparationLevel} onChange={(event) => setSettings({ ...settings, preparationLevel: event.target.value as Settings["preparationLevel"] })} className="mt-2 w-full rounded-xl border bg-white p-2.5"><option value="starting">Começando</option><option value="studying">Já estudei parte</option><option value="advanced">Revisão avançada</option></select></label></div><div className="mt-5"><p className="text-sm font-semibold">Dias disponíveis</p><div className="mt-2 flex flex-wrap gap-2">{weekdays.map(([day, label]) => <button key={day} aria-pressed={settings.availableWeekdays.includes(day)} onClick={() => setSettings({ ...settings, availableWeekdays: settings.availableWeekdays.includes(day) ? settings.availableWeekdays.filter((value) => value !== day) : [...settings.availableWeekdays, day].sort() })} className={`rounded-xl px-4 py-2 text-sm font-bold ${settings.availableWeekdays.includes(day) ? "bg-[var(--navy)] text-white" : "bg-[var(--mist)]"}`}>{label}</button>)}</div></div><div className="mt-5 flex items-center gap-3"><Button disabled={busy || !settings.examDate || !settings.availableWeekdays.length} onClick={saveSettings}>{busy ? "Salvando…" : "Salvar e recalcular"}</Button>{data.configured && <Button variant="ghost" onClick={() => { setEditing(false); setSettingsOverride(null); }}>Cancelar</Button>}</div></section>}

    {external.open && <section className="mb-5 rounded-[24px] border bg-[var(--acid-soft)] p-5"><h2 className="font-display text-xl font-semibold">Registrar estudo fora da plataforma</h2><div className="mt-4 grid gap-3 md:grid-cols-4"><Input type="date" value={external.date} onChange={(event) => setExternal({ ...external, date: event.target.value })} /><Input placeholder="Ex.: escrever peça à mão" value={external.title} onChange={(event) => setExternal({ ...external, title: event.target.value })} /><Input type="number" min={5} value={external.minutes} onChange={(event) => setExternal({ ...external, minutes: Number(event.target.value) })} /><select value={external.kind} onChange={(event) => setExternal({ ...external, kind: event.target.value })} className="rounded-xl border bg-white px-3"><option value="external_custom">Estudo externo</option><option value="manual_piece">Peça escrita à mão</option></select></div><Button disabled={busy || !external.title.trim()} onClick={addExternal} className="mt-4">Adicionar ao calendário</Button></section>}

    {data.configured && <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric icon={CalendarDays} label="Até a prova" value={`${data.horizon?.totalDays ?? 0} dias`} detail={`${data.horizon?.studyDays ?? 0} dias disponíveis`} /><Metric icon={Gauge} label="Fase atual" value={data.horizon?.currentPhase.label ?? "—"} detail={`${data.horizon?.currentPhase.remaining ?? 0} dias restantes`} /><Metric icon={CheckCircle2} label="Concluídas" value={`${data.progress?.completed ?? 0}/${data.progress?.total ?? 0}`} detail={`${data.progress?.minutesCompleted ?? 0} min realizados`} /><Metric icon={RefreshCw} label="Reprogramadas" value={String(data.carryover ?? 0)} detail="Pendências entram na próxima janela" /></div><section className="mt-5 rounded-[28px] border bg-white p-4 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="eyebrow">Calendário semanal</p><h2 className="font-display mt-1 text-2xl font-semibold">{weekLabel}</h2></div><div className="flex gap-2"><Button aria-label="Semana anterior" variant="outline" size="icon" onClick={() => setWeekStart(addDays(data.days?.[0].date ?? localDate(), -7))}><ChevronLeft className="size-4" /></Button><Button variant="outline" onClick={() => setWeekStart(undefined)}>Esta semana</Button><Button aria-label="Próxima semana" variant="outline" size="icon" onClick={() => setWeekStart(addDays(data.days?.[0].date ?? localDate(), 7))}><ChevronRight className="size-4" /></Button></div></div><Progress value={progressValue} className="mt-5 h-2" /><div className="mt-5 grid gap-3 lg:grid-cols-7">{data.days?.map((day) => <DayColumn key={day.date} day={day} busy={busy} setView={setView} updateActivity={updateActivity} />)}</div></section><section className="mt-5 grid gap-4 lg:grid-cols-2"><div className="rounded-[24px] border bg-white p-5"><h2 className="font-display text-xl font-semibold">Prioridades atuais</h2><div className="mt-4 space-y-3">{data.focusPreview?.map((focus) => <div key={focus.id} className="rounded-xl bg-[var(--mist)] p-3"><p className="text-sm font-semibold">{focus.label}</p><p className="mt-1 text-xs text-[var(--muted-ink)]">{focus.reason}</p></div>)}</div></div><div className="rounded-[24px] bg-[var(--navy)] p-5 text-white"><TimerReset className="size-5 text-[var(--acid)]" /><h2 className="font-display mt-4 text-2xl font-semibold">O plano se recalcula</h2><p className="mt-3 text-sm leading-6 text-white/65">Respostas, confiança, revisões concluídas e dias perdidos alteram as próximas atividades. Mudar sua disponibilidade preserva todo o histórico.</p></div></section></>}
    {actionError && <p className="mt-4 text-sm font-semibold text-red-700">{actionError}</p>}
  </>;
}

function DayColumn({ day, busy, setView, updateActivity }: { day: Day; busy: boolean; setView: (view: PlanView) => void; updateActivity: (activity: Activity, action: "complete" | "postpone") => void }) {
  const isToday = day.date === localDate();
  return <article className={`min-w-0 rounded-2xl border p-3 ${isToday ? "border-[var(--blue)] bg-[var(--blue-soft)]/40" : "bg-[var(--mist)]/50"}`}><div className="flex items-center justify-between gap-2"><div><p className="text-xs font-bold uppercase text-[var(--muted-ink)]">{new Date(`${day.date}T12:00:00-03:00`).toLocaleDateString("pt-BR", { weekday: "short" })}</p><p className="font-display text-xl font-semibold">{displayDate(day.date, { day: "2-digit" })}</p></div>{isToday && <Badge>Hoje</Badge>}</div><p className="mt-2 text-[11px] text-[var(--muted-ink)]">{day.phase.label}</p><div className="mt-3 space-y-2">{day.activities.map((activity) => <div key={activity.id} className={`rounded-xl border bg-white p-3 ${activity.status === "completed" ? "opacity-60" : ""}`}><Badge className={kindTone[activity.kind] ?? "bg-slate-100 text-slate-800"}>{kindLabels[activity.kind] ?? activity.kind}</Badge><p className="mt-2 text-sm font-semibold leading-5">{activity.focusLabel ?? activity.title}</p><p className="mt-1 text-xs text-[var(--muted-ink)]">{activity.estimatedMinutes} min · {activity.reason}</p>{activity.status === "completed" ? <p className="mt-2 flex items-center gap-1 text-xs font-bold text-emerald-700"><CheckCircle2 className="size-3" />Concluída</p> : <div className="mt-3 flex flex-wrap gap-1">{activity.metadata.launchView && <button onClick={() => setView(activity.metadata.launchView!)} className="rounded-lg bg-[var(--navy)] px-2 py-1.5 text-xs font-bold text-white">Abrir</button>}<button disabled={busy} onClick={() => void updateActivity(activity, "complete")} className="rounded-lg bg-emerald-50 px-2 py-1.5 text-xs font-bold text-emerald-800">Concluir</button><button disabled={busy} onClick={() => void updateActivity(activity, "postpone")} className="rounded-lg px-2 py-1.5 text-xs font-semibold text-[var(--muted-ink)]">Adiar</button></div>}</div>)}{day.available && !day.isPast && !day.activities.length && <p className="rounded-xl border border-dashed p-3 text-xs text-[var(--muted-ink)]">Sem atividade planejada.</p>}{!day.available && <p className="py-4 text-center text-xs text-[var(--muted-ink)]">Descanso</p>}</div></article>;
}

function Metric({ icon: Icon, label, value, detail }: { icon: typeof Clock3; label: string; value: string; detail: string }) {
  return <section className="rounded-[22px] border bg-white p-5"><div className="flex items-center gap-2 text-[var(--blue)]"><Icon className="size-4" /><p className="text-xs font-bold uppercase tracking-wide">{label}</p></div><p className="font-display mt-3 text-2xl font-semibold">{value}</p><p className="mt-1 text-xs text-[var(--muted-ink)]">{detail}</p></section>;
}
