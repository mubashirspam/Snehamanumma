import { type FamilyIndex, parentsOf } from "./family";
import { compareDates, yearOf } from "@/lib/dates";
import type { Person } from "./types";

export interface PathStep {
  person: Person;
  /** How this person relates to the previous step, e.g. "father", "wife". */
  label: string | null;
}

export interface Relationship {
  /** "B is A's ___" */
  english: string;
  malayalam?: string;
  kind: "self" | "blood" | "marriage" | "none";
  commonAncestor?: Person | null;
  path: PathStep[];
}

const g = (p: Person, male: string, female: string) => (p.gender === "male" ? male : female);

function ancestorDistances(index: FamilyIndex, start: Person) {
  const dist = new Map<string, number>([[start.id, 0]]);
  const queue: Person[] = [start];
  while (queue.length) {
    const cur = queue.shift()!;
    const { father, mother } = parentsOf(index, cur);
    for (const parent of [father, mother]) {
      if (!parent || dist.has(parent.id)) continue;
      dist.set(parent.id, dist.get(cur.id)! + 1);
      queue.push(parent);
    }
  }
  return dist;
}

const greats = (n: number) => (n > 0 ? "great-".repeat(n) : "");
const ordinalWord = ["", "first", "second", "third", "fourth", "fifth"];
const timesWord = ["", "once", "twice", "three times", "four times"];

interface BloodTerm {
  english: string;
  malayalam?: string;
}

function bloodTerm(index: FamilyIndex, a: Person, b: Person, up: number, down: number, lcaId: string): BloodTerm {
  if (up === 0 && down === 0) return { english: "self" };
  if (up === 0) {
    if (down === 1) return { english: g(b, "son", "daughter"), malayalam: g(b, "മകൻ", "മകൾ") };
    return {
      english: `${greats(down - 2)}${g(b, "grandson", "granddaughter")}`,
      malayalam: down === 2 ? g(b, "പേരമകൻ", "പേരമകൾ") : undefined,
    };
  }
  if (down === 0) {
    if (up === 1) return { english: g(b, "father", "mother"), malayalam: g(b, "ഉപ്പ", "ഉമ്മ") };
    return {
      english: `${greats(up - 2)}${g(b, "grandfather", "grandmother")}`,
      malayalam: up === 2 ? g(b, "ഉപ്പാപ്പ", "ഉമ്മാമ") : undefined,
    };
  }
  if (up === 1 && down === 1) {
    if (!yearOf(a.dob) || !yearOf(b.dob)) return { english: g(b, "brother", "sister") };
    const elder = compareDates(b.dob, a.dob) < 0;
    return {
      english: `${elder ? "elder" : "younger"} ${g(b, "brother", "sister")}`,
      malayalam: elder ? g(b, "ഇക്കാക്ക", "ഇത്താത്ത") : g(b, "അനിയൻ", "അനിയത്തി"),
    };
  }
  if (up === 1) {
    const base = g(b, "nephew", "niece");
    return {
      english: down === 2 ? base : `${greats(down - 3)}grand-${base}`,
      malayalam: down === 2 ? g(b, "മരുമകൻ", "മരുമകൾ") : undefined,
    };
  }
  if (down === 1) {
    const base = g(b, "uncle", "aunt");
    if (up > 2) return { english: `${greats(up - 3)}grand-${base}` };
    // A's parent on this side decides the Malayalam word.
    const { father, mother } = parentsOf(index, a);
    const viaFather = !!father && ancestorDistances(index, father).has(lcaId);
    const parentOnSide = viaFather ? father : mother;
    const elderThanParent = parentOnSide && yearOf(b.dob) && yearOf(parentOnSide.dob) ? compareDates(b.dob, parentOnSide.dob) < 0 : false;
    let malayalam: string | undefined;
    if (viaFather) malayalam = b.gender === "male" ? (elderThanParent ? "മൂത്താപ്പ" : "എളാപ്പ") : "അമ്മായി";
    else malayalam = b.gender === "male" ? "മാമ" : elderThanParent ? "മൂത്തുമ്മ" : "എളേമ";
    return {
      english: `${base} (${viaFather ? "father's" : "mother's"} ${g(b, "brother", "sister")})`,
      malayalam,
    };
  }
  const degree = Math.min(up, down) - 1;
  const removed = Math.abs(up - down);
  const deg = ordinalWord[degree] ?? `${degree}th`;
  const rem = removed ? ` ${timesWord[removed] ?? `${removed} times`} removed` : "";
  return { english: `${deg} cousin${rem}` };
}

function bloodRelation(index: FamilyIndex, a: Person, b: Person) {
  const da = ancestorDistances(index, a);
  const db = ancestorDistances(index, b);
  let best: { id: string; up: number; down: number } | null = null;
  for (const [id, up] of da) {
    const down = db.get(id);
    if (down === undefined) continue;
    if (!best || up + down < best.up + best.down) best = { id, up, down };
  }
  if (!best) return null;
  return { ...bloodTerm(index, a, b, best.up, best.down, best.id), lca: index.byId.get(best.id) ?? null, up: best.up, down: best.down };
}

function inLawTerm(blood: { english: string; up: number; down: number }, spouse: Person, a: Person): BloodTerm {
  const { up, down } = blood;
  const husbandOrWife = g(spouse, "husband", "wife");
  if (up === 0 && down === 1) return { english: g(spouse, "son-in-law", "daughter-in-law"), malayalam: g(spouse, "മരുമകൻ", "മരുമകൾ") };
  if (up === 0 && down === 2) return { english: g(spouse, "grandson-in-law", "granddaughter-in-law") };
  if (up === 1 && down === 1) return { english: g(spouse, "brother-in-law", "sister-in-law"), malayalam: spouse.gender === "male" ? "അളിയൻ" : undefined };
  if (up === 1 && down === 0) return { english: g(spouse, "step-father", "step-mother") };
  if (up === 2 && down === 1) return { english: `${g(spouse, "uncle", "aunt")} by marriage (${blood.english.replace(/ \(.*\)/, "")}'s ${husbandOrWife})` };
  void a;
  return { english: `${blood.english}'s ${husbandOrWife}` };
}

function spouseSideTerm(blood: { english: string; up: number; down: number }, b: Person, spouse: Person): BloodTerm {
  const { up, down } = blood;
  const side = g(spouse, "husband's", "wife's");
  if (up === 1 && down === 0) return { english: g(b, "father-in-law", "mother-in-law"), malayalam: g(b, "അമ്മായിയപ്പൻ", "അമ്മായിയമ്മ") };
  if (up === 2 && down === 0) return { english: g(b, "grandfather-in-law", "grandmother-in-law") };
  if (up === 1 && down === 1) return { english: g(b, "brother-in-law", "sister-in-law"), malayalam: b.gender === "male" ? "അളിയൻ" : "നാത്തൂൻ" };
  if (up === 0 && down === 1) return { english: g(b, "step-son", "step-daughter") };
  return { english: `${side} ${blood.english}` };
}

/** Shortest chain through parent / child / spouse links, labelled step by step. */
export function findPath(index: FamilyIndex, a: Person, b: Person): PathStep[] {
  const prev = new Map<string, { from: string; label: string } | null>([[a.id, null]]);
  const queue = [a.id];
  while (queue.length) {
    const id = queue.shift()!;
    if (id === b.id) break;
    const p = index.byId.get(id)!;
    const links: { to: Person; label: string }[] = [];
    const { father, mother } = parentsOf(index, p);
    if (father) links.push({ to: father, label: "father" });
    if (mother) links.push({ to: mother, label: "mother" });
    for (const sid of p.spouseIds) {
      const s = index.byId.get(sid);
      if (s) links.push({ to: s, label: g(s, "husband", "wife") });
    }
    for (const kid of index.childrenOf.get(id) ?? []) links.push({ to: kid, label: g(kid, "son", "daughter") });
    for (const link of links) {
      if (prev.has(link.to.id)) continue;
      prev.set(link.to.id, { from: id, label: link.label });
      queue.push(link.to.id);
    }
  }
  if (!prev.has(b.id)) return [];
  const steps: PathStep[] = [];
  let cur: string | null = b.id;
  while (cur) {
    const entry = prev.get(cur);
    steps.unshift({ person: index.byId.get(cur)!, label: entry?.label ?? null });
    cur = entry?.from ?? null;
  }
  return steps;
}

export function relate(index: FamilyIndex, a: Person, b: Person): Relationship {
  const path = findPath(index, a, b);
  if (a.id === b.id) return { english: "the same person", kind: "self", path };

  if (a.spouseIds.includes(b.id)) {
    return { english: g(b, "husband", "wife"), malayalam: g(b, "ഭർത്താവ്", "ഭാര്യ"), kind: "marriage", path };
  }

  const blood = bloodRelation(index, a, b);
  if (blood) return { english: blood.english, malayalam: blood.malayalam, kind: "blood", commonAncestor: blood.lca, path };

  // B married one of A's blood relatives.
  for (const sid of b.spouseIds) {
    const partner = index.byId.get(sid);
    if (!partner) continue;
    const rel = bloodRelation(index, a, partner);
    if (rel) return { ...inLawTerm(rel, b, a), kind: "marriage", commonAncestor: rel.lca, path };
  }
  // A married one of B's blood relatives.
  for (const sid of a.spouseIds) {
    const spouse = index.byId.get(sid);
    if (!spouse) continue;
    const rel = bloodRelation(index, spouse, b);
    if (rel) return { ...spouseSideTerm(rel, b, spouse), kind: "marriage", commonAncestor: rel.lca, path };
  }
  if (path.length) return { english: "relative by marriage", kind: "marriage", path };
  return { english: "not connected in this tree", kind: "none", path };
}
