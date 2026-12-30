import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { simulations } from "@/db/schema";
import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { getActiveTrackId } from "@/lib/user-context";
import { sedeTrack } from "@/data/concursos-2026/notices";
import { papers, scorePaper } from "@/lib/sede-simulation";

async function context() {
  const user = await getAuthenticatedUser();
  if (!user) return;
  const db = getDb();
  if (await getActiveTrackId(db, user.id) === sedeTrack) return { db, user };
}

export async function GET() {
  const ctx = await context();
  if (!ctx) return unauthorized();
  const { db, user } = ctx;
  const rows = await db.select().from(simulations)
    .where(and(eq(simulations.userId, user.id), eq(simulations.trackId, sedeTrack)))
    .orderBy(desc(simulations.createdAt)).limit(10);
  return Response.json({
    storageKey: sedeTrack + ":" + user.id,
    papers: papers.map((paper) => paper.map(({question}) => ({id: question.id, statement: question.statement, options: question.options}))),
    history: rows.filter((row) => row.examId.startsWith("sede-v1-")).map((row) => ({
      version: Number(row.examId.slice(-1)), date: row.createdAt, result: JSON.parse(row.correctionJson),
    })),
  }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const ctx = await context();
  if (!ctx) return unauthorized();
  const { db, user } = ctx;
  const data = await request.json().catch(() => null);
  if (!data || ![0,1].includes(data.version) || !/^[a-f0-9-]{36}$/i.test(data.runId) ||
      !Number.isInteger(data.seconds) || data.seconds < 0 || data.seconds > 10800) {
    return Response.json({ error: "Simulado inválido" }, { status: 400 });
  }
  let result;
  try { result = scorePaper(data.version, data.answers); }
  catch { return Response.json({ error: "Respostas inválidas" }, { status: 400 }); }
  const examId = "sede-v1-" + data.version;
  const id = examId + ":" + user.id + ":" + data.runId;
  const [saved] = await db.insert(simulations).values({
    id, userId: user.id, trackId: sedeTrack, examId, durationSeconds: data.seconds,
    totalScore: result.score, maxScore: 100, answersJson: JSON.stringify(data.answers),
    correctionJson: JSON.stringify(result), createdAt: new Date(),
  }).onConflictDoNothing().returning();
  const row = saved ?? (await db.select().from(simulations).where(and(eq(simulations.id, id), eq(simulations.userId, user.id))))[0];
  return Response.json({ version: data.version, date: row.createdAt, result: JSON.parse(row.correctionJson) });
}
