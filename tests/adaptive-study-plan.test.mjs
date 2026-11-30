import assert from "node:assert/strict";
import test from "node:test";
import { buildStudyWeek, normalizePlanSettings, planPhase, progressSummary } from "../lib/adaptive-study-plan.mjs";

const objectiveTrack = { id: "oab-first-phase", stageId: "first-phase" };
const penalTrack = { id: "oab-second-phase-penal", stageId: "second-phase" };
const focuses = [
  { id: "ethics", label: "Ética", priority: 9, state: "misconception", reason: "Erro de alta confiança" },
  { id: "constitutional", label: "Constitucional", priority: 5, state: "unknown", reason: "Ainda não estudado" },
];

test("normaliza disponibilidade sem aceitar dias ou carga inválidos", () => {
  assert.deepEqual(normalizePlanSettings({ examDate: "2027-01-10", dailyMinutes: 999, availableWeekdays: [5, 1, 5, 9], preparationLevel: "advanced" }), {
    examDate: "2027-01-10",
    dailyMinutes: 360,
    availableWeekdays: [1, 5],
    preparationLevel: "advanced",
  });
});

test("distribui apenas nos dias disponíveis e respeita o orçamento diário", () => {
  const result = buildStudyWeek({
    track: objectiveTrack,
    settings: { examDate: "2027-01-10", dailyMinutes: 45, availableWeekdays: [1, 3, 5], preparationLevel: "studying" },
    focuses,
    weekStart: "2026-11-30",
    today: "2026-11-30",
  });
  assert.equal(result.days.filter((day) => day.activities.length > 0).length, 3);
  for (const day of result.days.filter((item) => item.available)) {
    assert.equal(day.activities.reduce((sum, activity) => sum + activity.estimatedMinutes, 0), 45);
  }
  assert.equal(result.days[0].activities[0].focusId, "ethics");
});

test("reta final remove conteúdo novo e reserva consolidação", () => {
  assert.equal(planPhase("2026-12-03", "2026-11-30").id, "final");
  const result = buildStudyWeek({
    track: objectiveTrack,
    settings: { examDate: "2026-12-03", dailyMinutes: 30, availableWeekdays: [1, 2, 3, 4], preparationLevel: "starting" },
    focuses,
    weekStart: "2026-11-30",
    today: "2026-11-30",
  });
  assert.ok(result.days.flatMap((day) => day.activities).every((activity) => activity.kind !== "new_content"));
});

test("segunda fase inclui escrita manual como atividade fora da plataforma", () => {
  const result = buildStudyWeek({
    track: penalTrack,
    settings: { examDate: "2027-02-21", dailyMinutes: 60, availableWeekdays: [2, 6], preparationLevel: "studying" },
    focuses,
    weekStart: "2026-11-30",
    today: "2026-11-30",
  });
  assert.ok(result.days.flatMap((day) => day.activities).some((activity) => activity.kind === "manual_piece" && activity.source === "external"));
});

test("progresso ignora versões substituídas e contabiliza atraso real", () => {
  const summary = progressSummary([
    { activityDate: "2026-11-28", status: "completed", actualMinutes: 22, estimatedMinutes: 30 },
    { activityDate: "2026-11-29", status: "planned", actualMinutes: null, estimatedMinutes: 30 },
    { activityDate: "2026-11-29", status: "superseded", actualMinutes: null, estimatedMinutes: 30 },
  ], "2026-11-30");
  assert.deepEqual(summary, { completed: 1, total: 2, minutesCompleted: 22, overdue: 1 });
});
