import test from "node:test";
import assert from "node:assert/strict";
import { OAB_47_TYPE_1_KEY, scoreOab47Type1 } from "../lib/oab-first-simulation.mjs";
import { oabFirstNotice } from "../data/oab-first/notice.ts";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../data/oab-first/questions.ts", import.meta.url), "utf8");
const transpiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText.replace('"./notice"', JSON.stringify(new URL("../data/oab-first/notice.ts", import.meta.url).href));
const { oabFirstQuestions } = await import(`data:text/javascript;base64,${Buffer.from(transpiled).toString("base64")}`);

test("banco OAB mantém quatro alternativas, gabaritos, classificações e origens auditáveis", () => {
  const normalize = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const ids = new Set();
  const statements = new Set();
  const origins = new Set();
  for (const item of oabFirstQuestions) {
    assert.ok(!ids.has(item.id), item.id);
    ids.add(item.id);
    assert.ok(!statements.has(normalize(item.statement)), item.id);
    statements.add(normalize(item.statement));
    assert.deepEqual(Object.keys(item.options), ["A", "B", "C", "D"]);
    assert.equal(new Set(Object.values(item.options).map(normalize)).size, 4);
    assert.ok(item.options[item.correctAnswer] && item.explanation.length >= 30);
    const subject = oabFirstNotice.knowledgeTree.find(({ id }) => id === item.subjectId);
    const topic = subject?.topics.find(({ id }) => id === item.topicIds[0]);
    assert.ok(topic?.subtopics[Number(item.subtopicIds[0].split("--")[1]) - 1], item.id);
    assert.equal(item.isOfficial, item.source.kind === "official");
    assert.match(item.source.url, /^https:\/\//);
    if (item.source.kind === "authored") {
      assert.equal(item.source.examNumber, undefined);
      assert.equal(item.source.board, undefined);
      assert.equal(item.source.answerKeyUrl, undefined);
    } else {
      assert.match(item.source.answerKeyUrl, /^https:\/\/oab\.fgv\.br\//);
      const origin = `${item.source.examNumber}:${item.source.questionNumber}`;
      assert.ok(!origins.has(origin), origin);
      origins.add(origin);
      if (item.isOfficial) assert.equal(item.correctAnswer, OAB_47_TYPE_1_KEY[item.source.questionNumber - 1]);
    }
  }
  assert.deepEqual(Object.fromEntries(Object.entries(Object.groupBy(oabFirstQuestions, (item) => item.source.kind)).map(([kind, rows]) => [kind, rows.length])),
    { official: 1, adapted: 4, authored: 28 });
});

test("mapa curado cobre as vinte disciplinas com proveniência por tópico", () => {
  const subjects = oabFirstNotice.knowledgeTree;
  const topics = subjects.flatMap((subject) => subject.topics);
  assert.equal(subjects.length, 20);
  assert.equal(topics.length, 40);
  assert.equal(topics.reduce((sum, topic) => sum + topic.subtopics.length, 0), 120);
  assert.equal(new Set(topics.map((topic) => topic.id)).size, 40);
  assert.ok(topics.every((topic) => topic.sourceUrl?.startsWith("https://")));
  assert.equal(oabFirstNotice.objectiveExam.totalItems, 80);
  assert.equal(oabFirstNotice.objectiveExam.durationMinutes, 300);
  assert.equal(oabFirstNotice.objectiveExam.minimumTotalScore, 40);
  const legacy = JSON.parse(readFileSync(new URL("../data/knowledge-graph.json", import.meta.url), "utf8"));
  const legacyIds = new Set(legacy.nodes.topics.map((topic) => topic.id));
  const mapped = topics.flatMap((topic) => topic.legacyOabSecondTopicIds);
  assert.equal(mapped.length, 4);
  assert.ok(mapped.every((id) => legacyIds.has(id)));
});

test("gabarito definitivo 47º EOU tipo 1 possui 80 posições e questão 47 anulada", () => {
  assert.equal(OAB_47_TYPE_1_KEY.length, 80);
  assert.equal(OAB_47_TYPE_1_KEY[2], "D");
  assert.equal(OAB_47_TYPE_1_KEY[46], "*");
  assert.equal(OAB_47_TYPE_1_KEY[79], "A");
});

test("simulado dá ponto da anulada inclusive em branco e aplica corte de 40", () => {
  const blank = scoreOab47Type1(Array(80).fill(null));
  assert.equal(blank.score, 1);
  assert.equal(blank.correction[46].points, 1);
  assert.equal(blank.passed, false);
  const exact = scoreOab47Type1(OAB_47_TYPE_1_KEY.map((letter) => letter === "*" ? null : letter));
  assert.equal(exact.score, 80);
  assert.equal(exact.passed, true);
  const forty = OAB_47_TYPE_1_KEY.map((letter, index) => index < 39 ? letter : null);
  assert.equal(scoreOab47Type1(forty).score, 40);
  assert.equal(scoreOab47Type1(forty).passed, true);
  assert.throws(() => scoreOab47Type1(Array(79).fill(null)), /inválida/);
  assert.throws(() => scoreOab47Type1(Array(80).fill("E")), /inválida/);
});
