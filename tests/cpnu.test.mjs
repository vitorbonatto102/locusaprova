import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import { buildAdaptivePlan, buildDiagnosticQuestions, buildReviewCards, countKnowledgeTree, overlapExamTargets, scoreObjective } from "../lib/adaptive-engine.mjs";

const load = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const notice = await load("../data/cpnu/bloco-5-2025.json");
const targets = await load("../data/police/exam-targets.json");
const catalog = await load("../data/study-tracks.json");
const source = await readFile(new URL("../data/cpnu/questions.ts", import.meta.url), "utf8");
const transpiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { cpnuQuestions } = await import(`data:text/javascript;base64,${Buffer.from(transpiled).toString("base64")}`);

test("CPNU Bloco 5 é apenas referência 2025 e mapeia conhecimentos gerais + cinco eixos", () => {
  const track = catalog.tracks.find((item) => item.id === "public-exams-cpnu-bloco-5");
  assert.equal(track?.contentStatus, "complete");
  assert.match(track.contentNote, /referência|encerrado/i);
  assert.equal(catalog.tracks.filter((item) => item.stageId === "cpnu").length, 1);
  assert.deepEqual(countKnowledgeTree(notice.knowledgeTree), { subjects: 10, topics: 29, subtopics: 84 });
  assert.equal(new Set(notice.knowledgeTree.filter((subject) => subject.block.startsWith("axis-")).map((subject) => subject.block)).size, 5);
  assert.equal(notice.objectiveExam.totalItems, 90);
  assert.equal(notice.objectiveExam.blocks.reduce((sum, block) => sum + block.items, 0), 90);
  assert.equal(notice.vacancies.blockTotal, notice.vacancies.reserveList + notice.vacancies.immediate);
});

test("banco inicial tem gabarito definitivo, proveniência e vínculos válidos", () => {
  const topics = new Map(notice.knowledgeTree.flatMap((subject) => subject.topics.map((topic) => [topic.id, { ...topic, subjectId: subject.id }])));
  assert.equal(cpnuQuestions.length, 15);
  assert.equal(cpnuQuestions.filter((question) => question.isOfficial).length, 3);
  assert.deepEqual(cpnuQuestions.filter((question) => question.isOfficial).map((question) => [question.source.questionNumber, question.correctAnswer]), [[27, "A"], [29, "B"], [30, "C"]]);
  for (const question of cpnuQuestions) {
    const topic = topics.get(question.topicIds[0]);
    assert.ok(topic, question.id);
    assert.equal(topic.subjectId, question.subjectId);
    assert.ok(topic.subtopics.includes(question.subtopic));
    assert.ok(question.options[question.correctAnswer]);
    assert.deepEqual(Object.keys(question.options), ["A", "B", "C", "D", "E"]);
    assert.equal(question.board, "FGV");
    assert.equal(question.year, 2025);
    assert.ok(question.source.url.startsWith("https://conhecimento.fgv.br/"));
    assert.equal(question.source.kind, question.isOfficial ? "official" : "authorial");
  }
  assert.equal(scoreObjective({ strategy: notice.objectiveExam.scoringStrategy, answer: "B", correctAnswer: "A" }), 0);
});

test("diagnóstico, revisão ativa e domínio compartilhado usam o motor existente", () => {
  const diagnostic = buildDiagnosticQuestions(cpnuQuestions, 20);
  assert.equal(diagnostic.length, 15);
  assert.equal(new Set(diagnostic.map((question) => question.subjectId)).size, 5);
  const cards = buildReviewCards({ tree: notice.knowledgeTree, questions: cpnuQuestions });
  assert.equal(cards.length, 5);
  assert.ok(cards.every((card) => card.questionCount >= 3 && card.questionCount <= 6));
  const now = new Date("2026-09-25T12:00:00Z");
  const plan = buildAdaptivePlan({ questions: cpnuQuestions, now, errors: [{ knowledgeNodeId: "cpnu-people", confidence: 5, resolvedAt: null }] });
  assert.ok(plan.some((item) => item.reason === "Erro com alta confiança"));
  const cpnu = targets.targets.find((target) => target.id === "cpnu2-bloco-5-2025");
  const pf = targets.targets.find((target) => target.id === "pf-agent-2025");
  const prf = targets.targets.find((target) => target.id === "prf-2021");
  const prior = { knowledgeNodeIds: [...new Set([...pf.knowledgeNodeIds, ...prf.knowledgeNodeIds])] };
  const overlap = overlapExamTargets(prior, cpnu);
  assert.equal(overlap.shared.length, 6);
  assert.equal(overlap.newNodes.length, 23);
});
