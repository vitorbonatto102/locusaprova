import assert from "node:assert/strict";
import test from "node:test";
import { flashcards } from "../data/flashcards.ts";
import { flashcardSchedule, flashcardState, selectFlashcards } from "../lib/flashcard-engine.mjs";

test("base inicial cobre as três trilhas e todos os formatos sem duplicidade", () => {
  const ids = new Set(), fronts = new Set(), types = new Set();
  for (const card of flashcards) {
    assert.ok(!ids.has(card.id), card.id); ids.add(card.id);
    const front = card.front.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\W/g, "");
    assert.ok(!fronts.has(front), card.id); fronts.add(front);
    types.add(card.type);
    assert.ok(card.front.length >= 25 && card.back.length >= 15, card.id);
    assert.ok(card.source.label && card.source.url.startsWith("https://"), card.id);
    assert.ok(card.knowledgeKey && card.topicId && card.subtopic, card.id);
  }
  for (const track of ["oab-first-phase", "oab-second-phase-penal", "public-exams-police-pf-agent-2025"]) assert.ok(flashcards.filter((card) => card.tracks.includes(track)).length >= 10, track);
  assert.deepEqual([...types].sort(), ["cloze", "comparison", "concept", "formula_nonlegal", "legal_basis", "microcase", "piece_thesis", "rule_exception"]);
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
