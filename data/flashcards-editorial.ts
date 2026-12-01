import { oabFirstNotice } from "./oab-first/notice.ts";
import pfNotice from "./police/pf-agent-2025.json" with { type: "json" };
import taxonomy from "./taxonomy.json" with { type: "json" };
import type { FlashcardDefinition, FlashcardType } from "./flashcards.ts";

const root = "https://www.planalto.gov.br/ccivil_03/";
const sources: Record<string, [string, string]> = {
  cf: ["Constituição Federal", root + "constituicao/constituicaocompilado.htm"],
  cp: ["Código Penal", root + "decreto-lei/del2848compilado.htm"],
  cpp: ["Código de Processo Penal", root + "decreto-lei/del3689compilado.htm"],
  cc: ["Código Civil", root + "leis/2002/l10406compilada.htm"],
  cpc: ["Código de Processo Civil", root + "_ato2015-2018/2015/lei/l13105.htm"],
  ctn: ["Código Tributário Nacional", root + "leis/l5172compilado.htm"],
  clt: ["CLT", root + "decreto-lei/del5452compilado.htm"],
  oab: ["Estatuto da Advocacia", root + "leis/l8906.htm"],
  etica: ["Código de Ética e Disciplina da OAB", "https://www.oab.org.br/leisnormas/legislacao/resolucoes/02-2015"],
  adm: ["Lei 9.784/1999", root + "leis/l9784.htm"],
  servidor: ["Lei 8.112/1990", root + "leis/l8112cons.htm"],
  cdc: ["Código de Defesa do Consumidor", root + "leis/l8078compilado.htm"],
  eca: ["Estatuto da Criança e do Adolescente", root + "leis/l8069.htm"],
  lep: ["Lei de Execução Penal", root + "leis/l7210.htm"],
  fal: ["Lei 11.101/2005", root + "_ato2004-2006/2005/lei/l11101.htm"],
  cad: ["Convenção Americana sobre Direitos Humanos", root + "decreto/d0678.htm"],
  viena: ["Convenção de Viena sobre o Direito dos Tratados", root + "_ato2007-2010/2009/decreto/d7030.htm"],
  lindb: ["LINDB", root + "decreto-lei/del4657compilado.htm"],
  amb: ["Lei 9.605/1998", root + "leis/l9605.htm"],
  pnma: ["Lei 6.938/1981", root + "leis/l6938.htm"],
  prev: ["Lei 8.213/1991", root + "leis/l8213cons.htm"],
  ele: ["Lei 9.504/1997", root + "leis/l9504.htm"],
  fin: ["Lei 4.320/1964", root + "leis/l4320.htm"],
  lrf: ["Lei de Responsabilidade Fiscal", root + "leis/lcp/lcp101.htm"],
  drogas: ["Lei 11.343/2006", root + "_ato2004-2006/2006/lei/l11343.htm"],
  armas: ["Lei 10.826/2003", root + "leis/2003/l10.826compilado.htm"],
  tortura: ["Lei 9.455/1997", root + "leis/l9455.htm"],
  migracao: ["Lei 13.445/2017", root + "_ato2015-2018/2017/lei/l13445.htm"],
  id: ["Lei 12.037/2009", root + "_ato2007-2010/2009/lei/l12037.htm"],
  fed: ["Lei 10.446/2002", root + "leis/2002/l10446.htm"],
  quim: ["Lei 10.357/2001", root + "leis/leis_2001/l10357.htm"],
  seg: ["Lei 14.967/2024", root + "_ato2023-2026/2024/lei/l14967.htm"],
  ind: ["Lei 12.830/2013", root + "_ato2011-2014/2013/lei/l12830.htm"],
  bud: ["Decreto 11.491/2023 — Convenção de Budapeste", root + "_ato2023-2026/2023/decreto/d11491.htm"],
  red: ["Manual de Redação da Presidência da República, 3ª edição", "https://portaldalegislacao-classico.presidencia.gov.br/assets/docs/manual-de-redacao.pdf"],
  pt: ["Cebraspe — caderno de conhecimentos básicos PF 2025", "https://cdn.cebraspe.org.br/concursos/PF_25/arquivos/106_PF_CB2_01.pdf"],
  arist: ["Aristóteles — Ética a Nicômaco", "https://classics.mit.edu/Aristotle/nicomachaen.html"],
  hart: ["H. L. A. Hart — The Concept of Law", "https://doi.org/10.1093/he/9780199644704.001.0001"],
  rawls: ["John Rawls — A Theory of Justice", "https://www.hup.harvard.edu/books/9780674000780"],
};

const tracks = {
  o: "oab-first-phase",
  p: "oab-second-phase-penal",
  f: "public-exams-police-pf-agent-2025",
};
const formats: Record<string, FlashcardType> = {
  c: "concept", d: "comparison", r: "rule_exception", m: "microcase",
  l: "legal_basis", x: "cloze", f: "formula_nonlegal", p: "piece_thesis",
};
const penalSubjects: Record<string, [string, string]> = {
  "penal-material": ["subject-penal", "Direito Penal"],
  "processo-penal": ["subject-process-penal", "Processo Penal"],
  "execucao-penal": ["subject-execution-penal", "Execução Penal"],
  "constitucional-penal": ["subject-constitutional", "Constitucional aplicado ao Penal"],
};

// Cabeçalho: trilha, nó, fonte. Linhas: slug, formato, recorte, referência, frente, verso.
// Na trilha prática, o cabeçalho inclui a habilidade que recebe o sinal de memória.
export function editorialCards(content: string): FlashcardDefinition[] {
  return content.trim().split(/\n(?=@)/).flatMap((group) => {
    const [header, ...rows] = group.trim().split("\n");
    const [scope, topicId, sourceId, skill] = header.slice(1).trim().split(/\s+/);
    const [label, url] = sources[sourceId];
    const scopeId = scope as keyof typeof tracks;
    const tree = scopeId === "o" ? oabFirstNotice.knowledgeTree : pfNotice.knowledgeTree;
    const subject = tree.find((entry) => entry.topics.some((topic) => topic.id === topicId));
    const topic = subject?.topics.find((entry) => entry.id === topicId);
    const penalTopic = taxonomy.topics.find((entry) => entry.id === topicId);
    if (!tracks[scopeId] || (scopeId === "p" ? !penalTopic || !taxonomy.skills.some((entry) => entry.id === skill) : !subject || !topic)) {
      throw new Error(`Vínculo de flashcard inválido: ${header}`);
    }
    const [disciplineId, disciplineLabel] = scopeId === "p" ? penalSubjects[penalTopic!.domain_id] : [subject!.id, subject!.name];
    return rows.filter((line) => line.trim()).map((line) => {
      const [slug, type, subtopic, reference, front, back, ...extra] = line.split("|").map((field) => field.trim());
      if (!slug || !formats[type] || !subtopic || !reference || !front || !back || extra.length) throw new Error(`Cartão inválido: ${line}`);
      return {
        id: `ed-${scope}-${slug}`, tracks: [tracks[scopeId]], type: formats[type],
        disciplineId, disciplineLabel, topicId, topicLabel: scopeId === "p" ? penalTopic!.label : topic!.name,
        subtopic, knowledgeKey: scopeId === "p" ? skill : topicId, front, back,
        explanation: `Fundamentação: ${reference}.`,
        source: { label, url, version: url.startsWith(root) ? "texto oficial de referência" : "referência editorial" },
      };
    });
  });
}
