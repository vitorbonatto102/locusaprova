import { and, desc, eq, gte, isNull, lt, lte, or } from "drizzle-orm";
import { getDb } from "@/db";
import { attempts, errorLog, knowledgeReviews, learningErrors, mastery, objectiveAttempts, studyGoals, studyPlanActivities, studyPlanSettings, users } from "@/db/schema";
import units from "@/data/exam-units.json";
import exercises from "@/data/exercises.json";
import confusionPairs from "@/data/confusion-pairs.json";
import adaptiveDrills from "@/data/oab-penal/adaptive-drills.json";
import taxonomy from "@/data/taxonomy.json";
import { addDays, buildStudyWeek, dateAtNoon, dateKey, normalizePlanSettings, progressSummary } from "@/lib/adaptive-study-plan.mjs";
import { resolveTrainingItem } from "@/lib/corpus.mjs";
import { buildMemoryPlan, memoryStatus, penalMemoryBySkill } from "@/lib/memory-engine.mjs";
import { getPoliceProgramByTrackId, policeQuestions } from "@/lib/police-data";
import { ensurePoliceCatalog } from "@/lib/police-context";
import { getStudyTrack } from "@/lib/study-track";
import { ensureUser } from "@/lib/user-context";
import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { lockLearner } from "@/lib/study-write";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function parseWeekdays(value: string) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [1, 2, 3, 4, 5];
  } catch {
    return [1, 2, 3, 4, 5];
  }
}

function metadata(value: string) {
  try { return JSON.parse(value); } catch { return {}; }
}

function serializeSettings(row: typeof studyPlanSettings.$inferSelect) {
  return { examDate: row.examDate, dailyMinutes: row.dailyMinutes, availableWeekdays: parseWeekdays(row.availableWeekdaysJson), preparationLevel: row.preparationLevel };
}

async function focusForTrack(db: ReturnType<typeof getDb>, userId: string, trackId: string, examDate: string, now: Date) {
  const program = getPoliceProgramByTrackId(trackId);
  if (program) {
    await ensurePoliceCatalog(db, now);
    const questionIds = new Set(program.questions.map((question) => question.id));
    const [history, reviews, errors] = await Promise.all([
      db.select().from(objectiveAttempts).where(eq(objectiveAttempts.userId, userId)).orderBy(desc(objectiveAttempts.createdAt)),
      db.select().from(knowledgeReviews).where(and(eq(knowledgeReviews.userId, userId), isNull(knowledgeReviews.completedAt))),
      db.select().from(learningErrors).where(and(eq(learningErrors.userId, userId), isNull(learningErrors.resolvedAt))),
    ]);
    const plan = buildMemoryPlan({ questions: program.questions, allQuestions: policeQuestions, attempts: history, reviews, errors: errors.filter((row) => questionIds.has(row.questionId)), minutes: 120, examDate, topicWeights: program.topicWeights, now });
    const names = new Map<string, string>();
    for (const subject of program.notice.knowledgeTree) for (const topic of subject.topics) {
      names.set(topic.id, topic.name);
      topic.subtopics.forEach((name, index) => names.set(`${topic.id}--${index + 1}`, name));
    }
    return plan.topics.slice(0, 30).map((item: { id: string; score: number; state: string; reason: string }) => ({ id: item.id, label: names.get(item.id) ?? item.id, priority: item.score, state: item.state, reason: item.reason }));
  }
  const [history, stored, errors] = await Promise.all([
    db.select().from(attempts).where(and(eq(attempts.userId, userId), eq(attempts.trackId, trackId))).orderBy(desc(attempts.createdAt)),
    db.select().from(mastery).where(and(eq(mastery.userId, userId), eq(mastery.trackId, trackId))),
    db.select().from(errorLog).where(and(eq(errorLog.userId, userId), eq(errorLog.trackId, trackId), eq(errorLog.resolved, false))),
  ]);
  const memory = penalMemoryBySkill(history, (id: string) => resolveTrainingItem(id, units, confusionPairs, exercises, adaptiveDrills));
  const labels = new Map(taxonomy.skills.map((skill) => [skill.id, skill.label]));
  const errorSkills = new Set(errors.flatMap((row) => {
    const item = resolveTrainingItem(row.exerciseId, units, confusionPairs, exercises, adaptiveDrills);
    return item?.skillIds ?? [];
  }));
  const ids = new Set([...stored.map((row) => row.skillId), ...memory.keys(), ...taxonomy.skills.map((skill) => skill.id)]);
  return [...ids].map((id) => {
    const state = memoryStatus(memory.get(id), now);
    const priority = (errorSkills.has(id) ? 7 : 0) + (state === "misconception" ? 6 : state === "relearn" ? 5 : state === "at-risk" ? 4 : state === "unknown" ? 2 : 1);
    return { id, label: labels.get(id) ?? id, priority, state, reason: errorSkills.has(id) ? "Erro pendente no caderno" : state === "at-risk" ? "Revisão vencida" : state === "unknown" ? "Ainda não estudado" : "Consolidar a habilidade" };
  }).sort((a, b) => b.priority - a.priority).slice(0, 30);
}

export async function GET(request: Request) {
  const identity = await getAuthenticatedUser();
  if (!identity) return unauthorized();
  try {
    const db = getDb();
    const now = new Date();
    const today = dateKey(now);
    await ensureUser(db, identity, now);
    const [learner] = await db.select().from(users).where(eq(users.id, identity.id)).limit(1);
    const track = getStudyTrack(learner.activeTrackId);
    if (!track || track.contentStatus !== "complete") return Response.json({ error: "Objetivo ativo indisponível" }, { status: 409 });
    const [settings] = await db.select().from(studyPlanSettings).where(and(eq(studyPlanSettings.userId, identity.id), eq(studyPlanSettings.trackId, track.id))).limit(1);
    if (!settings) return Response.json({ configured: false, track, defaults: { examDate: learner.goalDate, dailyMinutes: learner.dailyMinutes, availableWeekdays: [1, 2, 3, 4, 5], preparationLevel: "starting" } }, { headers: { "cache-control": "no-store" } });
    const url = new URL(request.url);
    const requestedStart = url.searchParams.get("start");
    const weekStart = requestedStart && DATE.test(requestedStart) ? requestedStart : today;
    const weekEnd = new Date(new Date(`${weekStart}T12:00:00-03:00`).getTime() + 8 * 86_400_000).toISOString().slice(0, 10);
    const [overdue, allRecords, focuses] = await Promise.all([
      db.select().from(studyPlanActivities).where(and(
        eq(studyPlanActivities.userId, identity.id),
        eq(studyPlanActivities.trackId, track.id),
        or(and(eq(studyPlanActivities.status, "planned"), lt(studyPlanActivities.activityDate, today)), eq(studyPlanActivities.status, "postponed")),
      )).orderBy(studyPlanActivities.activityDate, studyPlanActivities.createdAt),
      db.select().from(studyPlanActivities).where(and(eq(studyPlanActivities.userId, identity.id), eq(studyPlanActivities.trackId, track.id))).orderBy(studyPlanActivities.activityDate),
      focusForTrack(db, identity.id, track.id, settings.examDate, now),
    ]);
    const contest = getPoliceProgramByTrackId(track.id)?.expansion;
    const generated = buildStudyWeek({ track: { ...track, initialQuestionBank: Boolean(contest), writtenPractice: contest?.writing?.format }, settings: serializeSettings(settings), focuses, weekStart, today, carryover: overdue.length });
    await db.transaction(async (tx) => {
      await lockLearner(tx, identity.id);
      const existing = new Map(allRecords.map((row) => [row.id, row]));
      const freeSlots: { id: string; date: string; phase: string; activity: (typeof generated.days)[number]["activities"][number] }[] = [];
      for (const day of generated.days) for (const activity of day.activities) {
        const id = `plan:${identity.id}:${track.id}:${day.date}:${activity.slot}`;
        const previous = existing.get(id);
        if (previous?.status === "completed" || (previous?.source === "carryover" && previous.status === "planned")) continue;
        const values = {
          id, userId: identity.id, trackId: track.id, activityDate: day.date, kind: activity.kind, title: activity.title,
          focusId: activity.focusId, focusLabel: activity.focusLabel, reason: activity.reason, estimatedMinutes: activity.estimatedMinutes,
          actualMinutes: null, source: activity.source, status: "planned", metadataJson: JSON.stringify({ launchView: activity.launchView, phase: day.phase.id }),
          note: null, completedAt: null, createdAt: now, updatedAt: now,
        };
        await tx.insert(studyPlanActivities).values(values).onConflictDoUpdate({ target: studyPlanActivities.id, set: {
          activityDate: values.activityDate, kind: values.kind, title: values.title, focusId: values.focusId, focusLabel: values.focusLabel, reason: values.reason,
          estimatedMinutes: values.estimatedMinutes, source: values.source, status: "planned", metadataJson: values.metadataJson, updatedAt: now,
        } });
        freeSlots.push({ id, date: day.date, phase: day.phase.id, activity });
      }
      for (const overdueActivity of overdue) {
        const targetIndex = freeSlots.findIndex((slot) => slot.date >= overdueActivity.activityDate);
        if (targetIndex < 0) continue;
        const [target] = freeSlots.splice(targetIndex, 1);
        const oldMetadata = metadata(overdueActivity.metadataJson);
        await tx.update(studyPlanActivities).set({
          kind: overdueActivity.kind,
          title: overdueActivity.title,
          focusId: overdueActivity.focusId,
          focusLabel: overdueActivity.focusLabel,
          reason: `Reprogramada para a próxima janela disponível · ${overdueActivity.reason}`,
          estimatedMinutes: target.activity.estimatedMinutes,
          source: "carryover",
          status: "planned",
          metadataJson: JSON.stringify({ ...oldMetadata, phase: target.phase }),
          updatedAt: now,
        }).where(eq(studyPlanActivities.id, target.id));
        await tx.update(studyPlanActivities).set({ status: "superseded", updatedAt: now }).where(eq(studyPlanActivities.id, overdueActivity.id));
      }
    });
    const [weekRecords, currentRecords] = await Promise.all([
      db.select().from(studyPlanActivities).where(and(eq(studyPlanActivities.userId, identity.id), eq(studyPlanActivities.trackId, track.id), gte(studyPlanActivities.activityDate, generated.days[0]?.date ?? weekStart), lte(studyPlanActivities.activityDate, generated.days.at(-1)?.date ?? weekEnd))).orderBy(studyPlanActivities.activityDate, studyPlanActivities.createdAt),
      db.select().from(studyPlanActivities).where(and(eq(studyPlanActivities.userId, identity.id), eq(studyPlanActivities.trackId, track.id))).orderBy(studyPlanActivities.activityDate),
    ]);
    const days = generated.days.map((day) => ({ ...day, activities: weekRecords.filter((row) => row.activityDate === day.date && !["rescheduled", "superseded"].includes(row.status)).map((row) => ({ ...row, metadata: metadata(row.metadataJson) })) }));
    return Response.json({ configured: true, track, settings: serializeSettings(settings), days, horizon: generated.horizon, progress: progressSummary(currentRecords, today), carryover: overdue.length, focusPreview: focuses.slice(0, 5) }, { headers: { "cache-control": "no-store, max-age=0" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Plano indisponível" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const identity = await getAuthenticatedUser();
  if (!identity) return unauthorized();
  try {
    const payload = await request.json();
    const settings = normalizePlanSettings(payload);
    if (!settings.examDate) return Response.json({ error: "Informe uma data de prova válida" }, { status: 400 });
    const today = dateKey(new Date());
    if (settings.examDate < today) return Response.json({ error: "A data da prova precisa ser futura" }, { status: 400 });
    const db = getDb();
    const now = new Date();
    await ensureUser(db, identity, now);
    return await db.transaction(async (tx) => {
      const learner = await lockLearner(tx, identity.id);
      const track = getStudyTrack(learner.activeTrackId);
      if (!track || track.contentStatus !== "complete") return Response.json({ error: "Objetivo ativo indisponível" }, { status: 409 });
      const id = `${identity.id}:${track.id}`;
      const values = { id, userId: identity.id, trackId: track.id, examDate: settings.examDate, dailyMinutes: settings.dailyMinutes, availableWeekdaysJson: JSON.stringify(settings.availableWeekdays), preparationLevel: settings.preparationLevel, timezone: "America/Sao_Paulo", createdAt: now, updatedAt: now };
      await tx.insert(studyPlanSettings).values(values).onConflictDoUpdate({ target: [studyPlanSettings.userId, studyPlanSettings.trackId], set: { examDate: values.examDate, dailyMinutes: values.dailyMinutes, availableWeekdaysJson: values.availableWeekdaysJson, preparationLevel: values.preparationLevel, updatedAt: now } });
      await tx.update(users).set({ goalDate: settings.examDate, dailyMinutes: settings.dailyMinutes, weeklyMinutes: settings.dailyMinutes * settings.availableWeekdays.length }).where(eq(users.id, identity.id));
      await tx.update(studyGoals).set({ examDate: settings.examDate, dailyMinutes: settings.dailyMinutes, updatedAt: now }).where(and(eq(studyGoals.userId, identity.id), eq(studyGoals.trackId, track.id), eq(studyGoals.status, "active")));
      await tx.update(studyPlanActivities).set({ status: "superseded", updatedAt: now }).where(and(eq(studyPlanActivities.userId, identity.id), eq(studyPlanActivities.trackId, track.id), eq(studyPlanActivities.source, "adaptive"), eq(studyPlanActivities.status, "planned"), gte(studyPlanActivities.activityDate, today)));
      await tx.update(studyPlanActivities).set({ status: "postponed", updatedAt: now }).where(and(eq(studyPlanActivities.userId, identity.id), eq(studyPlanActivities.trackId, track.id), eq(studyPlanActivities.source, "carryover"), eq(studyPlanActivities.status, "planned"), gte(studyPlanActivities.activityDate, today)));
      return Response.json({ settings, track });
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Não foi possível atualizar o plano" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const identity = await getAuthenticatedUser();
  if (!identity) return unauthorized();
  try {
    const payload = await request.json() as { action?: string; activityId?: string; date?: string; title?: string; minutes?: number; note?: string; kind?: string };
    const db = getDb();
    const now = new Date();
    await ensureUser(db, identity, now);
    return await db.transaction(async (tx) => {
      const learner = await lockLearner(tx, identity.id);
      if (payload.action === "add_external") {
        const date = typeof payload.date === "string" && DATE.test(payload.date) ? payload.date : dateKey(now);
        const title = String(payload.title ?? "").trim().slice(0, 120);
        if (!title) return Response.json({ error: "Informe o nome da atividade" }, { status: 400 });
        const minutes = Math.max(5, Math.min(360, Math.trunc(Number(payload.minutes) || 30)));
        const id = `external:${identity.id}:${crypto.randomUUID()}`;
        await tx.insert(studyPlanActivities).values({ id, userId: identity.id, trackId: learner.activeTrackId, activityDate: date, kind: payload.kind === "manual_piece" ? "manual_piece" : "external_custom", title, focusId: null, focusLabel: null, reason: "Atividade adicionada pelo aluno", estimatedMinutes: minutes, actualMinutes: null, source: "external", status: "planned", metadataJson: "{}", note: String(payload.note ?? "").trim().slice(0, 500) || null, completedAt: null, createdAt: now, updatedAt: now });
        return Response.json({ id }, { status: 201 });
      }
      if (!payload.activityId) return Response.json({ error: "Atividade inválida" }, { status: 400 });
      const [activity] = await tx.select().from(studyPlanActivities).where(and(eq(studyPlanActivities.id, payload.activityId), eq(studyPlanActivities.userId, identity.id), eq(studyPlanActivities.trackId, learner.activeTrackId))).limit(1);
      if (!activity) return Response.json({ error: "Atividade não encontrada" }, { status: 404 });
      if (payload.action === "complete") {
        const actualMinutes = Math.max(1, Math.min(720, Math.trunc(Number(payload.minutes) || activity.estimatedMinutes)));
        await tx.update(studyPlanActivities).set({ status: "completed", actualMinutes, note: String(payload.note ?? activity.note ?? "").trim().slice(0, 500) || null, completedAt: now, updatedAt: now }).where(eq(studyPlanActivities.id, activity.id));
        return Response.json({ completed: true });
      }
      if (payload.action === "postpone") {
        const [settings] = await tx.select().from(studyPlanSettings).where(and(eq(studyPlanSettings.userId, identity.id), eq(studyPlanSettings.trackId, learner.activeTrackId))).limit(1);
        const weekdays = settings ? parseWeekdays(settings.availableWeekdaysJson) : [1, 2, 3, 4, 5];
        let nextDate: string | null = null;
        for (let offset = 1; offset <= 370; offset += 1) {
          const candidate = addDays(dateKey(now), offset);
          if (settings?.examDate && candidate > settings.examDate) break;
          if (weekdays.includes(dateAtNoon(candidate).getDay())) { nextDate = candidate; break; }
        }
        if (!nextDate) return Response.json({ error: "Não há outro dia disponível antes da prova" }, { status: 409 });
        await tx.update(studyPlanActivities).set({ activityDate: nextDate, status: "postponed", reason: `Adiada pelo aluno · ${activity.reason}`, updatedAt: now }).where(eq(studyPlanActivities.id, activity.id));
        return Response.json({ postponed: true, nextDate });
      }
      return Response.json({ error: "Ação inválida" }, { status: 400 });
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Não foi possível atualizar a atividade" }, { status: 500 });
  }
}
