import type { CollectionSummary } from "@/lib/server/fund";
import type { CollectionLite } from "./forms";

export function toLite(c: CollectionSummary, memberIds?: string[]): CollectionLite {
  return { id: c.id, name: c.name, kind: c.kind, amountPaise: c.amountPaise, startDate: c.startDate, endDate: c.endDate, status: c.status, description: c.description, memberIds: memberIds ?? c.members.map((m) => m.id), members: c.members };
}
