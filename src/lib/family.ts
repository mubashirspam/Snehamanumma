import { compareDates } from "./dates";
import type { Person } from "./types";

export interface FamilyIndex {
  people: Person[];
  byId: Map<string, Person>;
  /** Children of a person, sorted by date of birth. */
  childrenOf: Map<string, Person[]>;
  /** Root (eldest ancestor) of the main tree, usually Uppa. */
  rootId: string | null;
  /** 1-based generation number; spouses share their partner's generation. */
  generation: Map<string, number>;
  /** Id of the root's child whose branch this person belongs to (null for the root couple). */
  branchOf: Map<string, string | null>;
  /** True for members descended from the root (not married in). */
  isBlood: Map<string, boolean>;
  descendantCount: Map<string, number>;
  /** Root's children ordered by birth: the family branches. */
  branches: Person[];
  maxGeneration: number;
  /** People who are not connected to the main tree. */
  unlinked: Person[];
}

export const byDob = (a: Person, b: Person) => compareDates(a.dob, b.dob);

export function buildIndex(people: Person[]): FamilyIndex {
  const byId = new Map(people.map((p) => [p.id, p]));
  const childrenOf = new Map<string, Person[]>();
  for (const p of people) {
    for (const parentId of [p.fatherId, p.motherId]) {
      if (!parentId || !byId.has(parentId)) continue;
      const list = childrenOf.get(parentId) ?? [];
      list.push(p);
      childrenOf.set(parentId, list);
    }
  }
  for (const list of childrenOf.values()) list.sort(byDob);

  const descendantCount = new Map<string, number>();
  const countDesc = (id: string, seen = new Set<string>()): number => {
    if (descendantCount.has(id)) return descendantCount.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    const kids = childrenOf.get(id) ?? [];
    const total = kids.reduce((sum, k) => sum + 1 + countDesc(k.id, seen), 0);
    descendantCount.set(id, total);
    return total;
  };
  people.forEach((p) => countDesc(p.id));

  // Root: parentless person with the most descendants (prefer the husband of a couple).
  const parentless = people.filter((p) => !hasParents(p, byId));
  let root: Person | null = null;
  for (const p of parentless) {
    if (
      !root ||
      descendantCount.get(p.id)! > descendantCount.get(root.id)! ||
      (descendantCount.get(p.id) === descendantCount.get(root.id) && p.gender === "male" && root.gender !== "male")
    ) {
      root = p;
    }
  }

  const generation = new Map<string, number>();
  const branchOf = new Map<string, string | null>();
  const isBlood = new Map<string, boolean>();
  const branches = root ? [...(childrenOf.get(root.id) ?? [])] : [];

  if (root) {
    const visit = (p: Person, gen: number, branch: string | null) => {
      if (generation.has(p.id) && isBlood.get(p.id)) return;
      generation.set(p.id, gen);
      branchOf.set(p.id, branch);
      isBlood.set(p.id, true);
      for (const sid of p.spouseIds) {
        if (!byId.has(sid) || isBlood.get(sid)) continue;
        generation.set(sid, gen);
        branchOf.set(sid, branch);
        isBlood.set(sid, false);
      }
      for (const kid of childrenOf.get(p.id) ?? []) visit(kid, gen + 1, branch ?? kid.id);
    };
    visit(root, 1, null);
    // The root's spouse(s) are the founding couple, not in-laws.
    for (const sid of root.spouseIds) if (byId.has(sid)) isBlood.set(sid, true);
  }

  const unlinked = people.filter((p) => !generation.has(p.id));
  let maxGeneration = 1;
  for (const g of generation.values()) maxGeneration = Math.max(maxGeneration, g);

  return {
    people,
    byId,
    childrenOf,
    rootId: root?.id ?? null,
    generation,
    branchOf,
    isBlood,
    descendantCount,
    branches,
    maxGeneration,
    unlinked,
  };
}

function hasParents(p: Person, byId: Map<string, Person>) {
  return (!!p.fatherId && byId.has(p.fatherId)) || (!!p.motherId && byId.has(p.motherId));
}

export function parentsOf(index: FamilyIndex, p: Person) {
  const father = p.fatherId ? index.byId.get(p.fatherId) ?? null : null;
  const mother = p.motherId ? index.byId.get(p.motherId) ?? null : null;
  return { father, mother };
}

export function spousesOf(index: FamilyIndex, p: Person) {
  return p.spouseIds.map((id) => index.byId.get(id)).filter(Boolean) as Person[];
}

export function siblingsOf(index: FamilyIndex, p: Person) {
  const ids = new Set<string>();
  const out: Person[] = [];
  for (const parentId of [p.fatherId, p.motherId]) {
    if (!parentId) continue;
    for (const kid of index.childrenOf.get(parentId) ?? []) {
      if (kid.id === p.id || ids.has(kid.id)) continue;
      ids.add(kid.id);
      out.push(kid);
    }
  }
  return out.sort(byDob);
}

/** Children of a person including the children of their spouses (for couples). */
export function coupleChildren(index: FamilyIndex, p: Person) {
  const seen = new Set<string>();
  const out: Person[] = [];
  for (const id of [p.id, ...p.spouseIds]) {
    for (const kid of index.childrenOf.get(id) ?? []) {
      if (seen.has(kid.id)) continue;
      seen.add(kid.id);
      out.push(kid);
    }
  }
  return out.sort(byDob);
}

/** The blood member a tree node hangs from: the person themself, or their blood spouse. */
export function bloodAnchor(index: FamilyIndex, p: Person): Person {
  if (index.isBlood.get(p.id) !== false) return p;
  const spouse = p.spouseIds.map((id) => index.byId.get(id)).find((s) => s && index.isBlood.get(s.id));
  return spouse ?? p;
}

/** Blood line from the root down to this person (spouses resolve to their partner's line). */
export function lineage(index: FamilyIndex, p: Person): Person[] {
  const chain: Person[] = [];
  let cur: Person | undefined = bloodAnchor(index, p);
  const seen = new Set<string>();
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    chain.unshift(cur);
    const { father, mother } = parentsOf(index, cur);
    const next: Person | null =
      father && index.generation.has(father.id) && index.isBlood.get(father.id)
        ? father
        : mother && index.generation.has(mother.id)
          ? mother
          : father;
    cur = next ?? undefined;
  }
  if (chain[chain.length - 1]?.id !== p.id) chain.push(p);
  return chain;
}

export function descendantsOf(index: FamilyIndex, id: string): Person[] {
  const out: Person[] = [];
  const seen = new Set<string>();
  const walk = (pid: string) => {
    for (const kid of index.childrenOf.get(pid) ?? []) {
      if (seen.has(kid.id)) continue;
      seen.add(kid.id);
      out.push(kid);
      walk(kid.id);
    }
  };
  walk(id);
  return out;
}

export function initials(name: string) {
  const parts = name
    .replace(/^(Haji|Hajji|Dr\.?|Late)\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function searchPeople(people: Person[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return people;
  return people.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.house?.toLowerCase().includes(q) ||
      p.location?.toLowerCase().includes(q) ||
      p.occupation?.toLowerCase().includes(q),
  );
}
