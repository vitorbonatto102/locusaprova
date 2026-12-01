import { and, asc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { knowledgeMastery, knowledgeReviews, learningErrors, objectiveAttempts, objectiveSessions } from "@/db/schema";
import { classifyObjectiveError, scoreObjective } from "@/lib/adaptive-engine.mjs";
import { objectiveMemoryByNode } from "@/lib/memory-engine.mjs";
import { ensurePoliceCatalog } from "@/lib/police-context";
import { getPoliceProgramByTargetId, getPoliceQuestion, policeQuestions, publicQuestion } from "@/lib/police-data";
import { ensureUser } from "@/lib/user-context";
import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { lockLearner } from "@/lib/study-write";
import { newExamAnswerPoints } from "@/data/concursos-2026/notices";

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return unauthorized();
  const USER_ID = user.id;
  try {
    const payload = await request.json() as { sessionId?: string; questionId?: string; answer?: boolean | string | null; confidence?: number; durationSeconds?: number };
    const question = payload.questionId ? getPoliceQuestion(payload.questionId) : null;
    if (!question || !payload.sessionId) return Response.json({ error: "Questão ou sessão inválida" }, { status: 400 });
    const confidence = Number(payload.confidence);
    if (!Number.isInteger(confidence) || confidence < 1 || confidence > 5) return Response.json({ error: "Informe a confiança de 1 a 5" }, { status: 400 });
    const answer = question.type === "multiple_choice"
      ? typeof payload.answer === "string" && Object.hasOwn(question.options ?? {}, payload.answer) ? payload.answer : null
      : typeof payload.answer === "boolean" ? payload.answer : null;
    if (answer === null) return Response.json({ error: "Escolha uma resposta válida" }, { status: 400 });
    const isCorrect = answer === question.correctAnswer;
    const category = classifyObjectiveError({ isCorrect, confidence });
    const db = getDb();
    const now = new Date();
    await ensureUser(db, user, now);
    await ensurePoliceCatalog(db, now);
    return await db.transaction(async (tx) => {
      const learner = await lockLearner(tx, USER_ID);
      const [session] = await tx.select().from(objectiveSessions).where(and(eq(objectiveSessions.id, payload.sessionId!), eq(objectiveSessions.userId, USER_ID))).limit(1);
      if (!session) return Response.json({ error: "Sessão indisponível" }, { status: 404 });
      const ids = JSON.parse(session.questionIdsJson) as string[];
      const program = getPoliceProgramByTargetId(session.examTargetId);
      if (!program || program.trackId !== learner.activeTrackId || !program.questions.some((item) => item.id === question.id)) return Response.json({ error: "Questão fora do objetivo ativo" }, { status: 409 });
      const attemptId = `objective:${session.id}:${question.id}`;
      const [saved] = await tx.select().from(objectiveAttempts).where(and(eq(objectiveAttempts.id, attemptId), eq(objectiveAttempts.userId, USER_ID))).limit(1);
      if (saved) {
        const [review] = await tx.select().from(knowledgeReviews).where(eq(knowledgeReviews.id, `${attemptId}:${question.topicIds[0]}`));
        return result(saved, session.currentIndex, review?.scheduledFor ?? null, 200);
      }
      if (session.status !== "active" || ids[session.currentIndex] !== question.id) return Response.json({ error: "Atualize a sessão para continuar da questão atual" }, { status: 409 });
      const rawScore = program.expansion
        ? isCorrect ? newExamAnswerPoints(program.expansion, question.subjectId) : 0
        : scoreObjective({ strategy: program.notice.objectiveExam.scoringStrategy, answer, correctAnswer: question.correctAnswer });
      const attempt = { id: attemptId, userId: USER_ID, examTargetId: session.examTargetId, questionId: question.id, sessionType: session.sessionType, answerJson: JSON.stringify(answer), isCorrect, rawScore, confidence, durationSeconds: Math.trunc(Math.max(0, Math.min(3600, Number(payload.durationSeconds) || 0))), errorCategory: category, createdAt: now };
      await tx.insert(objectiveAttempts).values(attempt);
      const history = await tx.select().from(objectiveAttempts).where(eq(objectiveAttempts.userId, USER_ID));
      const memory = objectiveMemoryByNode(history, policeQuestions);
      if (isCorrect) {
        await tx.update(learningErrors).set({ resolvedAt: now, updatedAt: now }).where(and(eq(learningErrors.userId, USER_ID), eq(learningErrors.questionId, question.id), isNull(learningErrors.resolvedAt)));
      }
      let earliestReviewMs = Number.POSITIVE_INFINITY;
      for (const nodeId of new Set([...question.topicIds, ...(question.subtopicIds ?? [])])) {
        await tx.update(knowledgeReviews).set({ completedAt: now }).where(and(eq(knowledgeReviews.userId, USER_ID), eq(knowledgeReviews.knowledgeNodeId, nodeId), isNull(knowledgeReviews.completedAt)));
        const [prior] = await tx.select().from(knowledgeMastery).where(and(eq(knowledgeMastery.userId, USER_ID), eq(knowledgeMastery.knowledgeNodeId, nodeId))).limit(1);
        const next = memory.get(nodeId);
        if (!next) continue;
        const [pendingError] = await tx.select().from(learningErrors).where(and(eq(learningErrors.userId, USER_ID), eq(learningErrors.knowledgeNodeId, nodeId), isNull(learningErrors.resolvedAt))).orderBy(asc(learningErrors.nextReviewAt)).limit(1);
        const reviewAt = pendingError && pendingError.nextReviewAt < next.nextReviewAt ? pendingError.nextReviewAt : next.nextReviewAt;
        earliestReviewMs = Math.min(earliestReviewMs, reviewAt.getTime());
        const progress = { mastery: next.strength, stabilityDays: next.stabilityDays, evidenceCount: next.evidenceCount, state: next.state, nextReviewAt: reviewAt, lastReviewedAt: now, updatedAt: now };
        await tx.insert(knowledgeMastery).values({ id: prior?.id ?? crypto.randomUUID(), userId: USER_ID, knowledgeNodeId: nodeId, ...progress }).onConflictDoUpdate({ target: [knowledgeMastery.userId, knowledgeMastery.knowledgeNodeId], set: progress });
        await tx.insert(knowledgeReviews).values({ id: `${attemptId}:${nodeId}`, userId: USER_ID, knowledgeNodeId: nodeId, questionId: question.id, reason: isCorrect ? "spaced-repetition" : category ?? "error", scheduledFor: reviewAt, completedAt: null, createdAt: now });
        if (!isCorrect && nodeId === question.topicIds[0]) await tx.insert(learningErrors).values({ id: crypto.randomUUID(), userId: USER_ID, attemptId, questionId: question.id, knowledgeNodeId: nodeId, category: category ?? "knowledge-gap", suggestedCategory: category ?? "knowledge-gap", confidence, suspectedMisconception: question.misconception, nextReviewAt: next.nextReviewAt, resolvedAt: null, createdAt: now, updatedAt: now });
      }
      const nextIndex = Math.min(ids.length, session.currentIndex + 1);
      const complete = nextIndex >= ids.length;
      await tx.update(objectiveSessions).set({ currentIndex: nextIndex, status: complete ? "completed" : "active", updatedAt: now, completedAt: complete ? now : null }).where(and(eq(objectiveSessions.id, session.id), eq(objectiveSessions.userId, USER_ID)));
      return result(attempt, nextIndex, Number.isFinite(earliestReviewMs) ? new Date(earliestReviewMs) : null, 201);

      function result(record: typeof objectiveAttempts.$inferSelect, index: number, reviewAt: Date | null, status: number) {
        const complete = index >= ids.length;
        return Response.json({
        attempt: { id: record.id, answer: JSON.parse(record.answerJson), correctAnswer: question!.correctAnswer, isCorrect: record.isCorrect, rawScore: record.rawScore, confidence: record.confidence, category: record.errorCategory },
        feedback: { explanation: question!.explanation, decisionPoint: question!.decisionPoint, misconception: question!.misconception, source: question!.source, isOfficial: question!.isOfficial },
        review: { nextReviewAt: reviewAt?.toISOString() ?? null, reason: record.isCorrect ? "Revisão espaçada" : record.confidence >= 4 ? "Erro com alta confiança: revisão antecipada" : "Erro registrado" },
        session: { complete, currentIndex: index, total: ids.length, nextQuestion: complete ? null : publicQuestion(getPoliceQuestion(ids[index])) },
        }, { status });
      }
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Não foi possível registrar a resposta" }, { status: 500 });
  }
}
