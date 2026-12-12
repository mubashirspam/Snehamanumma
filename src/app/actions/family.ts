"use server";

import { inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/dal";
import { canEditTree, canManageUsers } from "@/lib/roles";
import { audit } from "@/lib/server/audit";
import { personToRow } from "@/lib/server/family";
import type { Person } from "@/lib/types";

const MAX_PHOTO = 400_000; // ~300 KB image as a data URL

function check(p: Person) {
  if (!p || typeof p.id !== "string" || !p.id || typeof p.name !== "string" || !p.name.trim()) throw new Error("Every person needs a name.");
  if (p.gender !== "male" && p.gender !== "female") throw new Error(`Gender missing for ${p.name}.`);
  if (p.photo && p.photo.length > MAX_PHOTO) throw new Error(`The photo for ${p.name} is too large.`);
}

/** Save the people that changed, and remove deleted ones. */
export async function syncPeople(input: { upsert: Person[]; remove: string[] }) {
  const viewer = await requireRole(canEditTree);
  const upsert = input.upsert ?? [];
  const remove = input.remove ?? [];
  upsert.forEach(check);
  await db.transaction(async (tx) => {
    if (remove.length) await tx.delete(schema.person).where(inArray(schema.person.id, remove));
    for (const p of upsert) {
      const row = personToRow(p);
      await tx.insert(schema.person).values(row).onConflictDoUpdate({ target: schema.person.id, set: row });
    }
  });
  const names = upsert.map((p) => p.name).slice(0, 5).join(", ");
  await audit(viewer.id, "tree.save", `${upsert.length} saved${names ? ` (${names})` : ""}, ${remove.length} removed`);
  return { ok: true as const };
}

/** Replace the whole family (Excel / JSON import). Admin only. */
export async function replaceFamily(people: Person[], familyName?: string) {
  const viewer = await requireRole(canManageUsers);
  people.forEach(check);
  await db.transaction(async (tx) => {
    await tx.delete(schema.person);
    if (people.length) await tx.insert(schema.person).values(people.map(personToRow));
    if (familyName?.trim()) {
      await tx
        .insert(schema.familySetting)
        .values({ key: "familyName", value: familyName.trim() })
        .onConflictDoUpdate({ target: schema.familySetting.key, set: { value: familyName.trim() } });
    }
  });
  await audit(viewer.id, "tree.replace", `${people.length} people`);
  return { ok: true as const };
}

export async function saveFamilyName(name: string) {
  const viewer = await requireRole(canEditTree);
  const value = name.trim().slice(0, 60);
  if (!value) throw new Error("The family name can't be empty.");
  await db
    .insert(schema.familySetting)
    .values({ key: "familyName", value })
    .onConflictDoUpdate({ target: schema.familySetting.key, set: { value } });
  await audit(viewer.id, "tree.name", value);
  return { ok: true as const };
}
