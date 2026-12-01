import assert from "node:assert/strict";
import test from "node:test";
import catalog from "../data/study-tracks.json" with { type: "json" };
import { activeNewNotices, ijuiTrack, trtTrack, newNotices, newExamAnswerPoints, newExamTopicWeights } from "../data/concursos-2026/notices.ts";
import { expansionQuestions } from "../data/concursos-2026/content.ts";
import { flashcardsForTrack } from "../data/flashcards.ts";
import { buildMemoryPlan } from "../lib/memory-engine.mjs";
import { buildStudyWeek } from "../lib/adaptive-study-plan.mjs";

test("editais, modalidades, pesos e discursivas dos quatro cargos", () => {
  const ijui = newNotices.find((notice) => notice.trackId === ijuiTrack);
  assert.deepEqual(ijui.objectiveExam.blocks.map(({ items, weight, minimumCorrect }) => [items, weight, minimumCorrect]), [[20, .7, 1], [15, .8, 1], [10, 2, 1], [30, 1.8, 15]]);
  assert.equal(ijui.objectiveExam.minimumTotalScore, 50);
  assert.equal(ijui.writing, null);
  assert.equal(ijui.examDate, "2026-12-20");
  for (const notice of newNotices) {
    const track = catalog.tracks.find((entry) => entry.id === notice.trackId);
    assert.equal(track.contentStatus, notice.status === "active" ? "complete" : "planned");
    assert.equal(notice.knowledgeTree.flatMap((subject) => subject.topics.map((topic) => topic.id)).length,
      new Set(notice.knowledgeTree.flatMap((subject) => subject.topics.map((topic) => topic.id))).size);
    const sum = notice.objectiveExam.blocks.reduce((points, block) => points + block.items * newExamAnswerPoints(notice, notice.knowledgeTree.find((subject) => subject.block === block.id).id), 0);
    assert.ok(Math.abs(sum - notice.objectiveExam.maximumScore) < 1e-9);
    if (notice.boardId === "fcc") {
      assert.equal(notice.examDate, "2027-01-31");
      assert.deepEqual(notice.objectiveExam.blocks.map(({ items, weight }) => [items, weight]), [[30, 1], [30, 2]]);
      assert.equal(notice.writing.format, notice.code === "01" ? "Estudo de caso" : "Redação");
    }
  }
});

test("bancos e baralhos têm proveniência, vínculo e cobertura dos componentes", () => {
  assert.equal(new Set(expansionQuestions.map((question) => question.id)).size, expansionQuestions.length);
  for (const notice of activeNewNotices) {
    const questions = expansionQuestions.filter((question) => question.trackId === notice.trackId);
    const covered = new Set();
    for (const question of questions) {
      const subject = notice.knowledgeTree.find((entry) => entry.id === question.subjectId);
      assert.ok(subject?.topics.some((topic) => topic.id === question.topicIds[0]), question.id);
      covered.add(subject.block);
      assert.equal(Object.keys(question.options).length, notice.objectiveExam.options, question.id);
      assert.equal(new Set(Object.values(question.options)).size, notice.objectiveExam.options, question.id);
      assert.ok(question.options[question.correctAnswer] && question.source.article && question.explanation, question.id);
      assert.equal(question.source.kind, "authored");
      assert.equal(new URL(question.source.url).protocol, "https:");
    }
    assert.deepEqual(covered, new Set(notice.objectiveExam.blocks.map((block) => block.id)));
    const cards = flashcardsForTrack(notice.trackId, notice);
    assert.ok(cards.some((card) => card.tracks.includes("oab-first-phase")));
    assert.ok(cards.some((card) => card.tracks.includes("public-exams-police-pf-agent-2025")));
    for (const card of cards) {
      const subject = notice.knowledgeTree.find((entry) => entry.id === card.disciplineId);
      assert.ok(subject?.topics.some((topic) => topic.id === card.knowledgeKey), card.id);
    }
  }
});

test("peso diferencia prioridades comparáveis e o calendário agenda redação no TRT", () => {
  const trt = newNotices.find((notice) => notice.trackId === trtTrack);
  const items = expansionQuestions.filter((entry) => entry.trackId === trtTrack);
  const ranking = buildMemoryPlan({ questions: items, topicWeights: newExamTopicWeights(trt), minutes: 10, now: new Date("2026-12-01") });
  assert.ok(ranking.topics.find((item) => item.id === "adm-acts").score > ranking.topics.find((item) => item.id === "pt-cohesion").score);
  const plan = buildStudyWeek({ track: { id: trtTrack, stageId: "courts", initialQuestionBank: true, writtenPractice: "Redação" },
    settings: { examDate: trt.examDate, dailyMinutes: 30 }, today: "2026-11-30" });
  const activities = plan.days.flatMap((day) => day.activities);
  assert.ok(activities.some((item) => item.kind === "written_practice" && item.launchView === "exam"));
  assert.ok(activities.every((item) => item.kind !== "simulation"));
});
