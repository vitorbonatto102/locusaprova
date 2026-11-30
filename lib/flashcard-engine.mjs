const DAY = 86_400_000;
const RATINGS = new Set(["wrong", "hard", "easy"]);

export function flashcardSchedule(prior, rating, now = new Date()) {
  if (!RATINGS.has(rating)) throw new Error("Avaliação de flashcard inválida");
  const previousStability = Math.max(0, Number(prior?.stabilityDays) || 0);
  const previousDifficulty = Math.max(1, Math.min(10, Number(prior?.difficulty) || 5));
  const previousStreak = Math.max(0, Number(prior?.streak) || 0);
  const elapsedDays = prior?.lastReviewedAt ? Math.max(0, (now.getTime() - new Date(prior.lastReviewedAt).getTime()) / DAY) : 0;
  const spacingBonus = previousStability > 0 ? Math.min(1.35, Math.max(0.85, elapsedDays / previousStability)) : 1;
  let stabilityDays;
  let difficulty;
  let streak;
  let state;
  let evidenceWeight;

  if (rating === "wrong") {
    stabilityDays = 0.25;
    difficulty = Math.min(10, previousDifficulty + 0.9);
    streak = 0;
    state = "relearn";
    evidenceWeight = -0.7;
  } else if (rating === "hard") {
    stabilityDays = Math.max(1, previousStability ? previousStability * 1.35 * spacingBonus : 1);
    difficulty = Math.min(10, previousDifficulty + 0.2);
    streak = previousStreak + 1;
    state = streak >= 3 ? "stable" : "learning";
    evidenceWeight = 0.3;
  } else {
    stabilityDays = Math.max(3, previousStability ? previousStability * 2.15 * spacingBonus : 3);
    difficulty = Math.max(1, previousDifficulty - 0.35);
    streak = previousStreak + 1;
    state = streak >= 3 ? "stable" : "learning";
    evidenceWeight = 0.5;
  }

  stabilityDays = Math.min(120, Math.round(stabilityDays * 100) / 100);
  const nextReviewAt = new Date(now.getTime() + stabilityDays * DAY);
  return {
    state,
    stabilityDays,
    difficulty: Math.round(difficulty * 100) / 100,
    streak,
    totalReviews: (prior?.totalReviews ?? 0) + 1,
    lapses: (prior?.lapses ?? 0) + (rating === "wrong" ? 1 : 0),
    nextReviewAt,
    lastReviewedAt: now,
    evidenceWeight,
  };
}

export function flashcardState(progress, now = new Date()) {
  if (!progress) return "new";
  if (progress.state === "relearn") return "relearn";
  if (new Date(progress.nextReviewAt) <= now) return "due";
  return progress.state;
}

function deterministicNoise(id, dayKey) {
  let value = 0;
  for (const char of `${id}:${dayKey}`) value = (value * 31 + char.charCodeAt(0)) % 997;
  return value / 997;
}

/**
 * @param {{ cards: any[], progress?: any[], signals?: Map<string, any> | Record<string, any>, mode?: string, minutes?: number, limit?: number, disciplineId?: string | null, topicId?: string | null, now?: Date }} input
 */
export function selectFlashcards({ cards, progress = [], signals = new Map(), mode = "today", minutes = 10, limit, disciplineId = null, topicId = null, now = new Date() }) {
  const progressByCard = new Map(progress.map((row) => [row.cardId, row]));
  const signalFor = (key) => signals instanceof Map ? signals.get(key) : signals[key];
  const dayKey = now.toISOString().slice(0, 10);
  const ranked = cards.filter((card) => (!disciplineId || card.disciplineId === disciplineId) && (!topicId || card.topicId === topicId)).map((card) => {
    const cardProgress = progressByCard.get(card.id);
    const state = flashcardState(cardProgress, now);
    const signal = signalFor(card.knowledgeKey) ?? {};
    const memoryState = signal.memoryState ?? "unknown";
    const isError = Boolean(signal.error);
    let score = state === "relearn" ? 10 : state === "due" ? 8 : state === "new" ? 3 : 1;
    if (isError) score += 7;
    if (signal.due) score += 5;
    if (["misconception", "relearn"].includes(memoryState)) score += 6;
    else if (memoryState === "at-risk") score += 4;
    else if (memoryState === "unstable") score += 2;
    if (cardProgress?.lastReviewedAt && new Date(cardProgress.lastReviewedAt).getTime() > now.getTime() - 12 * 3600_000 && state !== "due" && state !== "relearn") score -= 8;
    score += deterministicNoise(card.id, dayKey);
    const reason = isError ? "Ligado a um erro aberto" : signal.due ? "Revisão do assunto vencida" : state === "relearn" ? "Autoavaliação anterior incorreta" : state === "due" ? "Revisão agendada para agora" : memoryState === "at-risk" ? "Assunto em risco de esquecimento" : state === "new" ? "Cartão ainda não recuperado" : "Consolidar em outra sessão";
    return { card, progress: cardProgress ?? null, state, memoryState, isError, score, reason };
  }).filter((item) => {
    if (mode === "errors") return item.isError || item.state === "relearn";
    if (mode === "risk") return item.state === "due" || ["at-risk", "relearn", "misconception"].includes(item.memoryState);
    if (mode === "today") return item.state === "new" || item.state === "due" || item.state === "relearn" || item.isError || ["at-risk", "relearn", "misconception"].includes(item.memoryState);
    return true;
  }).sort((a, b) => b.score - a.score || a.card.id.localeCompare(b.card.id));
  const sessionLimit = Math.max(1, Math.min(30, Number(limit) || (mode === "quick" ? Math.max(3, Math.round(Number(minutes || 5) * 0.9)) : 12)));
  const selected = [];
  const remaining = [...ranked];
  while (remaining.length && selected.length < sessionLimit) {
    const lastTopic = selected.at(-1)?.card.topicId;
    const index = remaining.findIndex((item) => item.card.topicId !== lastTopic);
    selected.push(remaining.splice(index >= 0 ? index : 0, 1)[0]);
  }
  return selected;
}

export function flashcardSummary(cards, progress, signals, now = new Date()) {
  const progressByCard = new Map(progress.map((row) => [row.cardId, row]));
  const signalFor = (key) => signals instanceof Map ? signals.get(key) : signals[key];
  const ranked = cards.map((card) => ({
    state: flashcardState(progressByCard.get(card.id), now),
    memoryState: signalFor(card.knowledgeKey)?.memoryState ?? "unknown",
    isError: Boolean(signalFor(card.knowledgeKey)?.error),
    dueFromMemory: Boolean(signalFor(card.knowledgeKey)?.due),
  }));
  return {
    total: cards.length,
    due: ranked.filter((item) => ["due", "relearn"].includes(item.state)).length,
    newCards: ranked.filter((item) => item.state === "new").length,
    atRisk: ranked.filter((item) => item.dueFromMemory || item.state === "due" || ["at-risk", "relearn", "misconception"].includes(item.memoryState)).length,
    linkedErrors: ranked.filter((item) => item.isError).length,
    stable: ranked.filter((item) => item.state === "stable").length,
  };
}
