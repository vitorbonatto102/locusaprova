import assert from "node:assert/strict";
import test from "node:test";
import { flashcards } from "../data/flashcards.ts";
import { oabFirstNotice } from "../data/oab-first/notice.ts";
import pfNotice from "../data/police/pf-agent-2025.json" with { type: "json" };
import taxonomy from "../data/taxonomy.json" with { type: "json" };
import { flashcardSchedule, flashcardState, selectFlashcards } from "../lib/flashcard-engine.mjs";

test("catálogo preserva os 450 cartões de OAB e PF e valida os cartões adicionais", () => {
  const ids = new Set(), fronts = new Set(), types = new Set();
  for (const card of flashcards) {
    assert.ok(!ids.has(card.id), card.id); ids.add(card.id);
    const front = card.front.normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
    assert.ok(!fronts.has(front), card.id); fronts.add(front);
    types.add(card.type);
    assert.ok(card.front.length >= 25 && card.front.length <= 220 && card.back.length >= 4 && card.back.length <= 220, card.id);
    assert.ok(card.source.label && card.source.version && new URL(card.source.url).protocol === "https:", card.id);
    assert.ok(card.knowledgeKey && card.topicId && card.subtopic, card.id);
    if (card.id.startsWith("ed-")) assert.match(card.explanation, /^Fundamentação: .+\.$/, card.id);
  }
  assert.equal(flashcards.filter((card) => !card.id.startsWith("concursos-2026-")).length, 450);
  assert.deepEqual([...types].sort(), ["cloze", "comparison", "concept", "formula_nonlegal", "legal_basis", "microcase", "piece_thesis", "rule_exception"]);
});

test("metas por trilha e vínculos com as árvores de conhecimento", () => {
  for (const [track, total, tree] of [
    ["oab-first-phase", 200, oabFirstNotice.knowledgeTree],
    ["public-exams-police-pf-agent-2025", 150, pfNotice.knowledgeTree],
  ]) {
    const cards = flashcards.filter((card) => card.tracks.includes(track));
    assert.equal(cards.length, total, track);
    for (const card of cards) {
      const subject = tree.find((entry) => entry.id === card.disciplineId);
      const topic = subject?.topics.find((entry) => entry.id === card.topicId);
      assert.ok(topic, card.id);
      assert.equal(card.knowledgeKey, topic.id, card.id);
      if (card.id.startsWith("ed-")) assert.ok(topic.subtopics.includes(card.subtopic), card.id);
    }
    assert.deepEqual(new Set(cards.map((card) => card.topicId)), new Set(tree.flatMap((subject) => subject.topics.map((topic) => topic.id))));
  }

  const penal = flashcards.filter((card) => card.tracks.includes("oab-second-phase-penal"));
  assert.equal(penal.length, 100);
  assert.deepEqual(new Set(penal.map((card) => card.topicId)), new Set(taxonomy.topics.map((topic) => topic.id)));
  for (const card of penal) assert.ok(taxonomy.skills.some((skill) => skill.id === card.knowledgeKey), card.id);
});

test("autoavaliação errada volta antes e acerto fácil amplia o intervalo", () => {
  const now = new Date("2026-11-30T12:00:00Z");
  const prior = { stabilityDays: 4, difficulty: 5, streak: 2, totalReviews: 2, lapses: 0, lastReviewedAt: new Date("2026-11-26T12:00:00Z") };
  const wrong = flashcardSchedule(prior, "wrong", now), hard = flashcardSchedule(prior, "hard", now), easy = flashcardSchedule(prior, "easy", now);
  assert.ok(wrong.nextReviewAt < hard.nextReviewAt && hard.nextReviewAt < easy.nextReviewAt);
  assert.equal(wrong.state, "relearn");
  assert.ok(easy.evidenceWeight < 1, "autoavaliação não deve equivaler a correção objetiva");
  assert.equal(flashcardState(wrong, now), "relearn");
});

test("fila prioriza erro e respeita duração do treino rápido", () => {
  const cards = flashcards.filter((card) => card.tracks.includes("oab-first-phase")).slice(0, 8);
  const signals = new Map(cards.map((card, index) => [card.knowledgeKey, { memoryState: index === 0 ? "misconception" : "unknown", error: index === 0 }]));
  const selected = selectFlashcards({ cards, signals, mode: "quick", minutes: 5, now: new Date("2026-11-30T12:00:00Z") });
  assert.equal(selected.length, 5);
  assert.equal(selected[0].card.id, cards[0].id);
  assert.match(selected[0].reason, /erro aberto/);
});
