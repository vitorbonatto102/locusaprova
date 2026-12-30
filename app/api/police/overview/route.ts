import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { knowledgeReviews, learningErrors, objectiveAttempts, objectiveSessions, simulations, users } from "@/db/schema";
import { aggregateKnowledgeTree, buildReviewCards, countKnowledgeTree, overlapExamTargets } from "@/lib/adaptive-engine.mjs";
import { buildMemoryPlan, memoryStatus, memoryTimelineByDay } from "@/lib/memory-engine.mjs";
import { ensurePoliceCatalog, getActivePoliceProgram } from "@/lib/police-context";
import { PF_TARGET_ID, policeQuestions, policeTargets } from "@/lib/police-data";
import { ensureUser } from "@/lib/user-context";
import { getAuthenticatedUser, unauthorized } from "@/lib/auth";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return unauthorized();
  const USER_ID = user.id;
  try {
    const db = getDb();
    const now = new Date();
    await ensureUser(db, user, now);
    await ensurePoliceCatalog(db, now);
    const program = await getActivePoliceProgram(db, USER_ID);
    const target = policeTargets.targets.find((item) => item.id === program.targetId)!;
    const topicIds = new Set(target.knowledgeNodeIds);
    const questionIds = new Set(program.questions.map((question) => question.id));
    const isOab = program.trackId === "oab-first-phase";
    const [reviews, attempts, errors, [diagnostic], [learner], diagnosticAttempts, [lastSimulation]] = await Promise.all([
      db.select().from(knowledgeReviews).where(and(eq(knowledgeReviews.userId, USER_ID), isNull(knowledgeReviews.completedAt))).orderBy(knowledgeReviews.scheduledFor),
      db.select().from(objectiveAttempts).where(eq(objectiveAttempts.userId, USER_ID)).orderBy(desc(objectiveAttempts.createdAt)),
      db.select().from(learningErrors).where(and(eq(learningErrors.userId, USER_ID), isNull(learningErrors.resolvedAt))).orderBy(learningErrors.nextReviewAt),
      db.select().from(objectiveSessions).where(and(eq(objectiveSessions.userId, USER_ID), eq(objectiveSessions.examTargetId, program.targetId), eq(objectiveSessions.sessionType, "diagnostic"))).orderBy(desc(objectiveSessions.updatedAt)).limit(1),
      db.select({ goalDate: users.goalDate, dailyMinutes: users.dailyMinutes }).from(users).where(eq(users.id, USER_ID)),
      isOab ? db.select().from(objectiveAttempts).where(and(eq(objectiveAttempts.userId, USER_ID), eq(objectiveAttempts.examTargetId, program.targetId), eq(objectiveAttempts.sessionType, "diagnostic"))).orderBy(desc(objectiveAttempts.createdAt)).limit(20) : [],
      isOab ? db.select({ score: simulations.totalScore, createdAt: simulations.createdAt }).from(simulations).where(and(eq(simulations.userId, USER_ID), eq(simulations.trackId, program.trackId))).orderBy(desc(simulations.createdAt)).limit(1) : [],
    ]);
    const relevantReviews = reviews.filter((review) => topicIds.has(review.knowledgeNodeId));
    const relevantErrors = errors.filter((error) => questionIds.has(error.questionId));
    const plan = buildMemoryPlan({ questions: program.questions, allQuestions: policeQuestions, reviews: relevantReviews, attempts, errors: relevantErrors, minutes: Math.min(120, learner?.dailyMinutes ?? 30), examDate: learner?.goalDate ?? program.expansion?.examDate ?? (isOab ? "2027-01-10" : null), topicWeights: program.topicWeights, now });
    const targetAttempts = attempts.filter((attempt) => attempt.examTargetId === program.targetId);
    const score = targetAttempts.slice(0, 80).reduce((total, attempt) => total + attempt.rawScore, 0);
    const correct = targetAttempts.slice(0, 80).filter((attempt) => attempt.isCorrect).length;
    const memoryRows = [...plan.memory].map(([knowledgeNodeId, row]) => ({ knowledgeNodeId, mastery: row.strength, stabilityDays: row.stabilityDays, evidenceCount: row.evidenceCount, state: memoryStatus(row, now), nextReviewAt: row.nextReviewAt, lastReviewedAt: row.lastReviewedAt }));
    const measured = memoryRows.filter((row) => topicIds.has(row.knowledgeNodeId) && row.evidenceCount > 0);
    const dueCount = new Set(relevantReviews.filter((review) => review.scheduledFor <= now).map((review) => review.knowledgeNodeId)).size;
    const reference = policeTargets.targets.find((item) => item.id === (program.targetId === PF_TARGET_ID ? "prf-2021" : PF_TARGET_ID))!;
    const overlap = overlapExamTargets(reference, target);
    const priorNodes = new Set(policeTargets.targets.filter((item) => item.id !== program.targetId && item.status === "active").flatMap((item) => item.knowledgeNodeIds));
    const transferable = [...topicIds].filter((id) => priorNodes.has(id) && plan.memory.get(id)?.state === "consolidated").map((id) => ({ id, name: nodeNamesFor(program, id), mastery: plan.memory.get(id)?.strength ?? null }));
    const nodeNames = new Map(program.notice.knowledgeTree.flatMap((subject) => subject.topics.map((topic) => [topic.id, topic.name])));
    const reviewCards = buildReviewCards({ tree: program.notice.knowledgeTree, questions: program.questions, mastery: memoryRows, reviews: relevantReviews, errors: relevantErrors, includeShort: isOab || program.institutionId === "prefeitura-sede-nova", now });
    const topicQuestionCounts = new Map<string, number>();
    for (const question of program.questions) {
      for (const id of question.topicIds) topicQuestionCounts.set(id, (topicQuestionCounts.get(id) ?? 0) + 1);
    }
    const treeWithCoverage = program.notice.knowledgeTree.map((subject) => ({
      ...subject, topics: subject.topics.map((topic) => ({ ...topic, questionCount: topicQuestionCounts.get(topic.id) ?? 0,
        subtopicStates: topic.subtopics.map((name, index) => ({ name, state: memoryStatus(plan.memory.get(`${topic.id}--${index + 1}`), now) })) })),
    }));
    const questionById = new Map(program.questions.map((question) => [question.id, question]));
    const subjectPerformance = program.notice.knowledgeTree.map((subject) => {
      const rows = targetAttempts.slice(0, 80).filter((attempt) => questionById.get(attempt.questionId)?.subjectId === subject.id);
      return { id: subject.id, name: subject.name, attempts: rows.length, correct: rows.filter((row) => row.isCorrect).length };
    });
    const dailyPerformance = Object.values(targetAttempts.slice(0, 80).reduce<Record<string, { date: string; attempts: number; correct: number }>>((acc, attempt) => {
      const date = attempt.createdAt.toISOString().slice(0, 10);
      acc[date] ??= { date, attempts: 0, correct: 0 };
      acc[date].attempts += 1; if (attempt.isCorrect) acc[date].correct += 1;
      return acc;
    }, {})).sort((a, b) => a.date.localeCompare(b.date));
    const diagnosticRows = diagnostic?.status === "completed"
      ? [...new Map(diagnosticAttempts.filter((row) => row.createdAt >= diagnostic.createdAt).reverse().map((row) => [row.questionId, row])).values()]
      : [];
    const estimatedScore = diagnosticRows.length >= 10
      ? Math.round(80 * diagnosticRows.filter((attempt) => attempt.isCorrect).length / diagnosticRows.length) : null;
    return Response.json({
      target: { id: program.targetId, label: target.label, board: program.notice.board, year: "year" in program.notice ? program.notice.year : 2025, referenceLabel: "referenceLabel" in program.notice ? program.notice.referenceLabel : target.label },
      notice: {
        title: program.notice.title, sourceUrl: program.notice.source.sourceUrl, totalItems: program.notice.objectiveExam.totalItems,
        durationMinutes: program.notice.objectiveExam.durationMinutes, blocks: program.notice.objectiveExam.blocks,
        minimumTotalScore: program.notice.objectiveExam.minimumTotalScore, discursive: program.notice.discursiveExam,
        subjects: program.notice.subjectsInNotice, stages: program.notice.stages, scoring: program.notice.objectiveExam.scoring,
      },
      diagnostic: { status: diagnostic?.status ?? "not_started", currentIndex: diagnostic?.currentIndex ?? 0, total: diagnostic ? JSON.parse(diagnostic.questionIdsJson).length : Math.min(20, program.questions.length) },
      stats: {
        attempts: targetAttempts.length, correct, rawScore: score, dueReviews: dueCount, openErrors: relevantErrors.length,
        measuredTopics: measured.length,
        observedMastery: measured.length ? measured.reduce((sum, row) => sum + row.mastery, 0) / measured.length : null,
      },
      knowledge: { counts: countKnowledgeTree(treeWithCoverage), subjects: aggregateKnowledgeTree(treeWithCoverage, memoryRows) },
      memory: { consolidated: measured.filter((row) => row.state === "consolidated").length, atRisk: measured.filter((row) => row.state === "at-risk").length, relearn: measured.filter((row) => ["relearn", "misconception"].includes(row.state)).length, unstable: measured.filter((row) => row.state === "unstable").length },
      plan: plan.questions.map((entry: { question: { id: string; subjectId: string; topicIds: string[] }; topicId: string; reason: string; reasons: string[] }) => ({ questionId: entry.question.id, subjectId: entry.question.subjectId, topicIds: entry.question.topicIds, topicId: entry.topicId, reason: program.expansion ? entry.reasons.slice(0, 2).join(" · ") || entry.reason : entry.reason, reasons: entry.reasons })),
      reviewCards,
      performance: { subjects: subjectPerformance, evolution: dailyPerformance, retentionEvolution: memoryTimelineByDay({ attempts, questions: policeQuestions, nodeIds: topicIds, now }), estimatedScore, estimatedFrom: diagnosticRows.length, lastSimulation: lastSimulation ?? null, recurringErrors: Object.entries(relevantErrors.reduce<Record<string, number>>((acc, error) => { acc[error.knowledgeNodeId] = (acc[error.knowledgeNodeId] ?? 0) + 1; return acc; }, {})).filter(([, count]) => count > 1).map(([id, count]) => ({ id, name: nodeNames.get(id) ?? id, count })) },
      comparison: { referenceTarget: reference.label, currentTarget: target.label, overlapRatio: overlap.overlapRatio, shared: overlap.shared.map((id: string) => ({ id, name: nodeNames.get(id) ?? id })), newNodes: overlap.newNodes.map((id: string) => ({ id, name: nodeNames.get(id) ?? id })), noLongerRequired: overlap.noLongerRequired },
      transfer: { known: transferable, newNodes: [...topicIds].filter((id) => !priorNodes.has(id)).map((id) => ({ id, name: nodeNames.get(id) ?? id })) },
      errors: relevantErrors.slice(0, 6),
    }, { headers: { "cache-control": "no-store, max-age=0" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Resumo indisponível" }, { status: 500 });
  }
}

function nodeNamesFor(program: Awaited<ReturnType<typeof getActivePoliceProgram>>, id: string) {
  return program.notice.knowledgeTree.flatMap((subject) => subject.topics).find((topic) => topic.id === id)?.name ?? id;
}
