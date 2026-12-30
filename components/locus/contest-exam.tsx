import { ExternalLink } from "lucide-react";
import { newNotices, sedeTrack, type NewNotice } from "@/data/concursos-2026/notices";
import { SedeSimulation } from "./sede-simulation";
import { SedeLessons } from "./sede-lessons";

const formatDate = (value: string) => value.split("-").reverse().join("/");
const decimal = (value: number) => value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

export function ContestExam({ notice, startReview }: { notice: NewNotice; startReview: (topic: string) => void }) {
  const { objectiveExam: exam, writing } = notice;
  return <div className="space-y-5">
    <header>
      <p className="eyebrow">{notice.referenceLabel}</p>
      <h1 className="font-display mt-2 text-4xl font-semibold">{notice.position}</h1>
      {notice.trackId === sedeTrack && <p className="mt-3 text-sm">Cargo 13 · 1 vaga + cadastro reserva · 22 h semanais · R$ 5.453,60 · Direito e inscrição na OAB</p>}
      <p className="mt-3 text-sm">Prova prevista para {formatDate(notice.examDate)} · {exam.durationMinutes / 60} horas{writing && " para as duas etapas"} · {exam.options} alternativas por questão</p>
    </header>
    <section className="rounded-3xl border bg-white p-5">
      <h2 className="font-display text-xl font-semibold">Prova objetiva</h2>
      <ul className="mt-3 divide-y text-sm">
        {exam.blocks.map((block) => <li className="py-3" key={block.id}><strong>{block.label}</strong><p className="mt-1">{block.items} questões · {notice.boardId === "fcc" ? `peso ${block.weight}` : `${decimal(block.weight)} ponto(s) por acerto · mínimo de ${block.minimumCorrect} acerto(s)`}</p></li>)}
      </ul>
      <p className="mt-3 text-sm">Mínimo total na objetiva de {decimal(exam.minimumTotalScore)} em {exam.maximumScore} pontos. {notice.boardId === "fcc" ? "Na ampla concorrência. Nas vagas reservadas previstas no edital, o mínimo é 4,80. A nota objetiva é a média ponderada dos dois blocos." : "Também é necessário atingir o mínimo de cada componente."}</p>
      <p className="mt-2 text-xs text-[var(--muted-ink)]">As sessões do Locus são amostras de prática; seus acertos não equivalem à nota de uma prova completa.</p>
    </section>
    {notice.trackId === sedeTrack && <>
      <SedeSimulation />
      <SedeLessons startReview={startReview} />
    </>}
    {writing && <section className="rounded-3xl border bg-white p-5">
      <p className="eyebrow">Proposta autoral · prática no papel</p>
      <h2 className="font-display mt-2 text-xl font-semibold">{writing.format}</h2>
      <p className="mt-2 text-sm">{writing.minimumLines} a {writing.maximumLines} linhas · escala de 0 a {writing.maximumScore} · mínimo {decimal(writing.minimumScore)} na ampla concorrência e {decimal(writing.reservedMinimumScore)} nas vagas reservadas previstas.</p>
      <p className="mt-4 rounded-xl bg-[var(--mist)] p-4 text-sm font-medium">{writing.prompt}</p>
      <h3 className="mt-4 text-sm font-semibold">Checklist de autoavaliação</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{writing.criteria.map((criterion) => <li key={criterion}>{criterion}</li>)}</ul>
      <p className="mt-3 text-xs text-[var(--muted-ink)]">Registre a conclusão no calendário. A atividade é de autoavaliação.</p>
    </section>}
    <section className="rounded-3xl border bg-white p-5">
      <h2 className="font-display text-xl font-semibold">Edital e fontes</h2>
      <p className="mt-2 text-sm">{notice.version}</p>
      {notice.institutionId === "prefeitura-ijui" && <p className="mt-2 text-sm">O Anexo V de nível médio imprime “2.669/1999”; a Prefeitura identifica o Plano de Carreira como Lei 2.669/1991. O Decreto 9.031/2025 é a versão indicada após a retificação 03/2026.</p>}
      <ul className="mt-3 space-y-2">{notice.links.map((link) => <li key={link.url}><a className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--blue)]" href={link.url} target="_blank" rel="noreferrer">{link.label}<ExternalLink className="size-3" /></a></li>)}</ul>
    </section>
    {notice.boardId === "fcc" && <section className="rounded-3xl border bg-white p-5">
      <h2 className="font-display text-xl font-semibold">Mapas de Analista Judiciário</h2>
      <p className="mt-2 text-sm">Currículos do Anexo II preparados para expansão.</p>
      <div className="mt-4 space-y-3">{newNotices.filter((entry) => entry.boardId === "fcc" && entry.status === "planned").map((entry) => <details className="rounded-xl border p-4" key={entry.id}>
        <summary className="cursor-pointer font-semibold">{entry.position}</summary>
        <p className="mt-3 text-sm">Discursiva prevista: {entry.writing?.format} · {entry.writing?.minimumLines} a {entry.writing?.maximumLines} linhas.</p>
        {entry.writing && <p className="mt-2 rounded-xl bg-[var(--mist)] p-3 text-sm">Proposta autoral: {entry.writing.prompt}</p>}
        <ul className="mt-3 space-y-3 text-sm">{entry.knowledgeTree.map((subject) => <li key={subject.id}><strong>{subject.name}</strong><p className="mt-1 text-xs">{subject.topics.map((topic) => topic.name).join(" · ")}</p></li>)}</ul>
      </details>)}</div>
    </section>}
  </div>;
}
