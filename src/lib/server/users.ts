// Shared by the admin server actions and scripts/create-user.ts (so no "server-only" here).
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { asRole, type Role } from "@/lib/roles";

export const USERNAME_RE = /^[a-z0-9_.]{3,30}$/;

export function normaliseUsername(v: string) {
  return v.trim().toLowerCase();
}

export async function createLogin(input: { username: string; name: string; password: string; role: Role; personId?: string | null }) {
  const username = normaliseUsername(input.username);
  if (!USERNAME_RE.test(username)) throw new Error("Username: 3–30 characters, only a–z, 0–9, dot and underscore.");
  if (input.password.length < 6) throw new Error("Password must be at least 6 characters.");
  if (!input.name.trim()) throw new Error("Enter the person's name.");
  const [taken] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.username, username));
  if (taken) throw new Error(`The username “${username}” is already taken.`);
  const id = crypto.randomUUID();
  const now = new Date();
  const hash = await hashPassword(input.password);
  await db.transaction(async (tx) => {
    await tx.insert(schema.user).values({
      id,
      name: input.name.trim(),
      // Better Auth needs an email; family logins use the username instead.
      email: `${username}@family.local`,
      username,
      displayUsername: username,
      role: asRole(input.role),
      personId: input.personId || null,
      createdAt: now,
      updatedAt: now,
    });
    await tx.insert(schema.account).values({ id: crypto.randomUUID(), accountId: id, providerId: "credential", userId: id, password: hash, createdAt: now, updatedAt: now });
  });
  return id;
}

export async function setPassword(userId: string, password: string) {
  if (password.length < 6) throw new Error("Password must be at least 6 characters.");
  const hash = await hashPassword(password);
  const rows = await db
    .update(schema.account)
    .set({ password: hash, updatedAt: new Date() })
    .where(eq(schema.account.userId, userId))
    .returning({ id: schema.account.id });
  if (!rows.length) {
    const now = new Date();
    await db.insert(schema.account).values({ id: crypto.randomUUID(), accountId: userId, providerId: "credential", userId, password: hash, createdAt: now, updatedAt: now });
  }
  // Sign the user out everywhere.
  await db.delete(schema.session).where(eq(schema.session.userId, userId));
}
