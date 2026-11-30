import test from "node:test";
import assert from "node:assert/strict";
import { advanceMemory, buildMemoryPlan, memoryStatus, objectiveMemoryByNode, penalMemoryBySkill, replayMemory, selectQuestionsForTopics, topicPriority } from "../lib/memory-engine.mjs";

const date = (day, hour = 12) => new Date(`2026-11-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:00:00Z`);
const observation = (day, ratio, confidence, questionId = `q${day}`) => ({ createdAt: date(day), ratio, confidence, difficulty: 2, questionId, sessionId: `session-${day}` });
const questions = [
  { id: "q-a", topicIds: ["a"], subtopicIds: ["a--1"], subjectId: "law", difficulty: 1 },
  { id: "q-b", topicIds: ["a"], subtopicIds: ["a--2"], subjectId: "law", difficulty: 2 },
  { id: "q-c", topicIds: ["b"], subtopicIds: ["b--1"], subjectId: "language", difficulty: 3 },
  { id: "q-d", topicIds: ["b"], subtopicIds: ["b--2"], subjectId: "language", difficulty: 1 },
  { id: "q-e", topicIds: ["c"], subjectId: "other", difficulty: 2 },
  { id: "q-f", topicIds: ["c"], subjectId: "other", difficulty: 3 },
];

test("erro com alta confiança antecipa revisão e pode indicar conceito incorreto", () => {
  const certain = advanceMemory(null, observation(1, 0, 5));
  const unsure = advanceMemory(null, observation(1, 0, 1));
  assert.equal(certain.state, "misconception");
  assert.ok(certain.nextReviewAt < unsure.nextReviewAt);
  assert.ok(topicPriority({ memory: certain, now: date(2) }).score > topicPriority({ memory: unsure, now: date(2) }).score);
});

test("acerto inseguro e repetição imediata não consolidam conhecimento", () => {
  const insecure = advanceMemory(null, observation(1, 1, 1, "q-a"));
  assert.notEqual(insecure.state, "consolidated");
  const repeated = advanceMemory(insecure, { ...observation(1, 1, 5, "q-a"), sessionId: "session-1" });
  assert.ok(repeated.stabilityDays < 1);
  assert.equal(repeated.successfulDays.length, 0);
});

test("acertos espaçados, em perguntas e sessões diferentes, ampliam estabilidade", () => {
  const spaced = replayMemory([observation(1, 1, 4, "q-a"), observation(3, 1, 4, "q-b"), observation(6, 1, 4, "q-a"), observation(10, 1, 4, "q-b")]);
  const crammed = replayMemory([1, 2, 3, 4].map(() => ({ ...observation(1, 1, 4, "q-a"), sessionId: "same" })));
  assert.ok(spaced.stabilityDays > crammed.stabilityDays);
  assert.equal(spaced.state, "consolidated");
  assert.notEqual(crammed.state, "consolidated");
});

test("assunto esquecido volta à fila e revisão atualiza a data", () => {
  const learned = replayMemory([observation(1, 1, 4, "q-a"), observation(3, 1, 4, "q-b")]);
  assert.equal(memoryStatus(learned, new Date(learned.nextReviewAt.getTime() + 1000)), "at-risk");
  const reviewed = advanceMemory(learned, { ...observation(8, 1, 4, "q-c"), createdAt: new Date(learned.nextReviewAt.getTime() + 1000) });
  assert.ok(reviewed.nextReviewAt > learned.nextReviewAt);
  assert.equal(memoryStatus(reviewed, reviewed.lastReviewedAt), "unstable");
});

test("subassunto usa evidência própria e mantém histórico entre objetivos", () => {
  const attempts = [
    { id: "objective:s1:q-a", questionId: "q-a", createdAt: date(1), isCorrect: true, confidence: 4 },
    { id: "objective:s2:q-b", questionId: "q-b", createdAt: date(3), isCorrect: false, confidence: 5 },
  ];
  const nodes = objectiveMemoryByNode(attempts, questions);
  assert.equal(nodes.get("a").evidenceCount, 2);
  assert.equal(nodes.get("a--1").evidenceCount, 1);
  assert.equal(nodes.get("a--2").state, "misconception");
});

test("seleção reduz exposição da mesma pergunta e respeita o tempo disponível", () => {
  const attempts = [{ questionId: "q-a", createdAt: date(11), isCorrect: false, confidence: 5 }];
  const topic = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const selected = selectQuestionsForTopics({ topics: topic, questions, attempts, count: 3, now: date(11) });
  assert.equal(selected[0].id, "q-b");
  assert.equal(new Set(selected.map((item) => item.id)).size, 3);
  const short = buildMemoryPlan({ questions, attempts, minutes: 6, now: date(11) });
  const long = buildMemoryPlan({ questions, attempts, minutes: 18, now: date(11) });
  assert.equal(short.questions.length, 2);
  assert.equal(long.questions.length, 6);
  assert.ok(short.questions.every((entry) => entry.question.id !== "q-a"));
  assert.equal(short.topics.find((item) => item.id === "a--1").reason, "Erro com alta confiança");
});

test("históricos de usuários independentes não contaminam domínio", () => {
  const first = objectiveMemoryByNode([{ id: "objective:a:q-a", questionId: "q-a", createdAt: date(1), isCorrect: false, confidence: 5 }], questions);
  const second = objectiveMemoryByNode([{ id: "objective:b:q-a", questionId: "q-a", createdAt: date(1), isCorrect: true, confidence: 5 }], questions);
  assert.equal(first.get("a").state, "misconception");
  assert.notEqual(second.get("a").state, "misconception");
});

test("Penal usa crédito parcial e habilidade compartilhada", () => {
  const rows = [
    { id: "penal:s1:item-a", exerciseId: "item-a", createdAt: date(1), score: 0.5, maxScore: 1, confidence: 4 },
    { id: "penal:s2:item-b", exerciseId: "item-b", createdAt: date(3), score: 1, maxScore: 1, confidence: 4 },
  ];
  const result = penalMemoryBySkill(rows, () => ({ skillIds: ["tese-penal"], kind: "thesis_writing" }));
  assert.equal(result.get("tese-penal").evidenceCount, 2);
  assert.ok(result.get("tese-penal").nextReviewAt > date(3));
});
