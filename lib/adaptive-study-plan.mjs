const DAY = 86_400_000;
const LEVELS = new Set(["starting", "studying", "advanced"]);
const WEEKDAYS = new Set([0, 1, 2, 3, 4, 5, 6]);

export function normalizePlanSettings(input = {}) {
  const weekdays = [...new Set(Array.isArray(input.availableWeekdays) ? input.availableWeekdays.map(Number).filter((day) => WEEKDAYS.has(day)) : [1, 2, 3, 4, 5])].sort();
  return {
    examDate: typeof input.examDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.examDate) ? input.examDate : null,
    dailyMinutes: Math.max(10, Math.min(360, Math.trunc(Number(input.dailyMinutes) || 30))),
    availableWeekdays: weekdays.length ? weekdays : [1, 2, 3, 4, 5],
    preparationLevel: LEVELS.has(input.preparationLevel) ? input.preparationLevel : "starting",
  };
}

export function dateKey(value) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date(value));
}

export function dateAtNoon(key) {
  return new Date(`${key}T12:00:00-03:00`);
}

export function addDays(key, amount) {
  return dateKey(new Date(dateAtNoon(key).getTime() + amount * DAY));
}

export function mondayOf(key) {
  const day = dateAtNoon(key).getDay();
  return addDays(key, -((day + 6) % 7));
}

export function daysUntil(examDate, key) {
  return Math.ceil((dateAtNoon(examDate) - dateAtNoon(key)) / DAY);
}

export function planPhase(examDate, key) {
  const remaining = daysUntil(examDate, key);
  if (remaining <= 3) return { id: "final", label: "Reta final", remaining };
  if (remaining <= 14) return { id: "consolidation", label: "Consolidação", remaining };
  if (remaining <= 28) return { id: "intensification", label: "Intensificação", remaining };
  return { id: "build", label: "Construção", remaining };
}

function activityTitle(kind, track) {
  if (kind === "new_content") return "Conteúdo novo orientado";
  if (kind === "review") return "Revisão por recuperação";
  if (kind === "questions") return track.stageId === "second-phase" ? "Microcasos e fundamentação" : "Questões adaptativas";
  if (kind === "flashcards") return "Flashcards por recuperação";
  if (kind === "simulation") return track.stageId === "second-phase" ? "Simulado no papel" : track.id === "oab-first-phase" ? "Bloco de simulado OAB" : "Bloco de simulado da banca";
  if (kind === "manual_piece") return "Escrita manual de peça";
  if (kind === "written_practice") return `${track.writtenPractice} no papel`;
  if (kind === "external_reference") return track.stageId === "second-phase" ? "Consulta ativa ao Vade Mecum" : "Consulta guiada à fonte oficial";
  return "Atividade de estudo";
}

function launchView(kind) {
  if (kind === "review") return "reviews";
  if (kind === "questions") return "train";
  if (kind === "simulation") return "simulator";
  if (kind === "new_content") return "mastery";
  if (kind === "flashcards") return "flashcards";
  if (kind === "written_practice") return "exam";
  return null;
}

function kindsForDay({ phase, level, track, weekday, ordinal }) {
  const penal = track.stageId === "second-phase";
  const simulationDay = !track.initialQuestionBank && ordinal % (level === "advanced" ? 5 : 7) === 0;
  if (track.writtenPractice && ordinal % 4 === 1 && phase.id !== "final") return ["written_practice", "questions", "flashcards", "review"];
  if (phase.id === "final") return ["flashcards", "review", "questions", "external_reference"];
  if (phase.id === "consolidation") return simulationDay ? ["flashcards", "review", "simulation"] : ["flashcards", "review", "questions"];
  const kinds = level === "starting"
    ? ["new_content", "flashcards", "questions", "review"]
    : level === "advanced"
      ? ["flashcards", "questions", "review", simulationDay ? "simulation" : "questions"]
      : ["flashcards", "review", "questions", "new_content"];
  if (penal && [2, 6].includes(weekday)) kinds.splice(1, 0, "manual_piece");
  if (ordinal % 3 === 0) kinds.push("external_reference");
  return kinds;
}

function focusFor(kind, focuses, offset) {
  if (!focuses.length || ["simulation", "manual_piece", "written_practice", "external_reference"].includes(kind)) return null;
  const preferred = kind === "new_content"
    ? focuses.filter((item) => ["unknown", "unstable"].includes(item.state))
    : kind === "review"
      ? focuses.filter((item) => ["misconception", "relearn", "at-risk", "unstable"].includes(item.state))
      : focuses;
  const pool = preferred.length ? preferred : focuses;
  return pool[offset % pool.length];
}

function splitMinutes(total, count) {
  const base = Math.floor(total / count);
  let remainder = total - base * count;
  return Array.from({ length: count }, () => base + (remainder-- > 0 ? 1 : 0));
}

/**
 * @typedef {{ id: string, label: string, priority?: number, state?: string, reason?: string }} StudyFocus
 */

/**
 * @param {{ track: { id: string, stageId: string, initialQuestionBank?: boolean, writtenPractice?: string }, settings: Record<string, unknown>, focuses?: StudyFocus[], weekStart?: string, today?: string, carryover?: number }} input
 */
export function buildStudyWeek({ track, settings: rawSettings, focuses = [], weekStart, today = dateKey(new Date()), carryover = 0 }) {
  const settings = normalizePlanSettings(rawSettings);
  if (!settings.examDate) return { days: [], horizon: null };
  const start = mondayOf(weekStart ?? today);
  const sortedFocuses = [...focuses].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || String(a.label).localeCompare(String(b.label)));
  let availableOrdinal = 0;
  let carryoverPlaced = false;
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(start, index);
    const weekday = dateAtNoon(date).getDay();
    const phase = planPhase(settings.examDate, date);
    const available = settings.availableWeekdays.includes(weekday) && phase.remaining >= 0;
    const isPast = date < today;
    if (!available || isPast) return { date, weekday, available, isPast, phase, estimatedMinutes: 0, activities: [] };
    const requestedKinds = kindsForDay({ phase, level: settings.preparationLevel, track, weekday, ordinal: availableOrdinal });
    const activityCount = Math.max(1, Math.min(requestedKinds.length, Math.floor(settings.dailyMinutes / 10)));
    const kinds = requestedKinds.slice(0, activityCount);
    const minutes = splitMinutes(settings.dailyMinutes, kinds.length);
    const activities = kinds.map((kind, slot) => {
      const focus = focusFor(kind, sortedFocuses, availableOrdinal + slot);
      const carryReason = carryover > 0 && !carryoverPlaced && slot === 0 ? `${carryover} atividade${carryover === 1 ? "" : "s"} pendente${carryover === 1 ? "" : "s"} foi reprogramada para esta semana` : null;
      if (carryReason) carryoverPlaced = true;
      return {
        slot,
        kind,
        title: activityTitle(kind, track),
        focusId: focus?.id ?? null,
        focusLabel: focus?.label ?? null,
        reason: carryReason ?? focus?.reason ?? (kind === "simulation" ? "Medir desempenho em condições de prova" : kind === "external_reference" ? "Recuperar a fonte durante a aplicação" : kind === "manual_piece" ? "Treinar execução sem apoio da tela" : "Equilibrar o plano da semana"),
        estimatedMinutes: minutes[slot],
        source: ["manual_piece", "written_practice", "external_reference"].includes(kind) ? "external" : "adaptive",
        launchView: launchView(kind),
      };
    });
    availableOrdinal += 1;
    return { date, weekday, available, isPast, phase, estimatedMinutes: settings.dailyMinutes, activities };
  });
  const totalDays = Math.max(0, daysUntil(settings.examDate, today) + 1);
  const studyDays = Array.from({ length: totalDays }, (_, index) => addDays(today, index)).filter((date) => settings.availableWeekdays.includes(dateAtNoon(date).getDay())).length;
  return {
    days,
    horizon: { examDate: settings.examDate, totalDays, studyDays, weeks: Math.ceil(totalDays / 7), currentPhase: planPhase(settings.examDate, today) },
  };
}

export function progressSummary(activities, today = dateKey(new Date())) {
  const relevant = activities.filter((item) => item.activityDate <= today && !["rescheduled", "superseded"].includes(item.status));
  const completed = relevant.filter((item) => item.status === "completed");
  return {
    completed: completed.length,
    total: relevant.length,
    minutesCompleted: completed.reduce((sum, item) => sum + (item.actualMinutes ?? item.estimatedMinutes), 0),
    overdue: relevant.filter((item) => item.activityDate < today && item.status === "planned").length,
  };
}
