import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { asKind, type CollectionKind, duePeriods, periodOf, todayIST } from "@/lib/fund/periods";
import { canManageFund, type Viewer } from "@/lib/roles";

const { collection, collectionMember, payment, expense, person, user, guest } = schema;

export interface PersonName {
  id: string;
  name: string;
  gender: "male" | "female";
  house: string | null;
  /** Not in the family tree yet (a fund-only name). */
  guest: boolean;
}

/** Names for tree people and fund-only guests, by id. */
export async function loadNames(): Promise<Map<string, PersonName>> {
  const [rows, guests] = await Promise.all([
    db.select({ id: person.id, name: person.name, gender: person.gender, house: person.house }).from(person),
    db.select({ id: guest.id, name: guest.name }).from(guest),
  ]);
  const map = new Map<string, PersonName>(rows.map((r) => [r.id, { ...r, gender: r.gender === "female" ? "female" : "male", guest: false }]));
  for (const g of guests) map.set(g.id, { id: g.id, name: g.name, gender: "male", house: null, guest: true });
  return map;
}

export interface GuestView {
  id: string;
  name: string;
  note: string | null;
  collections: number;
  payments: number;
}

export async function listGuests(): Promise<GuestView[]> {
  const [guests, members, pays] = await Promise.all([
    db.select().from(guest).orderBy(guest.name),
    db.select({ personId: collectionMember.personId }).from(collectionMember),
    db.select({ personId: payment.personId }).from(payment),
  ]);
  const count = (list: { personId: string }[], id: string) => list.filter((x) => x.personId === id).length;
  return guests.map((g) => ({ id: g.id, name: g.name, note: g.note, collections: count(members, g.id), payments: count(pays, g.id) }));
}

export interface MemberName {
  id: string;
  name: string;
  guest: boolean;
}

export interface CollectionSummary {
  id: number;
  name: string;
  kind: CollectionKind;
  amountPaise: number | null;
  startDate: string;
  endDate: string | null;
  status: "active" | "closed";
  description: string | null;
  memberCount: number;
  members: MemberName[];
  collectedPaise: number;
  spentPaise: number;
  /** What members should have paid by today; null for voluntary collections. */
  expectedPaise: number | null;
  currentPeriod: string | null;
  /** Members fully paid for the current period. */
  paidNowCount: number;
  pendingCount: number;
}

export interface MyDue {
  collectionId: number;
  name: string;
  kind: CollectionKind;
  amountPaise: number | null;
  duePaise: number | null;
  paidPaise: number;
  pendingPaise: number;
  outstandingPaise: number;
  unpaidPeriods: string[];
}

export interface PaymentView {
  id: number;
  collectionId: number;
  collectionName: string;
  personId: string;
  personName: string;
  amountPaise: number;
  period: string;
  paidOn: string;
  method: string;
  reference: string | null;
  note: string | null;
  status: "pending" | "verified" | "rejected";
  recordedBy: string | null;
}

export interface ExpenseView {
  id: number;
  collectionId: number | null;
  collectionName: string | null;
  amountPaise: number;
  spentOn: string;
  category: string;
  purpose: string;
  /** Who received the money; null when the expense is private and the viewer isn't a manager. */
  beneficiary: string | null;
  beneficiaryPersonId: string | null;
  method: string;
  reference: string | null;
  private: boolean;
}

type CollectionRow = typeof collection.$inferSelect;
type PaymentRow = typeof payment.$inferSelect;

function asStatus(s: string): PaymentView["status"] {
  return s === "pending" || s === "rejected" ? s : "verified";
}

/** Sum of verified payments per (person, period) for one collection. */
function perPersonPeriod(rows: PaymentRow[]) {
  const map = new Map<string, Map<string, number>>();
  for (const p of rows) {
    if (p.status !== "verified") continue;
    let m = map.get(p.personId);
    if (!m) map.set(p.personId, (m = new Map()));
    m.set(p.period, (m.get(p.period) ?? 0) + p.amountPaise);
  }
  return map;
}

function summarise(c: CollectionRow, members: string[], pays: PaymentRow[], spent: number, today: string, names: Map<string, PersonName>): CollectionSummary {
  const kind = asKind(c.kind);
  const due = duePeriods(c, today);
  const verified = pays.filter((p) => p.status === "verified");
  const current = c.status === "active" && due.length ? periodOf(kind, today <= (c.endDate ?? today) ? today : c.endDate!) : null;
  const byPerson = perPersonPeriod(pays);
  const paidNowCount = current
    ? members.filter((m) => (byPerson.get(m)?.get(current) ?? 0) >= (c.amountPaise ?? 1)).length
    : 0;
  return {
    id: c.id,
    name: c.name,
    kind,
    amountPaise: c.amountPaise,
    startDate: c.startDate,
    endDate: c.endDate,
    status: c.status === "closed" ? "closed" : "active",
    description: c.description,
    memberCount: members.length,
    members: members
      .map((id) => ({ id, name: names.get(id)?.name ?? "Unknown", guest: names.get(id)?.guest ?? false }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    collectedPaise: verified.reduce((s, p) => s + p.amountPaise, 0),
    spentPaise: spent,
    expectedPaise: c.amountPaise != null && members.length ? c.amountPaise * due.length * members.length : null,
    currentPeriod: current,
    paidNowCount,
    pendingCount: pays.filter((p) => p.status === "pending").length,
  };
}

function dueFor(c: CollectionRow, personId: string, pays: PaymentRow[], today: string): MyDue {
  const kind = asKind(c.kind);
  const mine = pays.filter((p) => p.personId === personId);
  const verified = mine.filter((p) => p.status === "verified");
  const paidPaise = verified.reduce((s, p) => s + p.amountPaise, 0);
  const pendingPaise = mine.filter((p) => p.status === "pending").reduce((s, p) => s + p.amountPaise, 0);
  const periods = duePeriods(c, today);
  const duePaise = c.amountPaise != null ? c.amountPaise * periods.length : null;
  const perPeriod = perPersonPeriod(verified).get(personId) ?? new Map<string, number>();
  const unpaidPeriods = c.amountPaise != null ? periods.filter((k) => (perPeriod.get(k) ?? 0) < c.amountPaise!) : [];
  return {
    collectionId: c.id,
    name: c.name,
    kind,
    amountPaise: c.amountPaise,
    duePaise,
    paidPaise,
    pendingPaise,
    outstandingPaise: duePaise != null ? Math.max(0, duePaise - paidPaise) : 0,
    unpaidPeriods,
  };
}

function toPaymentView(p: PaymentRow, names: Map<string, PersonName>, collections: Map<number, string>, viewer: Viewer): PaymentView {
  const manager = canManageFund(viewer.role);
  return {
    id: p.id,
    collectionId: p.collectionId,
    collectionName: collections.get(p.collectionId) ?? "—",
    personId: p.personId,
    personName: names.get(p.personId)?.name ?? "Unknown",
    amountPaise: p.amountPaise,
    period: p.period,
    paidOn: p.paidOn,
    method: p.method,
    reference: manager || p.personId === viewer.personId ? p.reference : null,
    note: p.note,
    status: asStatus(p.status),
    recordedBy: manager ? p.recordedBy : null,
  };
}

function toExpenseView(e: typeof expense.$inferSelect, names: Map<string, PersonName>, collections: Map<number, string>, viewer: Viewer): ExpenseView {
  const manager = canManageFund(viewer.role);
  const hidden = e.private && !manager;
  const beneficiary = e.beneficiaryPersonId ? (names.get(e.beneficiaryPersonId)?.name ?? e.payeeName) : e.payeeName;
  return {
    id: e.id,
    collectionId: e.collectionId,
    collectionName: e.collectionId ? (collections.get(e.collectionId) ?? null) : null,
    amountPaise: e.amountPaise,
    spentOn: e.spentOn,
    category: e.category,
    purpose: e.purpose,
    beneficiary: hidden ? null : (beneficiary ?? null),
    beneficiaryPersonId: hidden ? null : e.beneficiaryPersonId,
    method: e.method,
    reference: manager ? e.reference : null,
    private: e.private,
  };
}

async function baseData() {
  const [cols, members, pays, spentRows, names] = await Promise.all([
    db.select().from(collection).orderBy(desc(collection.status), desc(collection.createdAt)),
    db.select().from(collectionMember),
    db.select().from(payment),
    db
      .select({ collectionId: expense.collectionId, total: sql<number>`coalesce(sum(${expense.amountPaise}),0)::int` })
      .from(expense)
      .groupBy(expense.collectionId),
    loadNames(),
  ]);
  const membersOf = new Map<number, string[]>();
  for (const m of members) membersOf.set(m.collectionId, [...(membersOf.get(m.collectionId) ?? []), m.personId]);
  const paysOf = new Map<number, PaymentRow[]>();
  for (const p of pays) paysOf.set(p.collectionId, [...(paysOf.get(p.collectionId) ?? []), p]);
  const spentOf = new Map(spentRows.map((r) => [r.collectionId, Number(r.total)]));
  return { cols, membersOf, paysOf, spentOf, pays, names, colNames: new Map(cols.map((c) => [c.id, c.name])) };
}

export interface FundOverview {
  collectedPaise: number;
  spentPaise: number;
  balancePaise: number;
  /** Spending not tied to a collection (from the general pool). */
  generalSpentPaise: number;
  pendingCount: number;
  collections: CollectionSummary[];
  byCategory: { category: string; amountPaise: number }[];
  recentExpenses: ExpenseView[];
  myDues: MyDue[];
  myRecent: PaymentView[];
  myPerson: PersonName | null;
}

export async function getFundOverview(viewer: Viewer): Promise<FundOverview> {
  const today = todayIST();
  const { cols, membersOf, paysOf, spentOf, pays, names, colNames } = await baseData();
  const [recent, cats] = await Promise.all([
    db.select().from(expense).orderBy(desc(expense.spentOn), desc(expense.id)).limit(8),
    db
      .select({ category: expense.category, total: sql<number>`coalesce(sum(${expense.amountPaise}),0)::int` })
      .from(expense)
      .groupBy(expense.category),
  ]);
  const collections = cols.map((c) => summarise(c, membersOf.get(c.id) ?? [], paysOf.get(c.id) ?? [], spentOf.get(c.id) ?? 0, today, names));
  const collectedPaise = pays.filter((p) => p.status === "verified").reduce((s, p) => s + p.amountPaise, 0);
  const spentPaise = [...spentOf.values()].reduce((s, v) => s + v, 0);
  const pid = viewer.personId;
  const myDues = pid
    ? cols
        .filter((c) => (membersOf.get(c.id) ?? []).includes(pid) || (paysOf.get(c.id) ?? []).some((p) => p.personId === pid))
        .map((c) => dueFor(c, pid, paysOf.get(c.id) ?? [], today))
    : [];
  const myRecent = pid
    ? pays
        .filter((p) => p.personId === pid)
        .sort((a, b) => b.paidOn.localeCompare(a.paidOn) || b.id - a.id)
        .slice(0, 6)
        .map((p) => toPaymentView(p, names, colNames, viewer))
    : [];
  return {
    collectedPaise,
    spentPaise,
    balancePaise: collectedPaise - spentPaise,
    generalSpentPaise: spentOf.get(null) ?? 0,
    pendingCount: canManageFund(viewer.role) ? pays.filter((p) => p.status === "pending").length : 0,
    collections,
    byCategory: cats.map((c) => ({ category: c.category, amountPaise: Number(c.total) })).sort((a, b) => b.amountPaise - a.amountPaise),
    recentExpenses: recent.map((e) => toExpenseView(e, names, colNames, viewer)),
    myDues,
    myRecent,
    myPerson: pid ? (names.get(pid) ?? null) : null,
  };
}

export interface GridRow {
  personId: string;
  name: string;
  gender: "male" | "female";
  house: string | null;
  guest: boolean;
  cells: { period: string; paidPaise: number; pending: boolean }[];
  paidPaise: number;
  outstandingPaise: number;
}

export interface CollectionDetail {
  summary: CollectionSummary;
  memberIds: string[];
  /** Newest last; at most 12 for the grid. */
  gridPeriods: string[];
  allPeriods: string[];
  grid: GridRow[] | null;
  payments: PaymentView[];
  expenses: ExpenseView[];
  myDue: MyDue | null;
}

export async function getCollectionDetail(id: number, viewer: Viewer): Promise<CollectionDetail | null> {
  const today = todayIST();
  const [c] = await db.select().from(collection).where(eq(collection.id, id));
  if (!c) return null;
  const manager = canManageFund(viewer.role);
  const [members, pays, exps, names] = await Promise.all([
    db.select().from(collectionMember).where(eq(collectionMember.collectionId, id)),
    db.select().from(payment).where(eq(payment.collectionId, id)).orderBy(desc(payment.paidOn), desc(payment.id)),
    db.select().from(expense).where(eq(expense.collectionId, id)).orderBy(desc(expense.spentOn), desc(expense.id)),
    loadNames(),
  ]);
  const memberIds = members.map((m) => m.personId);
  const colNames = new Map([[c.id, c.name]]);
  const spent = exps.reduce((s, e) => s + e.amountPaise, 0);
  const summary = summarise(c, memberIds, pays, spent, today, names);
  const allPeriods = duePeriods(c, today);
  const gridPeriods = allPeriods.slice(-12);
  let grid: GridRow[] | null = null;
  if (manager) {
    const byPerson = perPersonPeriod(pays);
    const pendingKeys = new Set(pays.filter((p) => p.status === "pending").map((p) => `${p.personId}|${p.period}`));
    const ids = [...new Set([...memberIds, ...pays.map((p) => p.personId)])];
    grid = ids
      .map((pid) => {
        const n = names.get(pid);
        const due = dueFor(c, pid, pays, today);
        return {
          personId: pid,
          name: n?.name ?? "Unknown",
          gender: n?.gender ?? "male",
          house: n?.house ?? null,
          guest: n?.guest ?? false,
          cells: gridPeriods.map((k) => ({ period: k, paidPaise: byPerson.get(pid)?.get(k) ?? 0, pending: pendingKeys.has(`${pid}|${k}`) })),
          paidPaise: due.paidPaise,
          outstandingPaise: memberIds.includes(pid) ? due.outstandingPaise : 0,
        } satisfies GridRow;
      })
      .sort((a, b) => b.outstandingPaise - a.outstandingPaise || a.name.localeCompare(b.name));
  }
  const visiblePays = manager ? pays : pays.filter((p) => p.personId === viewer.personId);
  return {
    summary,
    memberIds,
    gridPeriods,
    allPeriods,
    grid,
    payments: visiblePays.map((p) => toPaymentView(p, names, colNames, viewer)),
    expenses: exps.map((e) => toExpenseView(e, names, colNames, viewer)),
    myDue: viewer.personId && (memberIds.includes(viewer.personId) || pays.some((p) => p.personId === viewer.personId)) ? dueFor(c, viewer.personId, pays, today) : null,
  };
}

export type LedgerEntry =
  | ({ type: "in" } & PaymentView)
  | ({ type: "out" } & ExpenseView);

/** Every payment and expense, newest first. Managers see all payments; members only their own. */
export async function getLedger(viewer: Viewer): Promise<{ entries: LedgerEntry[]; collections: { id: number; name: string }[] }> {
  const manager = canManageFund(viewer.role);
  const [cols, pays, exps, names] = await Promise.all([
    db.select({ id: collection.id, name: collection.name }).from(collection),
    manager
      ? db.select().from(payment)
      : viewer.personId
        ? db.select().from(payment).where(eq(payment.personId, viewer.personId))
        : Promise.resolve([] as PaymentRow[]),
    db.select().from(expense),
    loadNames(),
  ]);
  const colNames = new Map(cols.map((c) => [c.id, c.name]));
  const entries: LedgerEntry[] = [
    ...pays.map((p) => ({ type: "in" as const, ...toPaymentView(p, names, colNames, viewer) })),
    ...exps.map((e) => ({ type: "out" as const, ...toExpenseView(e, names, colNames, viewer) })),
  ].sort((a, b) => {
    const da = a.type === "in" ? a.paidOn : a.spentOn;
    const dbb = b.type === "in" ? b.paidOn : b.spentOn;
    return dbb.localeCompare(da) || b.id - a.id;
  });
  return { entries, collections: cols };
}

export async function getPendingPayments(viewer: Viewer): Promise<PaymentView[]> {
  if (!canManageFund(viewer.role)) return [];
  const [rows, names, cols] = await Promise.all([
    db.select().from(payment).where(eq(payment.status, "pending")).orderBy(desc(payment.createdAt)),
    loadNames(),
    db.select({ id: collection.id, name: collection.name }).from(collection),
  ]);
  const colNames = new Map(cols.map((c) => [c.id, c.name]));
  return rows.map((p) => toPaymentView(p, names, colNames, viewer));
}

/** Collections a person can pay into, with the periods they still owe. */
export async function getPayableCollections(personId: string | null) {
  const today = todayIST();
  const cols = await db.select().from(collection).where(eq(collection.status, "active"));
  if (!cols.length) return [];
  const pays = personId
    ? await db.select().from(payment).where(and(eq(payment.personId, personId), inArray(payment.collectionId, cols.map((c) => c.id))))
    : [];
  return cols.map((c) => {
    const due = personId ? dueFor(c, personId, pays.filter((p) => p.collectionId === c.id), today) : null;
    return {
      id: c.id,
      name: c.name,
      kind: asKind(c.kind),
      amountPaise: c.amountPaise,
      periods: duePeriods(c, today),
      unpaid: due?.unpaidPeriods ?? [],
    };
  });
}

export async function userNames(): Promise<Map<string, string>> {
  const rows = await db.select({ id: user.id, name: user.name }).from(user);
  return new Map(rows.map((r) => [r.id, r.name]));
}
