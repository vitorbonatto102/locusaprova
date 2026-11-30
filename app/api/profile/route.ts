import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { studyGoals, studyPlanSettings, userExamTargets, users } from "@/db/schema";
import { getStudyTrack } from "@/lib/study-track";
import { ensurePoliceCatalog } from "@/lib/police-context";
import { getPoliceProgramByTrackId } from "@/lib/police-data";
import { ensureUser } from "@/lib/user-context";
import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { lockLearner } from "@/lib/study-write";

function serializeGoal(goal: typeof studyGoals.$inferSelect | undefined) {
  if (!goal) return null;
  let difficulties: string[] = [];
  try {
    const parsed = JSON.parse(goal.selfReportedDifficultyJson);
    if (Array.isArray(parsed)) difficulties = parsed.filter((item): item is string => typeof item === "string");
  } catch {
    difficulties = [];
  }
  return { id: goal.id, trackId: goal.trackId, examDate: goal.examDate, dailyMinutes: goal.dailyMinutes, difficulties };
}

function parseWeekdays(value: string | undefined) {
  if (!value) return [1, 2, 3, 4, 5];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6) : [1, 2, 3, 4, 5];
  } catch {
    return [1, 2, 3, 4, 5];
  }
}

export async function GET() {
  const userIdentity = await getAuthenticatedUser();
  if (!userIdentity) return unauthorized();
  const USER_ID = userIdentity.id;
  try {
    const db = getDb();
    const now = new Date();
    await ensureUser(db, userIdentity, now);
    const [[user], [goal], [target]] = await Promise.all([
      db.select().from(users).where(eq(users.id, USER_ID)).limit(1),
      db.select().from(studyGoals).where(and(eq(studyGoals.userId, USER_ID), eq(studyGoals.status, "active"))).orderBy(desc(studyGoals.updatedAt)).limit(1),
      db.select().from(userExamTargets).where(and(eq(userExamTargets.userId, USER_ID), eq(userExamTargets.isPrimary, true))).orderBy(desc(userExamTargets.updatedAt)).limit(1),
    ]);
    const [planSettings] = await db.select().from(studyPlanSettings).where(and(eq(studyPlanSettings.userId, USER_ID), eq(studyPlanSettings.trackId, user.activeTrackId))).limit(1);
    return Response.json({
      profile: {
        name: user.name,
        activeTrackId: user.activeTrackId,
        goalDate: user.goalDate,
        dailyMinutes: user.dailyMinutes,
        onboardingComplete: Boolean(user.onboardingCompletedAt),
        experienceLevel: planSettings?.preparationLevel ?? target?.experienceLevel ?? "starting",
        availableWeekdays: parseWeekdays(planSettings?.availableWeekdaysJson),
        goal: serializeGoal(goal),
      },
    }, { headers: { "cache-control": "no-store, max-age=0" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Perfil indisponível" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const userIdentity = await getAuthenticatedUser();
  if (!userIdentity) return unauthorized();
  const USER_ID = userIdentity.id;
  try {
    const payload = await request.json() as { trackId?: string; examDate?: string | null; dailyMinutes?: number; availableWeekdays?: number[]; difficulties?: string[]; experienceLevel?: string };
    const track = payload.trackId ? getStudyTrack(payload.trackId) : null;
    if (!track) return Response.json({ error: "Percurso de estudo inválido." }, { status: 400 });
    if (track.contentStatus !== "complete") return Response.json({ error: "Este percurso está estruturado, mas ainda não possui conteúdo validado.", code: "TRACK_NOT_READY", track }, { status: 409 });

    const dailyMinutes = Math.max(10, Math.min(360, Number(payload.dailyMinutes) || 30));
    const examDate = typeof payload.examDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(payload.examDate) ? payload.examDate : null;
    const availableWeekdays = [...new Set((payload.availableWeekdays ?? [1, 2, 3, 4, 5]).map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort();
    if (!availableWeekdays.length) return Response.json({ error: "Escolha ao menos um dia disponível." }, { status: 400 });
    const allowedDifficulties = new Set(track.difficultyOptions);
    const difficulties = [...new Set(payload.difficulties ?? [])].filter((item) => allowedDifficulties.has(item)).slice(0, 10);
    const db = getDb();
    const now = new Date();
    await ensureUser(db, userIdentity, now);
    const policeProgram = getPoliceProgramByTrackId(track.id);
    if (policeProgram) await ensurePoliceCatalog(db, now);
    return await db.transaction(async (tx) => {
      const learner = await lockLearner(tx, USER_ID);
      await tx.update(userExamTargets).set({ isPrimary: false, updatedAt: now }).where(and(eq(userExamTargets.userId, USER_ID), eq(userExamTargets.isPrimary, true)));
      const experienceLevel = ["starting", "studying", "advanced"].includes(payload.experienceLevel ?? "") ? payload.experienceLevel! : "starting";
      if (policeProgram) {
        await tx.insert(userExamTargets).values({ id: crypto.randomUUID(), userId: USER_ID, examTargetId: policeProgram.targetId, isPrimary: true, status: "active", experienceLevel, createdAt: now, updatedAt: now }).onConflictDoUpdate({ target: [userExamTargets.userId, userExamTargets.examTargetId], set: { isPrimary: true, status: "active", experienceLevel, updatedAt: now } });
      }
      await tx.update(studyGoals).set({ status: "inactive", updatedAt: now }).where(and(eq(studyGoals.userId, USER_ID), eq(studyGoals.status, "active")));
      const goalId = crypto.randomUUID();
      await tx.insert(studyGoals).values({
        id: goalId,
        userId: USER_ID,
        trackId: track.id,
        examDate,
        dailyMinutes,
        selfReportedDifficultyJson: JSON.stringify(difficulties),
        status: "active",
        createdAt: now,
        updatedAt: now,
      });
      if (examDate) await tx.insert(studyPlanSettings).values({
        id: `${USER_ID}:${track.id}`,
        userId: USER_ID,
        trackId: track.id,
        examDate,
        dailyMinutes,
        availableWeekdaysJson: JSON.stringify(availableWeekdays),
        preparationLevel: experienceLevel,
        timezone: "America/Sao_Paulo",
        createdAt: now,
        updatedAt: now,
      }).onConflictDoUpdate({ target: [studyPlanSettings.userId, studyPlanSettings.trackId], set: { examDate, dailyMinutes, availableWeekdaysJson: JSON.stringify(availableWeekdays), preparationLevel: experienceLevel, updatedAt: now } });
      await tx.update(users).set({
        activeTrackId: track.id,
        goalDate: examDate,
        dailyMinutes,
        weeklyMinutes: dailyMinutes * availableWeekdays.length,
        onboardingCompletedAt: now,
      }).where(eq(users.id, USER_ID));
      return Response.json({ profile: { name: learner.name, activeTrackId: track.id, goalDate: examDate, dailyMinutes, availableWeekdays, experienceLevel, onboardingComplete: true, goal: { id: goalId, trackId: track.id, examDate, dailyMinutes, difficulties } }, track }, { status: 201 });
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Não foi possível salvar o objetivo." }, { status: 500 });
  }
}
