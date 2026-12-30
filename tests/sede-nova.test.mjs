import test from "node:test";
import assert from "node:assert/strict";
import { sedeTrack, getNewNotice } from "../data/concursos-2026/notices.ts";
import { expansionQuestions } from "../data/concursos-2026/content.ts";
import { papers, scorePaper } from "../lib/sede-simulation.ts";

const notice = getNewNotice(sedeTrack);
const items = expansionQuestions.filter(q => q.trackId === sedeTrack);

test("Sede Nova · cargo 13, conteúdo em cada tópico e sem dados de Ijuí", () => {
  assert.equal(notice.code, "13");
  assert.equal(notice.examDate, "2027-01-24");
  assert.equal(notice.objectiveExam.durationMinutes, 180);
  assert.equal(notice.writing, null);
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(q => q.statement)).size, items.length);
  for (const q of items) assert.doesNotMatch([q.source.url, q.source.document, q.topicIds[0]].join(" "), /iju[ií]|trt4/i);
  for (const subject of notice.knowledgeTree) for (const topic of subject.topics) {
    assert.ok(items.some(q => q.subjectId === subject.id && q.topicIds.includes(topic.id)), topic.name);
  }
});

test("Sede Nova · cadernos disjuntos com todos os ramos, pesos e mínimos do anexo III", () => {
  assert.equal(new Set(papers.flat().map(({question}) => question.id)).size, 80);
  for (const [version, paper] of papers.entries()) {
    assert.equal(new Set(paper.map(({question}) => question.subjectId)).size, 13);
    const key = paper.map(({question}) => question.correctAnswer);
    const perfect = scorePaper(version, key);
    assert.equal(perfect.score, 100);
    assert.deepEqual(perfect.blocks.map(b => [b.items,b.weight,b.minimumCorrect]), [[5,1,1],[5,1,1],[5,1,1],[5,1,1],[20,4,5]]);
    const noPortuguese = scorePaper(version, key.map((x,i) => i < 5 ? null : x));
    assert.equal(noPortuguese.score, 95);
    assert.equal(noPortuguese.passed, false);
    const limit = key.map((x,i) => i % 5 < 2 || i === 2 || i === 7 ? x : null);
    limit[22] = key[22];
    limit[27] = key[27];
    assert.equal(scorePaper(version, limit).score, 50);
    assert.ok(scorePaper(version, limit).passed);
    limit[2] = null;
    assert.equal(scorePaper(version, limit).passed, false);
    assert.throws(() => scorePaper(version, key.slice(1)));
    assert.throws(() => scorePaper(version, Array(40).fill("E")));
  }
});
