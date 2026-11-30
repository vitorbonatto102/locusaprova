const DAY = 86_400_000;
const studyDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });

export function cebraspeScore(answer, correctAnswer) {
  if (answer === null || answer === undefined) return 0;
  return answer === correctAnswer ? 1 : -1;
}

export function scoreObjective({ strategy, answer, correctAnswer }) {
  if (strategy === "cebraspe_true_false") return cebraspeScore(answer, correctAnswer);
  if (answer === null || answer === undefined) return 0;
  return answer === correctAnswer ? 1 : 0;
}

/** @param {{tree: any[], questions: any[], mastery?: any[], reviews?: any[], errors?: any[], includeShort?: boolean, now?: Date}} input */
export function buildReviewCards({ tree, questions, mastery = [], reviews = [], errors = [], includeShort = false, now = new Date() }) {
  const masteryMap = new Map(mastery.map((row) => [row.knowledgeNodeId, row]));
  const questionsByTopic = new Map();
  for (const question of questions) for (const topicId of question.topicIds) questionsByTopic.set(topicId, [...(questionsByTopic.get(topicId) ?? []), question]);
  const cards = [];
  for (const subject of tree) for (const topic of subject.topics) {
    const topicQuestions = questionsByTopic.get(topic.id) ?? [];
    if (topicQuestions.length === 0) continue;
    const evidence = masteryMap.get(topic.id);
    const openReviews = reviews.filter((row) => row.knowledgeNodeId === topic.id && !row.completedAt);
    const due = openReviews.filter((row) => new Date(row.scheduledFor) <= now);
    const highConfidenceError = errors.some((row) => row.knowledgeNodeId === topic.id && row.confidence >= 4 && !row.resolvedAt);
    if (topicQuestions.length < 3 && !includeShort) continue;
    const overdue = due.some((row) => studyDay.format(new Date(row.scheduledFor)) !== studyDay.format(now));
    let state = "novo"; let priority = 4;
    if (highConfidenceError || evidence?.state === "misconception") { state = "erro de alta confiança"; priority = 0; }
    else if (evidence?.state === "relearn") { state = "reaprender"; priority = 1; }
    else if (overdue) { state = "revisão vencida"; priority = 2; }
    else if (due.length || evidence?.state === "at-risk") { state = "revisar hoje"; priority = 3; }
    else if (evidence?.state === "consolidated") { state = "consolidado"; priority = 6; }
    else if (evidence) { state = "instável"; priority = 5; }
    cards.push({ topicId: topic.id, topicName: topic.name, subjectId: subject.id, subjectName: subject.name, mastery: evidence?.mastery ?? null, state, priority, dueCount: due.length, questionCount: topicQuestions.length });
  }
  return cards.sort((a, b) => a.priority - b.priority || (a.mastery ?? -1) - (b.mastery ?? -1));
}

export function classifyObjectiveError({ isCorrect, confidence }) {
  if (isCorrect) return null;
  if (confidence >= 4) return "misconception";
  if (confidence <= 2) return "knowledge-gap";
  return "reasoning-slip";
}

export function updateKnowledgeMastery({ priorMastery = 0, priorStability = 0.5, evidenceCount = 0, isCorrect, confidence = 3, difficulty = 1, now = new Date() }) {
  const confidenceWeight = 0.8 + confidence * 0.08;
  const difficultyWeight = 0.9 + Math.min(3, difficulty) * 0.08;
  const learningRate = Math.max(0.08, 0.24 / Math.sqrt(evidenceCount + 1));
  const target = isCorrect ? Math.min(0.92, 0.68 + difficulty * 0.05) : Math.max(0.03, 0.18 - confidence * 0.02);
  const nextMastery = Math.max(0.03, Math.min(0.95, priorMastery + (target - priorMastery) * learningRate * confidenceWeight * difficultyWeight));
  const nextStability = isCorrect
    ? Math.min(45, Math.max(0.75, priorStability * (1.25 + confidence * 0.08)))
    : Math.max(0.2, priorStability * (confidence >= 4 ? 0.35 : 0.55));
  const intervalHours = isCorrect
    ? Math.max(18, nextStability * 24)
    : confidence >= 4 ? 6 : confidence === 3 ? 18 : 30;
  const state = nextMastery >= 0.72 && evidenceCount >= 3 ? "stable" : nextMastery >= 0.42 ? "developing" : "learning";
  return {
    mastery: Number(nextMastery.toFixed(4)),
    stabilityDays: Number(nextStability.toFixed(3)),
    evidenceCount: evidenceCount + 1,
    state,
    nextReviewAt: new Date(now.getTime() + intervalHours * 3_600_000),
  };
}

export function buildDiagnosticQuestions(questions, count = 20) {
  const bySubject = new Map();
  for (const question of questions) {
    const rows = bySubject.get(question.subjectId) ?? [];
    rows.push(question);
    bySubject.set(question.subjectId, rows);
  }
  const selected = [];
  const subjects = [...bySubject.keys()];
  let offset = 0;
  while (selected.length < Math.min(count, questions.length)) {
    let added = false;
    for (const subject of subjects) {
      const row = bySubject.get(subject)?.[offset];
      if (row && selected.length < count) {
        selected.push(row);
        added = true;
      }
    }
    if (!added) break;
    offset += 1;
  }
  return selected;
}

function mostRelevantMastery(question, masteryMap) {
  const rows = question.topicIds.map((id) => masteryMap.get(id)).filter(Boolean);
  if (!rows.length) return null;
  return rows.reduce((lowest, row) => row.mastery < lowest.mastery ? row : lowest, rows[0]);
}

/** @param {{questions: any[], mastery?: any[], reviews?: any[], attempts?: any[], errors?: any[], minutes?: number, examDate?: string|null, now?: Date}} input */
export function buildAdaptivePlan({ questions, mastery = [], reviews = [], attempts = [], errors = [], minutes = 30, examDate = null, now = new Date() }) {
  const masteryMap = new Map(mastery.map((row) => [row.knowledgeNodeId, row]));
  const dueNodes = new Set(reviews.filter((row) => !row.completedAt && new Date(row.scheduledFor) <= now).map((row) => row.knowledgeNodeId));
  const errorNodes = new Set(errors.filter((row) => !row.resolvedAt).map((row) => row.knowledgeNodeId));
  const confidentErrorNodes = new Set(errors.filter((row) => !row.resolvedAt && row.confidence >= 4).map((row) => row.knowledgeNodeId));
  const byId = new Map(questions.map((question) => [question.id, question]));
  const recentByTopic = new Map();
  const lastAttempt = new Map();
  const today = studyDay.format(now);
  const daysLeft = examDate ? (Date.parse(examDate) - Date.parse(today)) / DAY : Infinity;
  const examUrgency = daysLeft >= 0 && daysLeft <= 28 ? 1 - daysLeft / 29 : 0;
  for (const attempt of attempts.slice(0, 80)) {
    const when = new Date(attempt.createdAt).getTime();
    if (!Number.isFinite(when)) continue;
    const age = Math.max(0, (now.getTime() - when) / DAY);
    if (age > 21) continue;
    lastAttempt.set(attempt.questionId, Math.min(age, lastAttempt.get(attempt.questionId) ?? Infinity));
    for (const id of byId.get(attempt.questionId)?.topicIds ?? []) {
      const recent = recentByTopic.get(id) ?? { weight: 0, gap: 0, wrong: 0, uncertain: 0 };
      const weight = 2 ** (-age / 7);
      recent.weight += weight;
      if (!attempt.isCorrect) { recent.wrong += weight; recent.gap += weight * (attempt.confidence >= 4 ? 1.5 : 1); }
      else if (attempt.confidence <= 2) { recent.uncertain += weight; recent.gap += weight * 0.55; }
      recentByTopic.set(id, recent);
    }
  }
  const scored = questions.map((question) => {
    const observed = mostRelevantMastery(question, masteryMap);
    const due = question.topicIds.some((id) => dueNodes.has(id));
    const error = question.topicIds.some((id) => errorNodes.has(id));
    const confidentError = question.topicIds.some((id) => confidentErrorNodes.has(id));
    const unseen = !observed;
    const masteryGap = unseen ? 0.6 : 1 - observed.mastery;
    const forgetting = observed ? Math.max(0, (now - new Date(observed.lastReviewedAt)) / DAY) / Math.max(0.5, observed.stabilityDays) : 1;
    const recent = question.topicIds.map((id) => recentByTopic.get(id)).filter(Boolean).sort((a, b) => b.gap - a.gap)[0];
    const recentGap = recent ? recent.gap / (1 + recent.weight) : 0;
    const age = lastAttempt.get(question.id) ?? Infinity;
    const exposurePenalty = age < 1 && !due ? 0.65 * (1 - age) : 0;
    const examBoost = examUrgency * (unseen ? 0.45 : masteryGap + recentGap);
    const score = (due ? 2.2 : 0) + (confidentError ? 1.8 : error ? 0.9 : 0) + masteryGap * 1.4 + Math.min(1.5, forgetting) * 0.55 + recentGap * 1.6 + examBoost + question.difficulty * 0.08 - exposurePenalty;
    const reasons = [];
    if (confidentError) reasons.push("Erro com alta confiança");
    if (due) reasons.push("Revisão vencida");
    if (recent?.wrong >= 0.5) reasons.push("Erros recentes");
    if (recent?.uncertain >= 0.5) reasons.push("Acertos com baixa confiança");
    if (forgetting >= 1.2 && !due) reasons.push("Tempo desde a última revisão");
    if (error && !confidentError) reasons.push("Erro a consolidar");
    if (unseen) reasons.push("Ainda não medido");
    else if (masteryGap > 0.55) reasons.push("Baixo domínio");
    if (examBoost >= 0.2) reasons.push(daysLeft === 0 ? "Prova hoje" : `Prova em ${daysLeft} dias`);
    return { question, score, reason: reasons[0] ?? "Consolidação", reasons };
  }).sort((a, b) => b.score - a.score);
  const desired = Math.max(4, Math.min(20, Math.floor(minutes / 1.5)));
  const chosen = [];
  const subjectCounts = new Map();
  while (chosen.length < Math.min(desired, scored.length)) {
    const next = scored.find((entry) => !chosen.includes(entry) && (subjectCounts.get(entry.question.subjectId) ?? 0) <= Math.floor(chosen.length / 3));
    const entry = next ?? scored.find((candidate) => !chosen.includes(candidate));
    if (!entry) break;
    chosen.push(entry);
    subjectCounts.set(entry.question.subjectId, (subjectCounts.get(entry.question.subjectId) ?? 0) + 1);
  }
  return chosen.map((entry, index) => ({ ...entry, order: index + 1 }));
}

export function aggregateKnowledgeTree(tree, masteryRows) {
  const masteryMap = new Map(masteryRows.map((row) => [row.knowledgeNodeId, row]));
  return tree.map((subject) => {
    const topics = subject.topics.map((topic) => {
      const evidence = masteryMap.get(topic.id) ?? null;
      return { ...topic, mastery: evidence?.mastery ?? null, evidenceCount: evidence?.evidenceCount ?? 0, state: evidence?.state ?? "unseen" };
    });
    const measured = topics.filter((topic) => topic.evidenceCount > 0);
    const evidenceCount = measured.reduce((total, topic) => total + topic.evidenceCount, 0);
    const mastery = measured.length ? measured.reduce((total, topic) => total + topic.mastery * Math.max(1, topic.evidenceCount), 0) / Math.max(1, evidenceCount) : null;
    return { ...subject, topics, mastery, measuredTopics: measured.length, totalTopics: topics.length, evidenceCount };
  });
}

export function overlapExamTargets(current, next) {
  const currentNodes = new Set(current.knowledgeNodeIds);
  const nextNodes = new Set(next.knowledgeNodeIds);
  const shared = [...nextNodes].filter((id) => currentNodes.has(id));
  return {
    shared,
    newNodes: [...nextNodes].filter((id) => !currentNodes.has(id)),
    noLongerRequired: [...currentNodes].filter((id) => !nextNodes.has(id)),
    overlapRatio: nextNodes.size ? shared.length / nextNodes.size : 0,
  };
}

export function countKnowledgeTree(tree) {
  return tree.reduce((totals, subject) => ({
    subjects: totals.subjects + 1,
    topics: totals.topics + subject.topics.length,
    subtopics: totals.subtopics + subject.topics.reduce((sum, topic) => sum + topic.subtopics.length, 0),
  }), { subjects: 0, topics: 0, subtopics: 0 });
}
