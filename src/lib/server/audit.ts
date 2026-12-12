import "server-only";
import { db, schema } from "@/db";

export async function audit(userId: string, action: string, detail?: string) {
  await db.insert(schema.auditLog).values({ userId, action, detail: detail ?? null });
}
