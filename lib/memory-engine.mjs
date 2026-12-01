const DAY = 86_400_000;
const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
const studyDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });
const dayKey = (date) => studyDay.format(new Date(date));

// A scheduling heuristic, not a calibrated probability or an FSRS implementation.
// Its state is reconstructed from the immutable attempt log on every read/write.
export function advanceMemory(previous, observation) {
  const at = new Date(observation.createdAt);
  const ratio = clamp(Number(observation.ratio) || 0, 0, 1);
  const confidence = clamp(Number(observation.confidence) || 3, 1, 5);
  const difficulty = clamp(Number(observation.difficulty) || 1, 1, 5);
  const prior = previous ?? {
    evidenceCount: 0, stabilityDays: 0.5, strength: 0, successfulDays: [], questionIds: [],
    lastReviewedAt: null, lastSessionId: null, lastQuestionId: null, recentQuality: [], misconception: false,
  };
  const elapsedDays = prior.lastReviewedAt ? Math.max(0, (at - new Date(prior.lastReviewedAt)) / DAY) : 0;
  const newDay = !prior.lastReviewedAt || dayKey(prior.lastReviewedAt) !== dayKey(at);
  const newSession = observation.sessionId !== prior.lastSessionId;
  const newQuestion = observation.questionId !== prior.lastQuestionId;
  const distinctQuestions = [...new Set([...prior.questionIds, observation.questionId].filter(Boolean))];
  const successfulDays = ratio >= 0.8 && confidence >= 3 && newDay
    ? [...new Set([...prior.successfulDays, dayKey(at)])] : prior.successfulDays;
  const repeatedSameItem = !newQuestion && !newSession;
  const highConfidenceError = ratio < 0.6 && confidence >= 4;
  const uncertainCorrect = ratio >= 0.8 && confidence <= 2;
  const quality = ratio < 0.6 ? "failure" : ratio < 0.8 || uncertainCorrect ? "fragile" : "retrieved";
  let stabilityDays = prior.stabilityDays;
  let strength = prior.strength;
  if (quality === "failure") {
    stabilityDays = clamp(stabilityDays * (highConfidenceError ? 0.28 : 0.48), 0.18, 120);
    strength = clamp(strength * (highConfidenceError ? 0.32 : 0.55), 0, 1);
  } else if (quality === "fragile") {
    stabilityDays = clamp(stabilityDays * (ratio >= 0.8 ? 1 : 0.75), 0.25, 120);
    strength = clamp(strength + (ratio >= 0.8 ? 0.04 : -0.08), 0, 1);
  } else {
    const elapsedFactor = clamp(elapsedDays / Math.max(0.5, stabilityDays), 0, 2);
    const spacing = newDay && newSession ? 0.35 + elapsedFactor * 0.35 : 0.04;
    const variety = newQuestion ? 1.12 : 0.72;
    const challenge = 0.9 + difficulty * 0.08;
    const growth = repeatedSameItem ? 1.01 : 1 + spacing * variety * challenge;
    stabilityDays = clamp(stabilityDays * growth + (newDay && newSession ? 0.25 : 0.02), 0.5, 120);
    strength = clamp(strength + (newDay && newSession ? 0.17 : 0.035) * variety, 0, 1);
  }
  const recentQuality = [...prior.recentQuality.slice(-5), quality];
  const misconception = highConfidenceError || (prior.misconception && !(quality === "retrieved" && newDay && newQuestion));
  let state = "unstable";
  if (misconception) state = "misconception";
  else if (quality === "failure" || recentQuality.slice(-3).filter((item) => item === "failure").length >= 2) state = "relearn";
  else if (successfulDays.length >= 3 && distinctQuestions.length >= 2 && strength >= 0.6 && quality === "retrieved") state = "consolidated";
  else if (prior.evidenceCount === 0 && quality !== "retrieved") state = "unknown";
  const intervalDays = quality === "failure"
    ? highConfidenceError ? 0.25 : 0.75
    : quality === "fragile" ? 1
      : clamp(stabilityDays * (state === "consolidated" ? 0.9 : 0.65), 0.75, 90);
  return {
    evidenceCount: prior.evidenceCount + 1, stabilityDays: Number(stabilityDays.toFixed(3)),
    strength: Number(strength.toFixed(4)), successfulDays, questionIds: distinctQuestions,
    lastReviewedAt: at, lastSessionId: observation.sessionId ?? null, lastQuestionId: observation.questionId ?? null,
    recentQuality, misconception, state, quality,
    nextReviewAt: new Date(at.getTime() + intervalDays * DAY),
  };
}

export function memoryStatus(memory, now = new Date()) {
  if (!memory) return "unknown";
  if (memory.state === "misconception" || memory.state === "relearn" || memory.state === "unknown") return memory.state;
  if (new Date(memory.nextReviewAt) <= now) return "at-risk";
  return memory.state;
}

export function replayMemory(observations) {
  return [...observations]
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt) || String(a.id ?? "").localeCompare(String(b.id ?? "")))
    .reduce((state, observation) => advanceMemory(state, observation), null);
}

/** @param {any[]} attempts @param {any[]} questions */
export function objectiveMemoryByNode(attempts, questions) {
  const questionById = new Map(questions.map((question) => [question.id, question]));
  const observations = new Map();
  for (const attempt of attempts) {
    const question = questionById.get(attempt.questionId);
    if (!question) continue;
    const nodeIds = new Set([...(question.topicIds ?? []), ...(question.subtopicIds ?? [])]);
    for (const nodeId of nodeIds) {
      const rows = observations.get(nodeId) ?? [];
      rows.push({ id: attempt.id, createdAt: attempt.createdAt, ratio: attempt.isCorrect ? 1 : 0,
        confidence: attempt.confidence, difficulty: question.difficulty, questionId: attempt.questionId,
        sessionId: attempt.id?.startsWith("objective:") ? attempt.id.split(":").slice(0, 2).join(":") : attempt.id });
      observations.set(nodeId, rows);
    }
  }
  return new Map([...observations].map(([nodeId, rows]) => [nodeId, replayMemory(rows)]));
}

/** @param {{attempts: any[], questions: any[], nodeIds: Set<string>, now?: Date}} input */
export function memoryTimelineByDay({ attempts, questions, nodeIds, now = new Date() }) {
  const dates = [...new Set(attempts.map((attempt) => dayKey(attempt.createdAt)))].sort();
  if (!dates.includes(dayKey(now))) dates.push(dayKey(now));
  return dates.sort().slice(-14).map((date) => {
    const cutoff = new Date(`${date}T23:59:59.999-03:00`);
    const rows = objectiveMemoryByNode(attempts.filter((attempt) => new Date(attempt.createdAt) <= cutoff), questions);
    const states = [...nodeIds].map((id) => memoryStatus(rows.get(id), cutoff));
    return { date, consolidated: states.filter((state) => state === "consolidated").length,
      atRisk: states.filter((state) => state === "at-risk").length,
      relearn: states.filter((state) => state === "relearn" || state === "misconception").length };
  });
}

/** @param {any[]} attempts @param {(id: string) => any} resolveItem */
export function penalMemoryBySkill(attempts, resolveItem) {
  const observations = new Map();
  for (const attempt of attempts) {
    const item = resolveItem(attempt.exerciseId);
    for (const skillId of item?.skillIds ?? []) {
      const rows = observations.get(skillId) ?? [];
      rows.push({ id: attempt.id, createdAt: attempt.createdAt,
        ratio: attempt.maxScore ? attempt.score / attempt.maxScore : 0,
        confidence: attempt.confidence, difficulty: item.kind === "piece_rubric" || item.kind === "thesis_writing" ? 3 : 2,
        questionId: attempt.exerciseId,
        sessionId: attempt.id.startsWith("penal:") ? attempt.id.split(":").slice(0, 2).join(":") : attempt.id });
      observations.set(skillId, rows);
    }
  }
  return new Map([...observations].map(([skillId, rows]) => [skillId, replayMemory(rows)]));
}

export function topicPriority({ memory, review, error, examDate, now = new Date() }) {
  const status = memoryStatus(memory, now);
  const dueAt = review?.scheduledFor ?? memory?.nextReviewAt;
  const overdueDays = dueAt ? Math.max(0, (now - new Date(dueAt)) / DAY) : 0;
  const daysToExam = examDate ? Math.ceil((new Date(`${examDate}T12:00:00Z`) - now) / DAY) : Infinity;
  const examUrgency = daysToExam >= 0 && daysToExam <= 28 ? (29 - daysToExam) / 29 : 0;
  const reasons = [];
  if (status === "misconception" || error?.confidence >= 4) reasons.push("Erro com alta confiança");
  if (status === "relearn") reasons.push("Precisa reaprender");
  if (overdueDays > 0) reasons.push("Revisão vencida");
  if (status === "at-risk") reasons.push("Em risco de esquecimento");
  if (memory?.recentQuality?.includes("fragile")) reasons.push("Recuperação insegura ou parcial");
  if (!memory) reasons.push("Ainda não estudado");
  if (examUrgency > 0) reasons.push(`Prova em ${daysToExam} dias`);
  const score = (status === "misconception" ? 6 : status === "relearn" ? 5 : status === "at-risk" ? 3 : status === "unknown" ? 2 : 0)
    + Math.min(3, overdueDays * 0.2) + (error ? 1 : 0) + examUrgency * (status === "consolidated" ? 0.2 : 1.5);
  return { score, reasons, state: status, reason: reasons[0] ?? "Consolidação programada" };
}

/** @param {{topics: any[], questions: any[], attempts?: any[], count: number, now?: Date, allowRecentFocus?: boolean}} input */
export function selectQuestionsForTopics({ topics, questions, attempts = [], count, now = new Date(), allowRecentFocus = false }) {
  const lastSeen = new Map();
  const uses = new Map();
  for (const attempt of attempts) {
    const time = new Date(attempt.createdAt).getTime();
    lastSeen.set(attempt.questionId, Math.max(time, lastSeen.get(attempt.questionId) ?? 0));
    uses.set(attempt.questionId, (uses.get(attempt.questionId) ?? 0) + 1);
  }
  const selected = [];
  const seen = new Set();
  const ageDays = (question) => lastSeen.has(question.id) ? (now - lastSeen.get(question.id)) / DAY : Infinity;
  const cost = (question) => (ageDays(question) < 1 ? 12 : ageDays(question) < 7 ? 4 : 0)
    + (uses.get(question.id) ?? 0) * 0.8
    + selected.filter((item) => item.subjectId === question.subjectId).length * 0.8
    + selected.filter((item) => item.difficulty === question.difficulty).length * 0.1;
  for (const topic of topics) {
    const pool = questions.filter((question) => !seen.has(question.id) && [...(question.topicIds ?? []), ...(question.subtopicIds ?? [])].includes(topic.id));
    pool.sort((a, b) => cost(a) - cost(b) || a.id.localeCompare(b.id));
    const candidate = pool[0];
    if (candidate && !allowRecentFocus && ageDays(candidate) < 0.25 && questions.some((other) => !seen.has(other.id) && ageDays(other) >= 0.25)) continue;
    if (candidate) { selected.push(candidate); seen.add(candidate.id); }
    if (selected.length >= count) break;
  }
  // Fill from related topics while preserving distinct questions and subjects.
  while (selected.length < count) {
    const question = questions.filter((item) => !seen.has(item.id)).sort((a, b) => cost(a) - cost(b) || a.id.localeCompare(b.id))[0];
    if (!question) break;
    if (selected.length >= count) break;
    selected.push(question);
    seen.add(question.id);
  }
  return selected;
}

/** @param {{questions: any[], attempts?: any[], reviews?: any[], errors?: any[], minutes?: number, examDate?: string | null, now?: Date, allQuestions?: any[], topicWeights?: Record<string, number>}} input */
export function buildMemoryPlan({ questions, attempts = [], reviews = [], errors = [], minutes = 30, examDate = null, now = new Date(), allQuestions = questions, topicWeights }) {
  const memory = objectiveMemoryByNode(attempts, allQuestions);
  const reviewByNode = new Map(reviews.filter((row) => !row.completedAt).map((row) => [row.knowledgeNodeId, row]));
  const errorByNode = new Map(errors.filter((row) => !row.resolvedAt).map((row) => [row.knowledgeNodeId, row]));
  const topics = new Map();
  for (const question of questions) for (const id of [...(question.topicIds ?? []), ...(question.subtopicIds ?? [])]) {
    if (!topics.has(id)) topics.set(id, { id, subjectId: question.subjectId, questionCount: 0 });
    topics.get(id).questionCount += 1;
  }
  const ranking = [...topics.values()].map((topic) => {
    const priority = topicPriority({ memory: memory.get(topic.id), review: reviewByNode.get(topic.id), error: errorByNode.get(topic.id), examDate, now });
    const weightBonus = Math.max(0, (topicWeights?.[topic.id] ?? 1) - 1);
    const reasons = weightBonus >= 0.5 ? [...priority.reasons, "Bloco de maior peso no edital"] : priority.reasons;
    return { ...topic, ...priority, reasons, score: priority.score + weightBonus, reason: reasons[0] ?? priority.reason };
  })
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const capacity = clamp(Math.floor(minutes / 3), 1, 20);
  const chosenQuestions = selectQuestionsForTopics({ topics: ranking, questions, attempts, count: Math.min(capacity, questions.length), now });
  const byTopic = new Map(ranking.map((topic) => [topic.id, topic]));
  return { memory, topics: ranking, questions: chosenQuestions.map((question, index) => {
    const topic = [...(question.topicIds ?? []), ...(question.subtopicIds ?? [])].map((id) => byTopic.get(id)).filter(Boolean).sort((a, b) => b.score - a.score)[0];
    return { question, order: index + 1, reason: topic?.reason ?? "Prática variada", reasons: topic?.reasons ?? [], topicId: topic?.id };
  }) };
}
