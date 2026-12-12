// No "server-only" here: scripts/seed.ts uses it too.
import type { schema } from "@/db";
import type { Person } from "@/lib/types";

type Row = (typeof schema.person)["$inferSelect"];

export function rowToPerson(r: Row): Person {
  return {
    id: r.id,
    name: r.name,
    gender: r.gender === "female" ? "female" : "male",
    dob: r.dob,
    dod: r.dod,
    photo: r.photo,
    house: r.house ?? undefined,
    occupation: r.occupation ?? undefined,
    location: r.location ?? undefined,
    phone: r.phone ?? undefined,
    bio: r.bio ?? undefined,
    fatherId: r.fatherId,
    motherId: r.motherId,
    spouseIds: r.spouseIds ?? [],
  };
}

export function personToRow(p: Person): typeof schema.person.$inferInsert {
  const t = (v?: string | null) => (v && v.trim() ? v.trim() : null);
  return {
    id: p.id,
    name: p.name.trim(),
    gender: p.gender,
    dob: p.dob ?? "",
    dod: t(p.dod),
    photo: t(p.photo),
    house: t(p.house),
    occupation: t(p.occupation),
    location: t(p.location),
    phone: t(p.phone),
    bio: t(p.bio),
    fatherId: p.fatherId ?? null,
    motherId: p.motherId ?? null,
    spouseIds: [...new Set(p.spouseIds ?? [])],
    updatedAt: new Date(),
  };
}

