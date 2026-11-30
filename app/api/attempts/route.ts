import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { attempts, errorLog, mastery, trainingSessions } from "@/db/schema";
import exercises from "@/data/exercises.json";
import units from "@/data/exam-units.json";
import confusionPairs from "@/data/confusion-pairs.json";
import adaptiveDrills from "@/data/oab-penal/adaptive-drills.json";
import { resolveTrainingItem } from "@/lib/corpus.mjs";
import { classifyError, evaluateRubric } from "@/lib/learning.mjs";
import { penalMemoryBySkill } from "@/lib/memory-engine.mjs";
import { ensureUser, getActiveTrackId } from "@/lib/user-context";
import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { lockLearner } from "@/lib/study-write";

function message(error: unknown) {
  const text = error instanceof Error ? error.message : "Erro inesperado";
  return text.includes("no such table") ? "O banco ainda não recebeu as migrações. Publique novamente para aplicá-las." : text;
}

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return unauthorized();
  const USER_ID = user.id;
  try {
    const db = getDb();
    const trackId = await getActiveTrackId(db, USER_ID);
    const rows = await db.select().from(attempts).where(and(eq(attempts.userId, USER_ID), eq(attempts.trackId, trackId))).orderBy(desc(attempts.createdAt)).limit(30);
    return Response.json({ attempts: rows });
  } catch (error) {
    return Response.json({ error: message(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return unauthorized();
  const USER_ID = user.id;
  try {
    const payload = await request.json() as { exerciseId?: string; answer?: string; confidence?: number; durationSeconds?: number; sessionId?: string };
    const legacy = exercises.find((item) => item.id === payload.exerciseId);
    const generated = payload.exerciseId ? resolveTrainingItem(payload.exerciseId, units, confusionPairs, exercises, adaptiveDrills) : null;
    const exercise = generated ?? legacy;
    const answer = typeof payload.answer === "string" ? payload.answer.trim() : "";
    if (!exercise || !answer) return Response.json({ error: "Exercício e resposta são obrigatórios." }, { status: 400 });
    const confidence = Math.max(1, Math.min(5, Number(payload.confidence) || 3));
    const evaluation = evaluateRubric(answer, exercise.rubric, exercise.answer);
    const category = classifyError(evaluation, confidence);
    const now = new Date();
    const skillIds = generated?.skillIds?.length ? generated.skillIds : [exercise.id];
    const db = getDb();

    await ensureUser(db, user, now);
    return await db.transaction(async (tx) => {
      const { activeTrackId: trackId } = await lockLearner(tx, USER_ID);
      if (trackId !== "oab-second-phase-penal") return Response.json({ error: "Selecione a OAB 2ª fase Penal" }, { status: 409 });
      const id = payload.sessionId ? `penal:${payload.sessionId}:${exercise.id}` : crypto.randomUUID();
      if (payload.sessionId) {
        const [saved] = await tx.select({ feedback: attempts.feedbackJson }).from(attempts).where(and(eq(attempts.id, id), eq(attempts.userId, USER_ID)));
        if (saved?.feedback) return Response.json(JSON.parse(saved.feedback).submission);
        const [session] = await tx.select().from(trainingSessions).where(and(eq(trainingSessions.id, payload.sessionId), eq(trainingSessions.userId, USER_ID), eq(trainingSessions.trackId, trackId), eq(trainingSessions.status, "active")));
        if (!session || !JSON.parse(session.activityIdsJson).includes(exercise.id)) return Response.json({ error: "Atividade fora da sessão" }, { status: 409 });
      }
      const historical = await tx.select().from(attempts).where(and(eq(attempts.userId, USER_ID), eq(attempts.trackId, trackId)));
      const memory = penalMemoryBySkill([...historical, { id, exerciseId: exercise.id, score: evaluation.score, maxScore: evaluation.maxScore, confidence, createdAt: now }],
        (exerciseId: string) => resolveTrainingItem(exerciseId, units, confusionPairs, exercises, adaptiveDrills) ?? (exercises.find((item) => item.id === exerciseId) ? { skillIds: [exerciseId], kind: "legacy" } : null));
      const schedules = [];
      for (const skillId of skillIds) {
        const masteryId = `${USER_ID}:${trackId}:${skillId}`;
        const [prior] = await tx.select().from(mastery).where(and(eq(mastery.userId, USER_ID), eq(mastery.trackId, trackId), eq(mastery.skillId, skillId))).limit(1);
        const next = memory.get(skillId);
        if (!next) continue;
        const schedule = { mastery: next.strength, stabilityDays: next.stabilityDays, nextReviewAt: next.nextReviewAt, state: next.state,
          intervalDays: (next.nextReviewAt.getTime() - now.getTime()) / 86_400_000, highConfidenceError: evaluation.ratio < 0.6 && confidence >= 4 };
        schedules.push({ skillId, ...schedule });
        await tx.insert(mastery).values({
          id: prior?.id ?? masteryId, userId: USER_ID, trackId, skillId, mastery: schedule.mastery,
          stabilityDays: schedule.stabilityDays, state: schedule.state, nextReviewAt: schedule.nextReviewAt, lastReviewedAt: now,
        }).onConflictDoUpdate({ target: mastery.id, set: { mastery: schedule.mastery, stabilityDays: schedule.stabilityDays, state: schedule.state, nextReviewAt: schedule.nextReviewAt, lastReviewedAt: now } });
      }
      const schedule = schedules.reduce((earliest, item) => !earliest || item.nextReviewAt < earliest.nextReviewAt ? item : earliest, schedules[0]);

      const pointsLeft = Math.max(0, Math.round((evaluation.maxScore - evaluation.score) * 100) / 100);
      const correctiveActivity = category === "erro-de-alta-confianca" ? "Não Confunda" : category === "fundamentacao" ? "Complete a Fundamentação" : category === "consequencia-pedido" ? "Fato → tese → pedido" : "Caça à Tese";
      const submission = { evaluation, pointsLeft, correctiveActivity, skillSchedules: schedules, schedule, category };
      await tx.insert(attempts).values({
        id, userId: USER_ID, trackId, exerciseId: exercise.id, thesisId: generated?.thesisIds?.[0] ?? null, kind: exercise.kind,
        answer, score: evaluation.score, maxScore: evaluation.maxScore,
        confidence, durationSeconds: Math.max(0, Number(payload.durationSeconds) || 0),
        feedbackJson: JSON.stringify({ ...evaluation, submission }), createdAt: now,
      });

      if (evaluation.ratio < 0.8) {
        await tx.insert(errorLog).values({
          id: crypto.randomUUID(), userId: USER_ID, trackId, exerciseId: exercise.id, thesisId: generated?.thesisIds?.[0] ?? null, category, confidence,
          excerpt: answer.slice(0, 280), resolved: false, nextReviewAt: schedule.nextReviewAt, createdAt: now,
        });
      } else {
        await tx.update(errorLog).set({ resolved: true }).where(and(eq(errorLog.userId, USER_ID), eq(errorLog.trackId, trackId), eq(errorLog.exerciseId, exercise.id), eq(errorLog.resolved, false)));
      }
      return Response.json(submission, { status: 201 });
    });
  } catch (error) {
    return Response.json({ error: message(error) }, { status: 500 });
  }
}
