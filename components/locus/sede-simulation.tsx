"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { scorePaper } from "@/lib/sede-simulation";

type Sheet = { version: number; date: string; result: ReturnType<typeof scorePaper> };
type Data = {
  storageKey: string;
  papers: { id: string; statement: string; options: Record<string,string> }[][];
  history: Sheet[];
};
type Run = { version: number; runId: string; start: number; index: number; answers: (string | null)[] };
const url = "/api/sede-nova/simulations";
const remaining = (run: Run) => Math.min(10800, Math.max(0, 10800 - Math.floor((Date.now() - run.start) / 1000)));

export function SedeSimulation() {
  const [data, setData] = useState<Data>();
  const [run, setRun] = useState<Run>();
  const [sheet, setSheet] = useState<Sheet>();
  const [seconds, setSeconds] = useState(10800);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [localWarning, setLocalWarning] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(url, { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error();
      const next: Data = await response.json();
      if (!alive) return;
      setData(next);
      try {
        const saved = JSON.parse(localStorage.getItem(next.storageKey) ?? "null");
        if (saved && next.papers[saved.version]?.[saved.index] && saved.answers?.length === 40 && Number.isFinite(saved.start)) {
          setSeconds(remaining(saved));
          setRun(saved);
        }
      } catch { setLocalWarning(true); }
    }).catch(() => { if (alive) setError("Não foi possível carregar os cadernos. Reabra a aba A prova."); });
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (!run) return;
    const timer = setInterval(() => setSeconds(remaining(run)), 1000);
    return () => clearInterval(timer);
  }, [run]);

  if (!data) return <p role="status">{error || "Carregando simulados…"}</p>;
  function save(next: Run) {
    if (!data || busy || (run && !remaining(run))) return;
    setSeconds(remaining(next));
    setRun(next);
    try { localStorage.setItem(data.storageKey, JSON.stringify(next)); }
    catch { setLocalWarning(true); }
  }
  async function finish() {
    if (!run || !data || busy) return;
    const blanks = run.answers.filter((a) => !a).length;
    if (remaining(run) && !window.confirm("Encerrar e corrigir? Em branco: " + blanks + ".")) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...run, seconds: 10800 - remaining(run) }) });
      if (!response.ok) throw new Error();
      const saved: Sheet = await response.json();
      setSheet(saved);
      setData({ ...data, history: [saved, ...data.history].slice(0,10) });
      setRun(undefined);
      try { localStorage.removeItem(data.storageKey); } catch { setLocalWarning(true); }
    } catch { setError("Não foi possível salvar a correção. Suas respostas continuam aqui. Tente encerrar novamente."); }
    finally { setBusy(false); }
  }
  const question = run && data.papers[run.version][run.index];
  return <section className="space-y-4 rounded-3xl border bg-white p-5" id="simulados">
    <h2 className="font-display text-2xl font-semibold">Simulados de Procurador</h2>
    {localWarning && <p role="alert">Este navegador não conseguiu guardar o rascunho. Mantenha a tela aberta.</p>}
    {error && <p role="alert">{error}</p>}
    {!run && !sheet && <>
      <p className="text-sm leading-6">Dois cadernos autorais com questões do treino. São 40 questões em 3 horas. O relógio continua se você sair. Retome neste navegador ou consulte as correções salvas na sua conta.</p>
      <div className="flex flex-wrap gap-2">{data.papers.map((paper, version) =>
        <Button key={version} onClick={() => save({ version, runId: crypto.randomUUID(), start: Date.now(), index: 0, answers: paper.map(() => null) })}>Iniciar caderno {version + 1}</Button>)}</div>
      {data.history.map((item) => <button key={item.date} className="block w-full border-t pt-3 text-left text-sm" onClick={() => setSheet(item)}>
        {new Date(item.date).toLocaleDateString("pt-BR")} · Caderno {item.version + 1} · <strong>{item.result.score}/100</strong> · Ver correção →
      </button>)}
    </>}
    {run && question && <>
      <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-[var(--mist)] p-3 text-sm font-semibold">
        <span>Caderno {run.version + 1} · Questão {run.index + 1} de 40 · {run.answers.filter(Boolean).length} marcadas</span>
        <span className="tabular-nums">{seconds ? new Date(seconds * 1000).toISOString().slice(11,19) : "Tempo esgotado. Encerre para corrigir."}</span>
      </div>
      <p className="font-medium leading-7">{question.statement}</p>
      {Object.entries(question.options).map(([letter, option]) =>
        <button key={letter} disabled={busy || !seconds} aria-pressed={run.answers[run.index] === letter}
          onClick={() => save({ ...run, answers: run.answers.map((a, i) => i === run.index ? a === letter ? null : letter : a) })}
          className="block w-full rounded-xl border p-3 text-left text-sm aria-pressed:border-[var(--blue)] aria-pressed:bg-[var(--blue-soft)]">
          <strong className="mr-3">{letter}</strong>{option}
        </button>)}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={busy || !seconds || run.index === 0} onClick={() => save({ ...run, index: run.index - 1 })}>Anterior</Button>
        <Button disabled={busy || !seconds || run.index === 39} onClick={() => save({ ...run, index: run.index + 1 })}>Próxima</Button>
        <Button variant="outline" className="ml-auto" disabled={busy} onClick={finish}>{busy ? "Salvando…" : "Encerrar e corrigir"}</Button>
      </div>
      <div className="grid grid-cols-5 gap-1 sm:grid-cols-10">{run.answers.map((letter, index) =>
        <button key={index} disabled={busy || !seconds} onClick={() => save({ ...run, index })}
          className={`rounded-lg p-2 text-xs ${letter ? "bg-[var(--acid-soft)]" : "bg-[var(--mist)]"} ${index === run.index ? "ring-2 ring-[var(--blue)]" : ""}`}>{index+1} {letter ?? "·"}</button>)}</div>
    </>}
    {sheet && <>
      <p className="text-lg font-semibold">{sheet.result.score}/100 · {sheet.result.passed ? "Atingiu os mínimos" : "Abaixo do mínimo total ou de uma matéria"}</p>
      {sheet.result.blocks.map((block) => <p key={block.id} className="text-sm">{block.label} · {block.hits}/{block.items} acertos · {block.points} pts {!block.enough && <strong> · mínimo de {block.minimumCorrect} acertos não atingido</strong>}</p>)}
      <Button variant="outline" onClick={() => setSheet(undefined)}>Voltar aos cadernos</Button>
      {sheet.result.correction.map((row, index) => {
        const q = data.papers[sheet.version][index];
        return <details key={q.id} className="border-t pt-3 text-sm leading-6">
          <summary className="cursor-pointer font-medium">{index + 1}. {row.correct ? "Acertou" : row.answer ? "Errou" : "Em branco"} · Marcada {row.answer ?? "—"} · Gabarito {row.key}</summary>
          <p className="my-3 font-medium">{q.statement}</p>
          {Object.entries(q.options).map(([key, label]) => <p key={key} className={key === row.key ? "font-bold text-emerald-800" : ""}>{key}. {label}</p>)}
          <p className="my-2">{row.explanation}</p>
          <a href={row.source.url} className="underline" target="_blank" rel="noreferrer">{row.source.document} · {row.source.article}</a>
        </details>;
      })}
    </>}
  </section>;
}
