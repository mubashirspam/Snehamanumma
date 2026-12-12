"use server";

import { and, eq, ne } from "drizzle-orm";
import { refresh } from "next/cache";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/dal";
import { asRole, canManageUsers } from "@/lib/roles";
import { audit } from "@/lib/server/audit";
import { createLogin, setPassword } from "@/lib/server/users";

export type UserActionState = { ok?: boolean; error?: string; message?: string } | null;

export async function createUserAction(_: UserActionState, f: FormData): Promise<UserActionState> {
  try {
    const admin = await requireRole(canManageUsers);
    const username = String(f.get("username") ?? "");
    await createLogin({
      username,
      name: String(f.get("name") ?? ""),
      password: String(f.get("password") ?? ""),
      role: asRole(f.get("role")),
      personId: String(f.get("personId") ?? "") || null,
    });
    await audit(admin.id, "user.create", username);
    refresh();
    return { ok: true, message: "Login created." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not create the login." };
  }
}

async function adminCount() {
  const rows = await db.select({ id: schema.user.id }).from(schema.user).where(and(eq(schema.user.role, "admin"), eq(schema.user.banned, false)));
  return rows.length;
}

export async function updateUserAction(userId: string, patch: { role?: string; personId?: string | null; banned?: boolean; name?: string }) {
  const admin = await requireRole(canManageUsers);
  const [target] = await db.select().from(schema.user).where(eq(schema.user.id, userId));
  if (!target) throw new Error("Login not found.");
  const losesAdmin = target.role === "admin" && ((patch.role && patch.role !== "admin") || patch.banned);
  if (losesAdmin && (await adminCount()) <= 1) throw new Error("Keep at least one admin.");
  const set: Partial<typeof schema.user.$inferInsert> = { updatedAt: new Date() };
  if (patch.role) set.role = asRole(patch.role);
  if (patch.personId !== undefined) set.personId = patch.personId || null;
  if (patch.banned !== undefined) set.banned = patch.banned;
  if (patch.name?.trim()) set.name = patch.name.trim();
  await db.update(schema.user).set(set).where(eq(schema.user.id, userId));
  if (patch.banned) await db.delete(schema.session).where(eq(schema.session.userId, userId));
  await audit(admin.id, "user.update", `${target.username}: ${JSON.stringify(patch)}`);
  refresh();
}

export async function resetPasswordAction(userId: string, password: string) {
  const admin = await requireRole(canManageUsers);
  await setPassword(userId, password);
  await audit(admin.id, "user.password", userId);
  refresh();
}

export async function deleteUserAction(userId: string) {
  const admin = await requireRole(canManageUsers);
  if (userId === admin.id) throw new Error("You can't delete your own login.");
  const [target] = await db.select().from(schema.user).where(eq(schema.user.id, userId));
  if (!target) return;
  if (target.role === "admin") {
    const others = await db.select({ id: schema.user.id }).from(schema.user).where(and(eq(schema.user.role, "admin"), ne(schema.user.id, userId)));
    if (!others.length) throw new Error("Keep at least one admin.");
  }
  await db.delete(schema.user).where(eq(schema.user.id, userId));
  await audit(admin.id, "user.delete", target.username ?? userId);
  refresh();
}
