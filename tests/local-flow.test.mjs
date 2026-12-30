import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { createServerClient } from "@supabase/ssr";
import postgres from "postgres";
import { OAB_47_TYPE_1_KEY } from "../lib/oab-first-simulation.mjs";

test("fluxo HTTP em banco descartável: cadastro, diagnóstico, revisão, simulado, Penal e PF", {
  skip: process.env.LOCUS_QA_LOCAL !== "1" && "Inicie scripts/qa-local.mjs e defina LOCUS_QA_LOCAL=1",
  timeout: 180_000,
}, async (t) => {
  const cookies = new Map();
  const auth = createServerClient("http://127.0.0.1:15440", "local-qa-key", {
    cookies: { getAll: () => [...cookies].map(([name, value]) => ({ name, value })), setAll: (updates) => updates.forEach(({ name, value }) => cookies.set(name, value)) },
  });
  const app = "http://127.0.0.1:5181";
  const sql = postgres("postgres://qa:qa@127.0.0.1:15439/postgres", { prepare: false, max: 1 });
  t.after(() => sql.end());
  async function request(path, body, method = body === undefined ? "GET" : "POST") {
    const response = await fetch(app + path, {
      method,
      redirect: "manual",
      headers: { cookie: [...cookies].map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join("; "), "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: response.headers.get("content-type")?.includes("json") ? await response.json() : await response.text() };
  }
  async function ok(path, body, method) {
    const result = await request(path, body, method);
    assert.ok(result.status >= 200 && result.status < 300, `${path}: ${result.status} ${JSON.stringify(result.body).slice(0, 600)}`);
    return result.body;
  }
  assert.equal((await request("/estudar")).status, 307);
  assert.equal((await request("/api/profile")).status, 401);
  const credentials = { email: `qa-${randomUUID()}@example.test`, password: "qa-disposable-123" };
  const signup = await auth.auth.signUp(credentials);
  assert.ifError(signup.error);
  const userId = signup.data.user.id;
  assert.equal((await request("/estudar")).status, 200);
  await ok("/api/profile", { trackId: "oab-first-phase", examDate: "2027-01-10", dailyMinutes: 30, availableWeekdays: [1, 2, 3, 4, 5], experienceLevel: "studying" });
  const firstPlan = await ok("/api/study-plan");
  assert.equal(firstPlan.configured, true);
  assert.equal(firstPlan.settings.dailyMinutes, 30);
  assert.ok(firstPlan.days.some((day) => day.activities.length > 0));
  const plannedActivity = firstPlan.days.flatMap((day) => day.activities).find((activity) => activity.status === "planned");
  assert.ok(plannedActivity);
  await ok("/api/study-plan", { action: "complete", activityId: plannedActivity.id, minutes: plannedActivity.estimatedMinutes });
  const activityToPostpone = firstPlan.days.flatMap((day) => day.activities).find((activity) => activity.status === "planned" && activity.id !== plannedActivity.id);
  assert.ok(activityToPostpone);
  const postponed = await ok("/api/study-plan", { action: "postpone", activityId: activityToPostpone.id });
  assert.ok(postponed.nextDate > firstPlan.days[0].date);
  const afterPostpone = await ok("/api/study-plan");
  assert.ok(afterPostpone.days.flatMap((day) => day.activities).some((activity) => activity.source === "carryover" && activity.reason.startsWith("Reprogramada")));
  assert.ok(afterPostpone.days.every((day) => day.activities.filter((activity) => activity.source !== "external").reduce((sum, activity) => sum + activity.estimatedMinutes, 0) <= 30));
  const externalPlanActivity = await ok("/api/study-plan", { action: "add_external", date: "2026-12-02", title: "Leitura comentada do Estatuto", minutes: 20, kind: "external_custom" });
  assert.ok(externalPlanActivity.id.startsWith("external:"));
  await ok("/api/study-plan", { examDate: "2027-01-10", dailyMinutes: 40, availableWeekdays: [1, 3, 6], preparationLevel: "advanced" }, "PUT");
  const recalculatedPlan = await ok("/api/study-plan");
  assert.deepEqual(recalculatedPlan.settings.availableWeekdays, [1, 3, 6]);
  assert.equal(recalculatedPlan.settings.dailyMinutes, 40);
  assert.ok(recalculatedPlan.days.flatMap((day) => day.activities).some((activity) => activity.id === plannedActivity.id && activity.status === "completed"));
  assert.ok(recalculatedPlan.days.flatMap((day) => day.activities).some((activity) => activity.kind === "flashcards"));
  const flashDeck = await ok("/api/flashcards?mode=quick&minutes=5");
  assert.equal(flashDeck.cards.length, 5);
  const flashReviewId = `flash:${randomUUID()}`;
  const flashReview = { action: "review", reviewId: flashReviewId, cardId: flashDeck.cards[0].id, rating: "hard", responseText: "Tentativa sintética de QA" };
  const flashResults = await Promise.all([ok("/api/flashcards", flashReview), ok("/api/flashcards", flashReview)]);
  assert.equal(flashResults[0].progress.cardId, flashResults[1].progress.cardId);
  const customCard = await ok("/api/flashcards", { action: "create", disciplineLabel: "Ética Profissional", topicLabel: "Deveres", subtopic: "Sigilo", cardType: "concept", front: "Quando o sigilo deve ser analisado?", back: "Diante de informação recebida no exercício profissional.", sourceLabel: "Cartão sintético" });
  assert.ok(customCard.id.startsWith("custom:"));
  assert.equal((await ok("/api/flashcards?mode=all&summary=1")).customCount, 1);

  const sessions = await Promise.all(Array.from({ length: 3 }, () => ok("/api/police/session", { mode: "diagnostic" })));
  assert.equal(new Set(sessions.map((value) => value.session.id)).size, 1);
  const session = sessions[0].session;
  assert.equal(session.total, 20);
  assert.equal(session.question.correctAnswer, undefined);
  const [question] = await sql`select correct_answer_json from locus.question_bank where id=${session.question.id}`;
  const right = JSON.parse(question.correct_answer_json);
  const answer = { sessionId: session.id, questionId: session.question.id, answer: right === "A" ? "B" : "A", confidence: 5 };
  assert.equal((await request("/api/police/attempt", { ...answer, confidence: 4.5 })).status, 400);
  const responses = await Promise.all(Array.from({ length: 3 }, () => ok("/api/police/attempt", answer)));
  assert.equal(new Set(responses.map((value) => value.attempt.id)).size, 1);
  const { attempt, review } = responses[0];
  assert.equal(attempt.category, "misconception");
  assert.ok(Math.abs(Date.parse(review.nextReviewAt) - Date.now() - 6 * 3600000) < 60_000);
  const errors = await ok("/api/police/errors");
  assert.equal(errors.errors.length, 1);
  assert.equal(errors.errors[0].confidence, 5);
  const [progress] = await sql`select evidence_count from locus.knowledge_mastery where user_id=${userId} and knowledge_node_id=${session.question.topicIds[0]}`;
  assert.equal(progress.evidence_count, 1);
  const [counts] = await sql`select count(*)::integer as total from locus.objective_attempts where user_id=${userId}`;
  assert.equal(counts.total, 1);
  const resumed = await ok("/api/police/session?mode=diagnostic");
  assert.equal(resumed.session.currentIndex, 1);
  assert.equal((await ok("/api/police/session", { sessionId: session.id, index: 0 }, "PATCH")).session.readOnly, true);
  assert.equal((await ok("/api/police/session?mode=diagnostic")).session.currentIndex, 1);
  let next = resumed.session.question;
  for (let index = 1; index < session.total; index += 1) {
    const [item] = await sql`select correct_answer_json from locus.question_bank where id=${next.id}`;
    const result = await ok("/api/police/attempt", { sessionId: session.id, questionId: next.id, answer: JSON.parse(item.correct_answer_json), confidence: 4 });
    next = result.session.nextQuestion;
  }
  assert.equal((await ok("/api/police/overview")).diagnostic.status, "completed");
  const topicId = session.question.topicIds[0];
  await sql`update locus.knowledge_reviews set scheduled_for=now()-interval '1 day' where user_id=${userId} and knowledge_node_id=${topicId} and completed_at is null`;
  const overview = await ok("/api/police/overview");
  assert.equal(overview.stats.dueReviews, 1);
  assert.ok(overview.reviewCards.some((row) => row.topicId === topicId && row.dueCount === 1));
  assert.ok(overview.plan.some((row) => row.reasons.includes("Revisão vencida")));
  const micro = await ok("/api/police/session", { mode: "review", topicId });
  assert.ok(micro.session.total >= 3 && micro.session.total <= 6);
  assert.ok(micro.session.question.topicIds.includes(topicId));
  let reviewQuestion = micro.session.question;
  let correctedOriginal = false;
  for (let index = 0; index < micro.session.total; index += 1) {
    const [item] = await sql`select correct_answer_json from locus.question_bank where id=${reviewQuestion.id}`;
    const result = await ok("/api/police/attempt", { sessionId: micro.session.id, questionId: reviewQuestion.id, answer: JSON.parse(item.correct_answer_json), confidence: 4 });
    if (reviewQuestion.id === session.question.id) correctedOriginal = true;
    reviewQuestion = result.session.nextQuestion;
  }
  if (correctedOriginal) assert.equal((await ok("/api/police/errors")).errors.length, 0);
  assert.equal((await ok("/api/police/overview")).stats.dueReviews, 0);
  const [pending] = await sql`select count(*)::integer as total from locus.knowledge_reviews where user_id=${userId} and knowledge_node_id=${topicId} and completed_at is null`;
  assert.equal(pending.total, 1);

  const runId = randomUUID();
  const simulation = { runId, answers: OAB_47_TYPE_1_KEY.map((letter) => letter === "*" ? null : letter), durationSeconds: 18000 };
  const results = await Promise.all([ok("/api/oab-first/simulations", simulation), ok("/api/oab-first/simulations", simulation)]);
  assert.equal(results[0].score, 80);
  assert.equal(results[0].id, results[1].id);
  assert.ifError((await auth.auth.signOut()).error);
  assert.equal((await request("/api/oab-first/simulations")).status, 401);
  assert.ifError((await auth.auth.signInWithPassword(credentials)).error);
  assert.equal((await ok("/api/oab-first/simulations")).simulations.length, 1);
  assert.equal((await ok("/api/police/overview")).diagnostic.status, "completed");
  const restoredPlan = await ok("/api/study-plan");
  assert.deepEqual(restoredPlan.settings.availableWeekdays, [1, 3, 6]);
  assert.equal((await sql`select count(*)::integer as total from locus.study_plan_activities where user_id=${userId} and status='completed'`)[0].total, 1);
  assert.equal((await sql`select count(*)::integer as total from locus.flashcard_progress where user_id=${userId}`)[0].total, 1);
  assert.equal((await sql`select count(*)::integer as total from locus.flashcard_reviews where user_id=${userId}`)[0].total, 1);

  await ok("/api/profile", { trackId: "oab-second-phase-penal" });
  const penal = await ok("/api/attempts", { exerciseId: "piece-46-response", answer: "Resposta à acusação, arts. 396 e 396-A do CPP.", confidence: 4 });
  assert.ok(penal.evaluation.score > 0);
  const penalPlan = await ok("/api/daily-plan?minutes=10");
  assert.ok(penalPlan.estimatedMinutes <= 10);
  assert.ok(penalPlan.activities.every((item) => typeof item.reason === "string"));
  const activity = "adaptive-piece-resposta-acusacao";
  const dailyRequest = { action: "start", activityIds: [activity, "adaptive-piece-apelacao"] };
  const [daily, dailyReplay] = await Promise.all([ok("/api/training-session", dailyRequest), ok("/api/training-session", dailyRequest)]);
  assert.equal(daily.session.id, dailyReplay.session.id);
  const drill = { sessionId: daily.session.id, exerciseId: activity, answer: "Resposta à acusação, arts. 396 e 396-A do CPP.", confidence: 4 };
  const repeated = await Promise.all([ok("/api/attempts", drill), ok("/api/attempts", drill)]);
  assert.deepEqual(repeated[0], repeated[1]);
  const [penalCount] = await sql`select count(*)::integer as total from locus.attempts where user_id=${userId} and exercise_id=${activity}`;
  assert.equal(penalCount.total, 1);
  const draft = { action: "progress", sessionId: daily.session.id, currentIndex: 0, draftAnswer: drill.answer, confidence: 4 };
  assert.equal((await ok("/api/training-session", { ...draft, navigateToIndex: 1 })).session.currentIndex, 1);
  await ok("/api/training-session", draft);
  assert.equal((await ok("/api/training-session")).session.currentIndex, 1);
  assert.ok((await ok("/api/progress")).mastery.length > 0);
  const paperSim = { runId: randomUUID(), examNumber: 46, answers: {}, selfAssessment: {} };
  const paper = await Promise.all([ok("/api/simulations", paperSim), ok("/api/simulations", paperSim)]);
  assert.equal(paper[0].id, paper[1].id);
  assert.equal((await ok("/api/simulations")).simulations.length, 1);

  await ok("/api/profile", { trackId: "public-exams-police-pf-agent-2025" });
  const pf = (await ok("/api/police/session", { mode: "diagnostic" })).session;
  const pfResult = await ok("/api/police/attempt", { sessionId: pf.id, questionId: pf.question.id, answer: true, confidence: 3 });
  assert.equal(Math.abs(pfResult.attempt.rawScore), 1);
  assert.equal((await ok("/api/police/session?mode=diagnostic")).session.currentIndex, 1);
  await ok("/api/profile", { trackId: "oab-first-phase" });
  assert.equal((await ok("/api/police/overview")).stats.attempts, 20 + micro.session.total);
  assert.ifError((await auth.auth.signOut()).error);
  const second = await auth.auth.signUp({ ...credentials, email: `qa-${randomUUID()}@example.test` });
  assert.ifError(second.error);
  await ok("/api/profile", { trackId: "oab-first-phase" });
  assert.equal((await ok("/api/police/overview")).stats.attempts, 0);
  assert.equal((await ok("/api/oab-first/simulations")).simulations.length, 0);
  assert.equal((await ok("/api/study-plan")).configured, false);
  assert.equal((await sql`select count(*)::integer as total from locus.study_plan_activities where user_id=${second.data.user.id}`)[0].total, 0);
  assert.equal((await sql`select count(*)::integer as total from locus.flashcard_progress where user_id=${second.data.user.id}`)[0].total, 0);
  assert.equal((await ok("/api/flashcards?mode=all&summary=1")).customCount, 0);
  assert.equal((await sql`select count(*)::integer as total from locus.knowledge_mastery where user_id=${second.data.user.id}`)[0].total, 0);
  assert.equal((await request("/api/police/attempt", answer)).status, 404);

  for (const [trackId, examDate, alternatives, questionId, points] of [
    ["public-exams-ijui-assessor-2026", "2026-12-20", 4, "ijui-assessor-2026-", [0.7, 0.8, 2, 1.8]],
    ["public-exams-trt4-tecnico-2026", "2027-01-31", 5, "trt4-tecnico-2026-", [1 / 9, 2 / 9]],
    ["public-exams-sede-nova-procurador-2026", "2027-01-24", 4, "sede-nova-procurador-2026-", [1, 4]],
  ]) {
    await ok("/api/profile", { trackId, examDate, dailyMinutes: 30, availableWeekdays: [0, 1, 2, 3, 4, 5, 6] });
    const overview = await ok("/api/police/overview");
    assert.ok(overview.knowledge.counts.topics > 20);
    assert.ok(overview.plan.length > 0);
    assert.equal((await ok("/api/study-plan")).settings.examDate, examDate);
    const deck = await ok("/api/flashcards?mode=quick&minutes=5");
    assert.equal(deck.cards.length, 5);
    const active = (await ok("/api/police/session", { mode: "diagnostic" })).session;
    assert.ok(active.question.id.startsWith(questionId));
    assert.equal(Object.keys(active.question.options).length, alternatives);
    assert.equal(active.question.correctAnswer, undefined);
    const [firstRow] = await sql`select correct_answer_json from locus.question_bank where id=${active.question.id}`;
    const correctOption = JSON.parse(firstRow.correct_answer_json);
    const first = await ok("/api/police/attempt", { sessionId: active.id, questionId: active.question.id, answer: correctOption, confidence: 3 });
    assert.ok(points.some((value) => Math.abs(first.attempt.rawScore - value) < 1e-9));
    const next = first.session.nextQuestion;
    const [secondRow] = await sql`select correct_answer_json from locus.question_bank where id=${next.id}`;
    const incorrectOption = Object.keys(next.options).find((key) => key !== JSON.parse(secondRow.correct_answer_json));
    await ok("/api/police/attempt", { sessionId: active.id, questionId: next.id, answer: incorrectOption, confidence: 5 });
    assert.ok((await ok("/api/police/errors")).errors.some((row) => row.questionId === next.id && row.confidence === 5));
  }
  const endpoint = "/api/sede-nova/simulations";
  const book = await ok(endpoint);
  assert.equal(book.papers[0].length, 40);
  assert.equal(book.papers[0][0].correctAnswer, undefined);
  const sedeAttempt = { runId: randomUUID(), seconds: 3600, version: 1, answers: Array(40).fill(null) };
  assert.equal((await ok(endpoint, sedeAttempt)).result.passed, false);
  await ok(endpoint, sedeAttempt);
  assert.equal((await ok(endpoint)).history.length, 1);
});
