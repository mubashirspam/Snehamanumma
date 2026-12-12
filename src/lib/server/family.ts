import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Person } from "@/lib/types";
import { rowToPerson } from "./family-rows";

export { personToRow, rowToPerson } from "./family-rows";

export const DEFAULT_FAMILY_NAME = "Snehamanumma";

export async function loadPeople(): Promise<Person[]> {
  const rows = await db.select().from(schema.person);
  return rows.map(rowToPerson);
}

export async function loadFamilyName(): Promise<string> {
  const [row] = await db.select().from(schema.familySetting).where(eq(schema.familySetting.key, "familyName"));
  return row?.value ?? DEFAULT_FAMILY_NAME;
}

export interface FamilySnapshot {
  familyName: string;
  people: Person[];
}

export async function loadFamily(): Promise<FamilySnapshot> {
  const [people, familyName] = await Promise.all([loadPeople(), loadFamilyName()]);
  return { people, familyName };
}
