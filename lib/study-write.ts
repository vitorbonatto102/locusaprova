import { eq } from "drizzle-orm";
import type { getDb } from "@/db";
import { users } from "@/db/schema";

export type StudyTransaction = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

/** Serialize study writes for the same learner, including requests from other tabs. */
export async function lockLearner(tx: StudyTransaction, userId: string) {
  const [learner] = await tx.select().from(users).where(eq(users.id, userId)).for("update");
  if (!learner) throw new Error("Perfil indisponível");
  return learner;
}
