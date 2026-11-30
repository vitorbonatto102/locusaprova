import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { simulations } from "@/db/schema";
import { getAuthenticatedUser, unauthorized } from "@/lib/auth";
import { ensureUser } from "@/lib/user-context";
import { scoreOab47Type1 } from "@/lib/oab-first-simulation.mjs";

const TRACK = "oab-first-phase";
const EXAM = "oab-47-type-1-2026";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return unauthorized();
  try {
    const db = getDb();
    await ensureUser(db, user);
    const rows = await db.select().from(simulations).where(and(eq(simulations.userId, user.id), eq(simulations.trackId, TRACK))).orderBy(desc(simulations.createdAt)).limit(30);
    return Response.json({ simulations: rows.map((row) => ({ id: row.id, examId: row.examId, score: row.totalScore, maxScore: row.maxScore, durationSeconds: row.durationSeconds, createdAt: row.createdAt, passed: row.totalScore >= 40 })) }, { headers: { "cache-control": "no-store" } });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Histórico indisponível" }, { status: 500 }); }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return unauthorized();
  try {
    const payload = await request.json() as { answers?: (string | null)[]; durationSeconds?: number; runId?: string };
    if (typeof payload.runId !== "string" || !/^[a-f0-9-]{36}$/i.test(payload.runId)) return Response.json({ error: "Identificador do simulado inválido" }, { status: 400 });
    let result;
    try { result = scoreOab47Type1(payload.answers); }
    catch { return Response.json({ error: "Folha de respostas inválida" }, { status: 400 }); }
    const durationSeconds = Number(payload.durationSeconds);
    if (!Number.isInteger(durationSeconds) || durationSeconds < 0 || durationSeconds > 18000) return Response.json({ error: "Duração inválida" }, { status: 400 });
    const db = getDb();
    await ensureUser(db, user);
    const id = `oab47:${user.id}:${payload.runId}`;
    const [created] = await db.insert(simulations).values({ id, userId: user.id, trackId: TRACK, examId: EXAM, durationSeconds, totalScore: result.score, maxScore: 80, answersJson: JSON.stringify(payload.answers), correctionJson: JSON.stringify(result.correction), createdAt: new Date() }).onConflictDoNothing().returning({ id: simulations.id });
    if (created) return Response.json({ id, ...result }, { status: 201 });
    const [saved] = await db.select().from(simulations).where(and(eq(simulations.id, id), eq(simulations.userId, user.id), eq(simulations.trackId, TRACK)));
    return Response.json({ id, score: saved.totalScore, maxScore: saved.maxScore, passed: saved.totalScore >= 40, correction: JSON.parse(saved.correctionJson) });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Erro ao salvar o simulado" }, { status: 500 }); }
}
