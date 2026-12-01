import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { knowledgeReviews, learningErrors, objectiveAttempts, objectiveSessions } from "@/db/schema";
import { buildDiagnosticQuestions } from "@/lib/adaptive-engine.mjs";
import { buildMemoryPlan, selectQuestionsForTopics } from "@/lib/memory-engine.mjs";
import { ensurePoliceCatalog, getActivePoliceProgram } from "@/lib/police-context";
import { getPoliceProgramByTrackId, getPoliceQuestion, policeQuestions, publicQuestion } from "@/lib/police-data";
import { ensureUser } from "@/lib/user-context";
import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { lockLearner } from "@/lib/study-write";

function serializeSession(session: typeof objectiveSessions.$inferSelect) {
  const questionIds = JSON.parse(session.questionIdsJson) as string[];
  const currentIndex = Math.min(session.currentIndex, questionIds.length - 1);
  return {
    id: session.id, mode: session.sessionType, status: session.status, currentIndex: session.currentIndex,
    total: questionIds.length, question: publicQuestion(getPoliceQuestion(questionIds[currentIndex] ?? "")),
    canGoBack: session.currentIndex > 0,
  };
}

export async function GET(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return unauthorized();
  const USER_ID = user.id;
  try {
    const requested = new URL(request.url).searchParams.get("mode");
    const topicId = new URL(request.url).searchParams.get("topicId");
    const mode = requested === "diagnostic" ? "diagnostic" : requested === "review" ? `review:${topicId ?? "all"}` : "daily";
    const db = getDb();
    await ensureUser(db, user);
    await ensurePoliceCatalog(db);
    const program = await getActivePoliceProgram(db, USER_ID);
    const [active] = await db.select().from(objectiveSessions).where(and(
      eq(objectiveSessions.userId, USER_ID), eq(objectiveSessions.examTargetId, program.targetId),
      eq(objectiveSessions.sessionType, mode), eq(objectiveSessions.status, "active"),
    )).orderBy(desc(objectiveSessions.updatedAt)).limit(1);
    return Response.json({ session: active ? serializeSession(active) : null }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Sessão indisponível" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return unauthorized();
  const USER_ID = user.id;
  try {
    const payload = await request.json() as { mode?: string; minutes?: number; restart?: boolean; topicId?: string; subjectId?: string; count?: number };
    const supported = ["diagnostic", "review", "daily", "subject", "topic", "random", "wrong", "due", "set"];
    const requestedMode = supported.includes(payload.mode ?? "") ? payload.mode! : "daily";
    const count = [10, 20].includes(payload.count ?? 0) ? payload.count! : 10;
    const mode = requestedMode === "review" ? `review:${payload.topicId ?? "all"}` : requestedMode === "subject" ? `subject:${payload.subjectId ?? "all"}:${count}` : requestedMode === "topic" ? `topic:${payload.topicId ?? "all"}:${count}` : requestedMode === "set" || requestedMode === "random" ? `${requestedMode}:${count}` : requestedMode;
    const db = getDb();
    const now = new Date();
    await ensureUser(db, user, now);
    await ensurePoliceCatalog(db, now);
    return await db.transaction(async (tx) => {
      const learner = await lockLearner(tx, USER_ID);
      const program = getPoliceProgramByTrackId(learner.activeTrackId);
      if (!program) return Response.json({ error: "Selecione um objetivo de questões" }, { status: 409 });
      const isOabFirst = program.trackId === "oab-first-phase";
      if (!isOabFirst && !["diagnostic", "daily", "review"].includes(requestedMode)) return Response.json({ error: "Modo indisponível para este objetivo" }, { status: 400 });
      if (!payload.restart) {
        const [active] = await tx.select().from(objectiveSessions).where(and(eq(objectiveSessions.userId, USER_ID), eq(objectiveSessions.examTargetId, program.targetId), eq(objectiveSessions.sessionType, mode), eq(objectiveSessions.status, "active"))).orderBy(desc(objectiveSessions.updatedAt)).limit(1);
        if (active) return Response.json({ session: serializeSession(active), resumed: true });
      }
      let selected = buildDiagnosticQuestions(program.questions, isOabFirst ? Math.min(20, program.questions.length) : 20);
      if (mode === "daily") {
        const [reviews, attempts, errors] = await Promise.all([
          tx.select().from(knowledgeReviews).where(and(eq(knowledgeReviews.userId, USER_ID), isNull(knowledgeReviews.completedAt))),
          tx.select().from(objectiveAttempts).where(eq(objectiveAttempts.userId, USER_ID)),
          tx.select().from(learningErrors).where(and(eq(learningErrors.userId, USER_ID), isNull(learningErrors.resolvedAt))),
        ]);
        selected = buildMemoryPlan({ questions: program.questions, allQuestions: policeQuestions, reviews, attempts, errors: errors.filter((row) => program.questions.some((question) => question.id === row.questionId)), minutes: Math.max(3, Math.min(120, Number(payload.minutes) || learner.dailyMinutes)), examDate: learner.goalDate ?? program.expansion?.examDate ?? (isOabFirst ? "2027-01-10" : null), topicWeights: program.topicWeights, now }).questions.map((entry: { question: (typeof program.questions)[number] }) => entry.question);
      }
      if (mode.startsWith("review:")) {
        const history = await tx.select().from(objectiveAttempts).where(eq(objectiveAttempts.userId, USER_ID));
        const focus = payload.topicId ? program.questions.filter((question) => [...question.topicIds, ...(question.subtopicIds ?? [])].includes(payload.topicId!)) : [];
        const related = focus.length ? program.questions.filter((question) => question.subjectId === focus[0].subjectId) : program.questions;
        const pool = related.length >= 3 ? related : program.questions;
        selected = selectQuestionsForTopics({ topics: [{ id: payload.topicId ?? "", subjectId: focus[0]?.subjectId }], questions: pool, attempts: history, count: Math.min(6, Math.max(3, pool.length)), now, allowRecentFocus: true });
      }
      if (isOabFirst && ["subject", "topic", "random", "set", "wrong", "due"].includes(requestedMode)) {
        let pool = program.questions;
        if (requestedMode === "subject") pool = pool.filter((question) => question.subjectId === payload.subjectId);
        if (requestedMode === "topic") pool = pool.filter((question) => question.topicIds.includes(payload.topicId ?? ""));
        if (requestedMode === "wrong") {
          const errors = await tx.select().from(learningErrors).where(and(eq(learningErrors.userId, USER_ID), isNull(learningErrors.resolvedAt)));
          const ids = new Set(errors.map((row) => row.questionId)); pool = pool.filter((question) => ids.has(question.id));
        }
        if (requestedMode === "due") {
          const dueReviews = await tx.select().from(knowledgeReviews).where(and(eq(knowledgeReviews.userId, USER_ID), isNull(knowledgeReviews.completedAt)));
          const ids = new Set(dueReviews.filter((row) => row.scheduledFor <= now).map((row) => row.knowledgeNodeId));
          pool = pool.filter((question) => question.topicIds.some((id) => ids.has(id)));
        }
        if (requestedMode === "random") pool = [...pool].sort(() => Math.random() - 0.5);
        selected = buildDiagnosticQuestions(pool, Math.min(count, pool.length));
      }
      if (!selected.length) {
        const message = mode === "due" ? "Você está em dia com as revisões." : mode === "wrong" ? "Nenhuma questão errada pendente." : "Ainda não há questões para este assunto.";
        return Response.json({ error: message }, { status: 422 });
      }
      if (payload.restart) await tx.update(objectiveSessions).set({ status: "abandoned", updatedAt: now }).where(and(eq(objectiveSessions.userId, USER_ID), eq(objectiveSessions.examTargetId, program.targetId), eq(objectiveSessions.sessionType, mode), eq(objectiveSessions.status, "active")));
      const id = crypto.randomUUID();
      const session = { id, userId: USER_ID, examTargetId: program.targetId, sessionType: mode, questionIdsJson: JSON.stringify(selected.map((question) => question.id)), currentIndex: 0, status: "active", createdAt: now, updatedAt: now, completedAt: null };
      await tx.insert(objectiveSessions).values(session);
      return Response.json({ session: serializeSession(session), resumed: false }, { status: 201 });
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Não foi possível iniciar a sessão" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return unauthorized();
  const USER_ID = user.id;
  try {
    const payload = await request.json() as { sessionId?: string; index?: number };
    if (!payload.sessionId || !Number.isInteger(payload.index) || Number(payload.index) < 0) return Response.json({ error: "Navegação inválida" }, { status: 400 });
    const db = getDb();
    const [session] = await db.select().from(objectiveSessions).where(and(eq(objectiveSessions.id, payload.sessionId), eq(objectiveSessions.userId, USER_ID))).limit(1);
    if (!session) return Response.json({ error: "Sessão não encontrada" }, { status: 404 });
    const index = Number(payload.index);
    if (index >= session.currentIndex) return Response.json({ error: "A questão ainda não foi respondida" }, { status: 409 });
    return Response.json({ session: { ...serializeSession({ ...session, currentIndex: index }), readOnly: true } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Navegação indisponível" }, { status: 500 });
  }
}
