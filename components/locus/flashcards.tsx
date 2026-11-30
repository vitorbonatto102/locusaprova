"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Brain, Check, Clock3, Layers3, NotebookPen, Plus, RefreshCw, RotateCcw, Sparkles, Target, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";

type FlashView = "today" | "flashcards" | "errors";
type Card = {
  id: string; type: string; disciplineId: string; disciplineLabel: string; topicId: string; topicLabel: string; subtopic: string;
  front: string; back: string; explanation: string; reason: string; state: string; authoredByUser?: boolean;
  source: { label: string; url: string; version: string };
};
type FlashData = {
  track: { shortLabel: string };
  mode: string;
  summary: { total: number; due: number; newCards: number; atRisk: number; linkedErrors: number; stable: number };
  facets: { disciplines: { id: string; label: string }[]; topics: { id: string; label: string; disciplineId: string }[] };
  customCount: number;
  cards: Card[];
};

const deckModes = [
  { id: "today", label: "Revisão de hoje", copy: "Vencidos, erros e cartões novos prioritários", icon: Sparkles },
  { id: "customized", label: "Baralho personalizado", copy: "Escolha disciplina e assunto", icon: Layers3 },
  { id: "errors", label: "Revisão dos meus erros", copy: "Modelos mentais que precisam de correção", icon: NotebookPen },
  { id: "risk", label: "Em risco de esquecimento", copy: "Recupere antes que o assunto se perca", icon: Target },
] as const;
const typeLabels: Record<string, string> = { concept: "Conceito", comparison: "Comparação", cloze: "Lei seca com lacuna", rule_exception: "Regra e exceção", microcase: "Microcaso", legal_basis: "Fundamento legal", formula_nonlegal: "Fórmula ou conceito", piece_thesis: "Peça ou tese" };

function useFlashcards(query: string) {
  const [data, setData] = useState<FlashData | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/flashcards?${query}`, { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Flashcards indisponíveis");
      setData(body); setError("");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Flashcards indisponíveis"); }
    finally { setLoading(false); }
  }, [query]);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);
  return { data, loading, error, load };
}

export function FlashcardWidget({ setView }: { setView: (view: FlashView) => void }) {
  const { data, loading } = useFlashcards("mode=all&summary=1");
  if (loading || !data) return null;
  return <section className="mb-5 overflow-hidden rounded-[24px] border bg-white"><div className="grid gap-4 p-5 md:grid-cols-[1fr_auto] md:items-center"><div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--blue-soft)] text-[var(--blue)]"><Brain className="size-5" /></span><div><div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-xl font-semibold">Flashcards inteligentes</h2>{data.summary.due > 0 && <Badge className="bg-[var(--orange-soft)] text-[var(--orange-deep)]">{data.summary.due} para hoje</Badge>}</div><p className="mt-1 text-sm text-[var(--muted-ink)]">{data.summary.linkedErrors ? `${data.summary.linkedErrors} ligados aos seus erros · ` : ""}{data.summary.atRisk} em risco de esquecimento.</p></div></div><div className="flex gap-2"><Button variant="outline" onClick={() => setView("flashcards")}>Ver baralhos</Button><Button onClick={() => setView("flashcards")} className="bg-[var(--navy)]">Revisar agora</Button></div></div></section>;
}

export function FlashcardsArea() {
  const [mode, setMode] = useState("today"), [minutes, setMinutes] = useState(10), [discipline, setDiscipline] = useState(""), [topic, setTopic] = useState("");
  const [index, setIndex] = useState(0), [revealed, setRevealed] = useState(false), [responseText, setResponseText] = useState(""), [busy, setBusy] = useState(false), [sessionRatings, setSessionRatings] = useState<string[]>([]), [creating, setCreating] = useState(false);
  const query = useMemo(() => new URLSearchParams({ mode, minutes: String(minutes), ...(discipline ? { discipline } : {}), ...(topic ? { topic } : {}) }).toString(), [mode, minutes, discipline, topic]);
  const { data, loading, error, load } = useFlashcards(query);
  const card = data?.cards[index];
  const topics = data?.facets.topics.filter((item) => !discipline || item.disciplineId === discipline) ?? [];

  function chooseDeck(nextMode: string, nextMinutes = minutes) {
    setMode(nextMode); setMinutes(nextMinutes); setIndex(0); setRevealed(false); setResponseText(""); setSessionRatings([]);
  }

  async function rate(rating: "wrong" | "hard" | "easy") {
    if (!card || busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/flashcards", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "review", reviewId: `flash:${crypto.randomUUID()}`, cardId: card.id, rating, responseText }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Não foi possível salvar");
      setSessionRatings((values) => [...values, rating]);
      setIndex((value) => value + 1); setRevealed(false); setResponseText("");
    } catch {}
    finally { setBusy(false); }
  }

  const finished = Boolean(data?.cards.length && index >= data.cards.length);
  return <>
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Recuperação ativa</p><h1 className="font-display mt-2 text-[clamp(2.2rem,4vw,3.5rem)] font-semibold leading-none tracking-[-.055em]">Flashcards inteligentes</h1><p className="mt-3 max-w-3xl text-base leading-7 text-[var(--muted-ink)]">Tente lembrar ou escreva sua resposta antes de virar. A autoavaliação agenda revisões, mas pesa menos que uma questão corrigida.</p></div><Button variant="outline" onClick={() => setCreating(true)}><Plus className="size-4" />Criar cartão</Button></header>

    {data && <section className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><Metric label="Para hoje" value={data.summary.due} /><Metric label="Em risco" value={data.summary.atRisk} /><Metric label="Ligados a erros" value={data.summary.linkedErrors} /><Metric label="Consolidados" value={data.summary.stable} /><Metric label="Meus cartões" value={data.customCount} /></section>}

    <section className="grid gap-5 xl:grid-cols-[330px_minmax(0,1fr)]"><aside className="space-y-3"><div className="rounded-[24px] border bg-white p-4"><p className="px-2 text-sm font-bold">Escolha o baralho</p><div className="mt-3 space-y-2">{deckModes.map((deck) => <button key={deck.id} onClick={() => chooseDeck(deck.id)} className={`w-full rounded-2xl p-3 text-left transition ${mode === deck.id ? "bg-[var(--navy)] text-white" : "bg-[var(--mist)] hover:bg-[var(--blue-soft)]"}`}><span className="flex items-center gap-2 text-sm font-bold"><deck.icon className="size-4" />{deck.label}</span><span className={`mt-1 block text-xs leading-5 ${mode === deck.id ? "text-white/60" : "text-[var(--muted-ink)]"}`}>{deck.copy}</span></button>)}</div></div><div className="rounded-[24px] border bg-white p-4"><p className="px-2 text-sm font-bold">Treino rápido</p><div className="mt-3 grid grid-cols-2 gap-2"><Button variant={mode === "quick" && minutes === 5 ? "default" : "outline"} onClick={() => chooseDeck("quick", 5)}><Clock3 className="size-4" />5 min</Button><Button variant={mode === "quick" && minutes === 10 ? "default" : "outline"} onClick={() => chooseDeck("quick", 10)}><Clock3 className="size-4" />10 min</Button></div></div>{mode === "customized" && data && <div className="rounded-[24px] border bg-white p-4"><label className="text-sm font-bold">Disciplina<select value={discipline} onChange={(event) => { setDiscipline(event.target.value); setTopic(""); setIndex(0); }} className="mt-2 w-full rounded-xl border bg-white p-2.5"><option value="">Todas</option>{data.facets.disciplines.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label><label className="mt-4 block text-sm font-bold">Assunto<select value={topic} onChange={(event) => { setTopic(event.target.value); setIndex(0); }} className="mt-2 w-full rounded-xl border bg-white p-2.5"><option value="">Todos</option>{topics.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label></div>}</aside>

      <main className="min-w-0">{loading && !data ? <Loading /> : error ? <Empty title="Flashcards indisponíveis" copy={error} /> : finished ? <SessionResult ratings={sessionRatings} restart={() => { setIndex(0); setSessionRatings([]); void load(); }} /> : card ? <><div className="mb-3 flex items-center justify-between gap-3"><div><p className="text-sm font-semibold">{index + 1} de {data?.cards.length}</p><p className="text-xs text-[var(--muted-ink)]">{card.reason}</p></div><Badge variant="outline">{typeLabels[card.type] ?? card.type}</Badge></div><Progress value={(index + (revealed ? 0.5 : 0)) / Math.max(1, data?.cards.length ?? 1) * 100} className="mb-4 h-2" /><FlipCard card={card} revealed={revealed} /><div className="mt-4 rounded-[20px] border bg-white p-4"><label className="text-sm font-bold">Sua tentativa <span className="font-normal text-[var(--muted-ink)]">(opcional)</span><Textarea value={responseText} disabled={revealed} onChange={(event) => setResponseText(event.target.value)} placeholder="Escreva em poucas palavras antes de revelar…" className="mt-2 min-h-24 resize-none" /></label>{!revealed ? <Button onClick={() => setRevealed(true)} className="mt-3 w-full bg-[var(--navy)]">Revelar resposta</Button> : <div className="mt-4"><p className="text-center text-sm font-bold">Como foi sua recuperação?</p><div className="mt-3 grid gap-2 sm:grid-cols-3"><Button disabled={busy} variant="outline" onClick={() => void rate("wrong")} className="border-red-200 text-red-700"><X className="size-4" />Errei</Button><Button disabled={busy} variant="outline" onClick={() => void rate("hard")} className="border-amber-200 text-amber-800"><RotateCcw className="size-4" />Com dificuldade</Button><Button disabled={busy} onClick={() => void rate("easy")} className="bg-emerald-700"><Check className="size-4" />Facilmente</Button></div></div>}</div></> : <Empty title="Nenhum cartão neste baralho" copy="Troque os filtros ou crie um cartão próprio para este assunto." />}</main></section>
    {creating && <CreateCard data={data} close={() => setCreating(false)} saved={() => { setCreating(false); void load(); }} />}
  </>;
}

function FlipCard({ card, revealed }: { card: Card; revealed: boolean }) {
  return <div className="min-h-[360px] [perspective:1200px]"><div className="relative min-h-[360px] w-full transition-transform duration-500 [transform-style:preserve-3d]" style={{ transform: revealed ? "rotateY(180deg)" : "rotateY(0deg)" }}><article className="absolute inset-0 flex min-h-[360px] flex-col justify-between rounded-[30px] bg-[var(--navy)] p-6 text-white shadow-[0_20px_70px_rgba(15,32,57,.18)] [backface-visibility:hidden] sm:p-9"><div><div className="flex flex-wrap gap-2"><Badge className="border-white/10 bg-white/10 text-white">{card.disciplineLabel}</Badge><Badge className="border-white/10 bg-white/10 text-white">{card.topicLabel}</Badge></div><p className="font-display mt-10 text-[clamp(1.7rem,4vw,2.7rem)] font-semibold leading-[1.15] tracking-[-.04em]">{card.front}</p></div><p className="text-sm text-white/50">Recupere mentalmente antes de virar.</p></article><article className="absolute inset-0 flex min-h-[360px] flex-col justify-between overflow-y-auto rounded-[30px] border bg-white p-6 shadow-[0_20px_70px_rgba(15,32,57,.12)] [backface-visibility:hidden] [transform:rotateY(180deg)] sm:p-9"><div><p className="eyebrow">Resposta</p><p className="font-display mt-5 text-[clamp(1.45rem,3vw,2.1rem)] font-semibold leading-[1.25] tracking-[-.035em]">{card.back}</p><p className="mt-5 text-sm leading-6 text-[var(--muted-ink)]">{card.explanation}</p></div><div className="mt-5 border-t pt-4 text-xs text-[var(--muted-ink)]"><p className="font-bold text-[var(--ink)]">{card.source.label}</p><p className="mt-1">{card.source.version}</p>{card.source.url && <a href={card.source.url} target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold text-[var(--blue)]">Consultar fonte oficial</a>}</div></article></div></div>;
}

function CreateCard({ data, close, saved }: { data: FlashData | null; close: () => void; saved: () => void }) {
  const [form, setForm] = useState({ front: "", back: "", disciplineLabel: "", topicLabel: "", subtopic: "", cardType: "concept", sourceLabel: "", sourceUrl: "" }), [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function submit() { setBusy(true); setError(""); try { const response = await fetch("/api/flashcards", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "create", ...form }) }); const body = await response.json(); if (!response.ok) throw new Error(body.error); saved(); } catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível criar"); } finally { setBusy(false); } }
  return <div className="fixed inset-0 z-50 grid place-items-center bg-[var(--navy)]/55 p-3 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-label="Criar flashcard" className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-white p-5 shadow-2xl sm:p-7"><div className="flex items-start justify-between gap-3"><div><p className="eyebrow">Cartão pessoal</p><h2 className="font-display mt-1 text-2xl font-semibold">Criar flashcard</h2><p className="mt-2 text-sm text-[var(--muted-ink)]">Seu cartão fica apenas na sua conta e no objetivo {data?.track.shortLabel}.</p></div><Button size="icon" variant="ghost" onClick={close} aria-label="Fechar"><X className="size-4" /></Button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold">Disciplina<Input value={form.disciplineLabel} onChange={(event) => setForm({ ...form, disciplineLabel: event.target.value })} className="mt-2" /></label><label className="text-sm font-bold">Assunto<Input value={form.topicLabel} onChange={(event) => setForm({ ...form, topicLabel: event.target.value })} className="mt-2" /></label><label className="text-sm font-bold sm:col-span-2">Subassunto<Input value={form.subtopic} onChange={(event) => setForm({ ...form, subtopic: event.target.value })} className="mt-2" /></label><label className="text-sm font-bold sm:col-span-2">Formato<select value={form.cardType} onChange={(event) => setForm({ ...form, cardType: event.target.value })} className="mt-2 w-full rounded-xl border bg-white p-2.5">{Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="text-sm font-bold sm:col-span-2">Frente<Textarea value={form.front} onChange={(event) => setForm({ ...form, front: event.target.value })} className="mt-2" /></label><label className="text-sm font-bold sm:col-span-2">Verso<Textarea value={form.back} onChange={(event) => setForm({ ...form, back: event.target.value })} className="mt-2 min-h-28" /></label><label className="text-sm font-bold">Fonte ou observação<Input value={form.sourceLabel} onChange={(event) => setForm({ ...form, sourceLabel: event.target.value })} className="mt-2" /></label><label className="text-sm font-bold">Link da fonte<Input type="url" value={form.sourceUrl} onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })} className="mt-2" /></label></div>{error && <p className="mt-3 text-sm font-semibold text-red-700">{error}</p>}<div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={close}>Cancelar</Button><Button disabled={busy || !form.front.trim() || !form.back.trim() || !form.disciplineLabel.trim() || !form.topicLabel.trim()} onClick={() => void submit()}>{busy ? "Salvando…" : "Criar cartão"}</Button></div></section></div>;
}

function SessionResult({ ratings, restart }: { ratings: string[]; restart: () => void }) { const easy = ratings.filter((item) => item === "easy").length, hard = ratings.filter((item) => item === "hard").length, wrong = ratings.filter((item) => item === "wrong").length; return <section className="grid min-h-[520px] place-items-center rounded-[30px] border bg-white p-8 text-center"><div><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[var(--acid-soft)] text-[var(--navy)]"><Brain className="size-7" /></span><h2 className="font-display mt-5 text-3xl font-semibold">Sessão concluída</h2><p className="mt-2 text-sm text-[var(--muted-ink)]">{easy} fáceis · {hard} com dificuldade · {wrong} erros</p><p className="mx-auto mt-4 max-w-md text-sm leading-6">Os cartões difíceis e errados voltarão antes. Acertos fáceis ampliam o intervalo gradualmente.</p><Button onClick={restart} className="mt-6"><RefreshCw className="size-4" />Atualizar baralho</Button></div></section>; }
function Metric({ label, value }: { label: string; value: number }) { return <div className="rounded-2xl border bg-white p-4"><p className="text-xs font-bold uppercase tracking-wide text-[var(--blue)]">{label}</p><p className="font-display mt-2 text-2xl font-semibold">{value}</p></div>; }
function Loading() { return <div className="grid min-h-[520px] place-items-center rounded-[30px] border bg-white"><RefreshCw className="size-6 animate-spin text-[var(--blue)]" /></div>; }
function Empty({ title, copy }: { title: string; copy: string }) { return <div className="grid min-h-[520px] place-items-center rounded-[30px] border bg-white p-8 text-center"><div><Layers3 className="mx-auto size-8 text-[var(--blue)]" /><h2 className="font-display mt-4 text-2xl font-semibold">{title}</h2><p className="mt-2 text-sm text-[var(--muted-ink)]">{copy}</p></div></div>; }
