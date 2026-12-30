import { expansionQuestions } from "../data/concursos-2026/content.ts";
import { getNewNotice, sedeTrack } from "../data/concursos-2026/notices.ts";

const notice = getNewNotice(sedeTrack)!;
const exam = notice.objectiveExam;
const questions = expansionQuestions.filter((item) => item.trackId === sedeTrack);

// A ordem interna distribui os ramos entre as duas provas. O edital só fixa o total do bloco.
export const papers = [0, 1].map((version) => exam.blocks.flatMap((block) => {
  const subjects = notice.knowledgeTree.filter((s) => s.block === block.id);
  const queues = subjects.map((s) => questions.filter((q) => q.subjectId === s.id));
  // Intercale os itens de cada matéria para evitar concentrar legislação local em só uma prova.
  const pool = Array.from({ length: Math.max(...queues.map((queue) => queue.length)) },
    (_, i) => queues.map((queue) => queue[i]).filter(Boolean)).flat();
  const selected = pool.filter((_, index) => index % 2 === version).slice(0, block.items);
  if (selected.length !== block.items) throw new Error("Banco insuficiente para " + block.label);
  return selected.map((question) => ({ question, block: block.id }));
}));

export function scorePaper(version: number, answers: (string | null)[]) {
  const paper = papers[version];
  if (!paper || !Array.isArray(answers) || answers.length !== exam.totalItems ||
      answers.some((answer) => answer !== null && !["A","B","C","D"].includes(answer))) throw new Error("Folha inválida");
  const correction = paper.map(({question, block}, index) => ({
    block, answer: answers[index], correct: answers[index] === question.correctAnswer,
    key: question.correctAnswer, explanation: question.explanation, source: question.source,
  }));
  const blocks = exam.blocks.map((block) => {
    const hits = correction.filter((entry) => entry.block === block.id && entry.correct).length;
    return { ...block, hits, points: hits * block.weight, enough: hits >= (block.minimumCorrect ?? 0) };
  });
  const score = blocks.reduce((sum, block) => sum + block.points, 0);
  return { score, passed: score >= exam.minimumTotalScore && blocks.every((entry) => entry.enough), blocks, correction };
}
