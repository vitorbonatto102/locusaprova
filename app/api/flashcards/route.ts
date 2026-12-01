import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { attempts, customFlashcards, errorLog, flashcardProgress, flashcardReviews, knowledgeReviews, learningErrors, objectiveAttempts, users } from "@/db/schema";
import units from "@/data/exam-units.json";
import exercises from "@/data/exercises.json";
import confusionPairs from "@/data/confusion-pairs.json";
import adaptiveDrills from "@/data/oab-penal/adaptive-drills.json";
import { flashcards, flashcardsForTrack, type FlashcardDefinition, type FlashcardType } from "@/data/flashcards";
import { getNewNotice } from "@/data/concursos-2026/notices";
import { resolveTrainingItem } from "@/lib/corpus.mjs";
import { flashcardSchedule, flashcardSummary, selectFlashcards } from "@/lib/flashcard-engine.mjs";
import { memoryStatus, objectiveMemoryByNode, penalMemoryBySkill } from "@/lib/memory-engine.mjs";
import { getPoliceProgramByTrackId, policeQuestions } from "@/lib/police-data";
import { ensurePoliceCatalog } from "@/lib/police-context";
import { getStudyTrack } from "@/lib/study-track";
import { ensureUser } from "@/lib/user-context";
import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { lockLearner } from "@/lib/study-write";

const MODES = new Set(["today", "customized", "errors", "risk", "quick", "all"]);
const TYPES = new Set<FlashcardType>(["concept", "comparison", "cloze", "rule_exception", "microcase", "legal_basis", "formula_nonlegal", "piece_thesis"]);

function clean(value: unknown, maximum: number) {
  return String(value ?? "").trim().replace(/\s+/g, " ").slice(0, maximum);
}

function safeUrl(value: unknown) {
  const text = clean(value, 500);
  if (!text) return null;
  try {
    const url = new URL(text);
    return ["http:", "https:"].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

function customDefinition(row: typeof customFlashcards.$inferSelect): FlashcardDefinition {
  return {
    id: row.id,
    tracks: [row.trackId],
    type: row.cardType as FlashcardType,
    disciplineId: row.disciplineId,
    disciplineLabel: row.disciplineLabel,
    topicId: row.topicId,
    topicLabel: row.topicLabel,
    subtopic: row.subtopic ?? "Cartão pessoal",
    knowledgeKey: `custom:${row.id}`,
    front: row.front,
    back: row.back,
    explanation: "Cartão criado pelo aluno. A autoavaliação agenda novas recuperações, mas não substitui uma questão corrigida.",
    source: { label: row.sourceLabel ?? "Criado pelo aluno", url: row.sourceUrl ?? "", version: "conteúdo pessoal" },
    authoredByUser: true,
  };
}

async function signalsForTrack(db: ReturnType<typeof getDb>, userId: string, trackId: string, now: Date) {
  const signals = new Map<string, { memoryState: string; error: boolean; due: boolean }>();
  const program = getPoliceProgramByTrackId(trackId);
  if (program) {
    await ensurePoliceCatalog(db, now);
    const [history, reviews, errors] = await Promise.all([
      db.select().from(objectiveAttempts).where(eq(objectiveAttempts.userId, userId)).orderBy(desc(objectiveAttempts.createdAt)),
      db.select().from(knowledgeReviews).where(and(eq(knowledgeReviews.userId, userId), isNull(knowledgeReviews.completedAt))),
      db.select().from(learningErrors).where(and(eq(learningErrors.userId, userId), isNull(learningErrors.resolvedAt))),
    ]);
    const memory = objectiveMemoryByNode(history, policeQuestions);
    const due = new Set(reviews.filter((row) => row.scheduledFor <= now).map((row) => row.knowledgeNodeId));
    const errorsByNode = new Set(errors.map((row) => row.knowledgeNodeId));
    for (const card of flashcards.filter((item) => item.tracks.includes(trackId))) {
      signals.set(card.knowledgeKey, { memoryState: memoryStatus(memory.get(card.knowledgeKey), now), error: errorsByNode.has(card.knowledgeKey), due: due.has(card.knowledgeKey) });
    }
    return signals;
  }
  const [history, errors] = await Promise.all([
    db.select().from(attempts).where(and(eq(attempts.userId, userId), eq(attempts.trackId, trackId))).orderBy(desc(attempts.createdAt)),
    db.select().from(errorLog).where(and(eq(errorLog.userId, userId), eq(errorLog.trackId, trackId), eq(errorLog.resolved, false))),
  ]);
  const memory = penalMemoryBySkill(history, (id: string) => resolveTrainingItem(id, units, confusionPairs, exercises, adaptiveDrills));
  const errorSkills = new Set(errors.flatMap((row) => resolveTrainingItem(row.exerciseId, units, confusionPairs, exercises, adaptiveDrills)?.skillIds ?? []));
  for (const card of flashcards.filter((item) => item.tracks.includes(trackId))) {
    signals.set(card.knowledgeKey, { memoryState: memoryStatus(memory.get(card.knowledgeKey), now), error: errorSkills.has(card.knowledgeKey), due: false });
  }
  return signals;
}

export async function GET(request: Request) {
  const identity = await getAuthenticatedUser();
  if (!identity) return unauthorized();
  try {
    const db = getDb();
    const now = new Date();
    await ensureUser(db, identity, now);
    const [learner] = await db.select().from(users).where(eq(users.id, identity.id)).limit(1);
    const track = getStudyTrack(learner.activeTrackId);
    if (!track || track.contentStatus !== "complete") return Response.json({ error: "Objetivo ativo indisponível" }, { status: 409 });
    const personalRows = await db.select().from(customFlashcards).where(and(eq(customFlashcards.userId, identity.id), eq(customFlashcards.trackId, track.id), eq(customFlashcards.active, true))).orderBy(desc(customFlashcards.createdAt));
    const cards = [...flashcardsForTrack(track.id, getNewNotice(track.id)), ...personalRows.map(customDefinition)];
    const cardIds = cards.map((card) => card.id);
    const [progress, signals] = await Promise.all([
      cardIds.length ? db.select().from(flashcardProgress).where(and(eq(flashcardProgress.userId, identity.id), inArray(flashcardProgress.cardId, cardIds))) : Promise.resolve([]),
      signalsForTrack(db, identity.id, track.id, now),
    ]);
    const summary = flashcardSummary(cards, progress, signals, now);
    const facets = {
      disciplines: [...new Map(cards.map((card) => [card.disciplineId, { id: card.disciplineId, label: card.disciplineLabel }])).values()],
      topics: [...new Map(cards.map((card) => [card.topicId, { id: card.topicId, label: card.topicLabel, disciplineId: card.disciplineId }])).values()],
    };
    const url = new URL(request.url);
    const mode = MODES.has(url.searchParams.get("mode") ?? "") ? url.searchParams.get("mode")! : "today";
    if (mode === "all" && url.searchParams.get("summary") === "1") return Response.json({ track, summary, facets, customCount: personalRows.length }, { headers: { "cache-control": "no-store" } });
    const minutes = Math.max(5, Math.min(10, Number(url.searchParams.get("minutes")) || 10));
    const selected = selectFlashcards({
      cards,
      progress,
      signals,
      mode,
      minutes,
      limit: Number(url.searchParams.get("limit")) || undefined,
      disciplineId: url.searchParams.get("discipline"),
      topicId: url.searchParams.get("topic"),
      now,
    });
    return Response.json({ track, mode, minutes, summary, facets, customCount: personalRows.length, cards: selected.map((item: { card: FlashcardDefinition; state: string; memoryState: string; reason: string; progress: unknown }) => ({ ...item.card, state: item.state, memoryState: item.memoryState, reason: item.reason, progress: item.progress })) }, { headers: { "cache-control": "no-store, max-age=0" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Flashcards indisponíveis" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const identity = await getAuthenticatedUser();
  if (!identity) return unauthorized();
  try {
    const payload = await request.json() as Record<string, unknown>;
    const db = getDb();
    const now = new Date();
    await ensureUser(db, identity, now);
    return await db.transaction(async (tx) => {
      const learner = await lockLearner(tx, identity.id);
      const track = getStudyTrack(learner.activeTrackId);
      if (!track || track.contentStatus !== "complete") return Response.json({ error: "Objetivo ativo indisponível" }, { status: 409 });
      if (payload.action === "create") {
        const front = clean(payload.front, 700), back = clean(payload.back, 1200);
        const disciplineLabel = clean(payload.disciplineLabel, 100), topicLabel = clean(payload.topicLabel, 120);
        if (!front || !back || !disciplineLabel || !topicLabel) return Response.json({ error: "Preencha frente, verso, disciplina e assunto" }, { status: 400 });
        const cardType = TYPES.has(payload.cardType as FlashcardType) ? payload.cardType as FlashcardType : "concept";
        const id = `custom:${crypto.randomUUID()}`;
        await tx.insert(customFlashcards).values({
          id, userId: identity.id, trackId: track.id,
          disciplineId: clean(payload.disciplineId, 100) || `custom-discipline:${disciplineLabel.toLowerCase().replace(/\W+/g, "-")}`,
          disciplineLabel,
          topicId: clean(payload.topicId, 120) || `custom-topic:${topicLabel.toLowerCase().replace(/\W+/g, "-")}`,
          topicLabel,
          subtopic: clean(payload.subtopic, 120) || null,
          cardType, front, back,
          legalBasis: clean(payload.legalBasis, 240) || null,
          sourceLabel: clean(payload.sourceLabel, 160) || "Criado pelo aluno",
          sourceUrl: safeUrl(payload.sourceUrl), active: true, createdAt: now, updatedAt: now,
        });
        return Response.json({ id }, { status: 201 });
      }
      if (payload.action !== "review") return Response.json({ error: "Ação inválida" }, { status: 400 });
      const cardId = clean(payload.cardId, 140), rating = clean(payload.rating, 20), reviewId = clean(payload.reviewId, 140);
      if (!cardId || !["wrong", "hard", "easy"].includes(rating) || !/^[a-zA-Z0-9:_-]{8,140}$/.test(reviewId)) return Response.json({ error: "Revisão inválida" }, { status: 400 });
      const [existingReview] = await tx.select().from(flashcardReviews).where(and(eq(flashcardReviews.id, reviewId), eq(flashcardReviews.userId, identity.id))).limit(1);
      if (existingReview) {
        const [current] = await tx.select().from(flashcardProgress).where(and(eq(flashcardProgress.userId, identity.id), eq(flashcardProgress.cardId, cardId))).limit(1);
        return Response.json({ progress: current, replayed: true });
      }
      const builtIn = flashcards.find((card) => card.id === cardId && card.tracks.includes(track.id));
      const [personal] = builtIn ? [] : await tx.select().from(customFlashcards).where(and(eq(customFlashcards.id, cardId), eq(customFlashcards.userId, identity.id), eq(customFlashcards.trackId, track.id), eq(customFlashcards.active, true))).limit(1);
      const card = builtIn ?? (personal ? customDefinition(personal) : null);
      if (!card) return Response.json({ error: "Cartão não encontrado neste objetivo" }, { status: 404 });
      const [prior] = await tx.select().from(flashcardProgress).where(and(eq(flashcardProgress.userId, identity.id), eq(flashcardProgress.cardId, cardId))).limit(1);
      const next = flashcardSchedule(prior, rating, now);
      const id = prior?.id ?? `${identity.id}:${cardId}`;
      const values = { id, userId: identity.id, cardId, knowledgeKey: card.knowledgeKey, lastTrackId: track.id, state: next.state, stabilityDays: next.stabilityDays, difficulty: next.difficulty, streak: next.streak, totalReviews: next.totalReviews, lapses: next.lapses, nextReviewAt: next.nextReviewAt, lastReviewedAt: now, updatedAt: now };
      await tx.insert(flashcardProgress).values(values).onConflictDoUpdate({ target: [flashcardProgress.userId, flashcardProgress.cardId], set: { lastTrackId: track.id, state: next.state, stabilityDays: next.stabilityDays, difficulty: next.difficulty, streak: next.streak, totalReviews: next.totalReviews, lapses: next.lapses, nextReviewAt: next.nextReviewAt, lastReviewedAt: now, updatedAt: now } });
      await tx.insert(flashcardReviews).values({ id: reviewId, userId: identity.id, cardId, trackId: track.id, rating, responseText: clean(payload.responseText, 1200) || null, evidenceWeight: next.evidenceWeight, scheduledForAfter: next.nextReviewAt, createdAt: now });
      return Response.json({ progress: values, evidence: { kind: "self_assessment", weight: next.evidenceWeight, objectiveEquivalent: false } }, { status: 201 });
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Não foi possível salvar o flashcard" }, { status: 500 });
  }
}
