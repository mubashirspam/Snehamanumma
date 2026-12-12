"use server";

import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { db, schema } from "@/db";
import { getViewer, requireRole } from "@/lib/dal";
import { parseRupees } from "@/lib/fund/money";
import { asKind, CATEGORIES, duePeriods, METHODS, periodsBetween, todayIST } from "@/lib/fund/periods";
import { canManageFund, canManageUsers } from "@/lib/roles";
import { audit } from "@/lib/server/audit";
import { formatINR } from "@/lib/fund/money";

export type ActionState = { ok?: boolean; error?: string; message?: string } | null;

const { collection, collectionMember, payment, expense } = schema;

const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);
const opt = (f: FormData, k: string, max = 500) => str(f, k, max) || null;
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
const method = (v: string) => (METHODS.some((m) => m.value === v) ? v : "other");

function fail(e: unknown): ActionState {
  return { error: e instanceof Error ? e.message : "Something went wrong." };
}

/* ───────────── Collections ───────────── */

export async function saveCollection(_: ActionState, f: FormData): Promise<ActionState> {
  try {
    const viewer = await requireRole(canManageFund);
    const id = Number(f.get("id") || 0);
    const name = str(f, "name", 80);
    const kind = asKind(f.get("kind"));
    const voluntary = f.get("voluntary") === "on";
    const amountPaise = voluntary ? null : parseRupees(f.get("amount"));
    const startDate = str(f, "startDate");
    const endDate = opt(f, "endDate");
    const members = f.getAll("members").map(String).filter(Boolean);
    if (!name) return { error: "Give the collection a name." };
    if (!voluntary && amountPaise == null) return { error: "Enter the amount, or tick “any amount”." };
    if (!isDate(startDate)) return { error: "Pick a start date." };
    if (endDate && (!isDate(endDate) || endDate < startDate)) return { error: "The end date must be after the start date." };
    const values = { name, kind, amountPaise, startDate, endDate: kind === "one_time" ? null : endDate, description: opt(f, "description", 1000) };
    const saved = await db.transaction(async (tx) => {
      let cid = id;
      if (id) await tx.update(collection).set(values).where(eq(collection.id, id));
      else [{ id: cid }] = await tx.insert(collection).values({ ...values, createdBy: viewer.id }).returning({ id: collection.id });
      await tx.delete(collectionMember).where(eq(collectionMember.collectionId, cid));
      if (members.length) await tx.insert(collectionMember).values([...new Set(members)].map((personId) => ({ collectionId: cid, personId })));
      return cid;
    });
    await audit(viewer.id, id ? "collection.update" : "collection.create", `${name} (#${saved})`);
    refresh();
    return { ok: true, message: id ? "Collection updated." : "Collection created." };
  } catch (e) {
    return fail(e);
  }
}

export async function setCollectionStatus(id: number, status: "active" | "closed") {
  const viewer = await requireRole(canManageFund);
  await db.update(collection).set({ status }).where(eq(collection.id, id));
  await audit(viewer.id, `collection.${status === "closed" ? "close" : "reopen"}`, `#${id}`);
  refresh();
}

export async function deleteCollection(id: number) {
  const viewer = await requireRole(canManageFund);
  const pays = await db.select({ id: payment.id }).from(payment).where(eq(payment.collectionId, id)).limit(1);
  if (pays.length) throw new Error("This collection has payments. Close it instead of deleting it.");
  await db.delete(collection).where(eq(collection.id, id));
  await audit(viewer.id, "collection.delete", `#${id}`);
  refresh();
}

/* ───────────── Payments ───────────── */

/**
 * Record money received. Managers record verified payments for anyone; members can
 * only send an "I paid" claim for themselves, which waits for the treasurer.
 * One payment can cover several periods: the amount is split across them.
 */
export async function savePayment(_: ActionState, f: FormData): Promise<ActionState> {
  try {
    const viewer = await getViewer();
    if (!viewer) return { error: "Please sign in again." };
    const manager = canManageFund(viewer.role);
    const collectionId = Number(f.get("collectionId"));
    const personId = manager ? str(f, "personId") : viewer.personId;
    if (!personId) return { error: manager ? "Choose who paid." : "Your login isn't linked to your name in the tree yet. Ask the admin." };
    const total = parseRupees(f.get("amount"));
    if (total == null) return { error: "Enter the amount paid." };
    const paidOn = str(f, "paidOn") || todayIST();
    if (!isDate(paidOn) || paidOn > todayIST()) return { error: "The payment date can't be in the future." };
    const [c] = await db.select().from(collection).where(eq(collection.id, collectionId));
    if (!c) return { error: "Choose a collection." };
    if (c.status !== "active" && !manager) return { error: "This collection is closed." };
    const kind = asKind(c.kind);
    const count = kind === "one_time" ? 1 : Math.min(24, Math.max(1, Number(f.get("count") || 1)));
    const first = kind === "one_time" ? "once" : str(f, "period");
    // Allow paying up to a year ahead.
    const ahead = new Date();
    ahead.setUTCFullYear(ahead.getUTCFullYear() + 1);
    const horizon = periodsBetween(kind, c.startDate, (c.endDate && c.endDate < ahead.toISOString().slice(0, 10) ? c.endDate : ahead.toISOString().slice(0, 10)));
    const start = horizon.indexOf(first);
    if (start < 0) return { error: "Choose the week or month this payment is for." };
    const periods = horizon.slice(start, start + count);
    if (periods.length < count) return { error: "That runs past the end of the collection." };
    const base = Math.floor(total / periods.length);
    const rest = total - base * periods.length;
    const status = manager ? "verified" : "pending";
    const common = {
      collectionId,
      personId,
      paidOn,
      method: method(str(f, "method")),
      reference: opt(f, "reference", 80),
      note: opt(f, "note", 300),
      status,
      recordedBy: viewer.id,
      verifiedBy: manager ? viewer.id : null,
    };
    await db.insert(payment).values(periods.map((period, i) => ({ ...common, period, amountPaise: base + (i === 0 ? rest : 0) })));
    await audit(viewer.id, manager ? "payment.record" : "payment.claim", `${formatINR(total)} → ${c.name} (${periods.join(", ")}) for ${personId}`);
    refresh();
    return { ok: true, message: manager ? "Payment recorded." : "Sent. The treasurer will confirm it." };
  } catch (e) {
    return fail(e);
  }
}

export async function reviewPayment(id: number, decision: "verified" | "rejected") {
  const viewer = await requireRole(canManageFund);
  await db.update(payment).set({ status: decision, verifiedBy: viewer.id }).where(eq(payment.id, id));
  await audit(viewer.id, `payment.${decision === "verified" ? "verify" : "reject"}`, `#${id}`);
  refresh();
}

export async function deletePayment(id: number) {
  const viewer = await getViewer();
  if (!viewer) throw new Error("Please sign in again.");
  const [p] = await db.select().from(payment).where(eq(payment.id, id));
  if (!p) return;
  // Members may withdraw their own claim while it's still pending.
  const own = p.personId === viewer.personId && p.status === "pending";
  if (!canManageFund(viewer.role) && !own) throw new Error("You don't have permission to do that.");
  await db.delete(payment).where(eq(payment.id, id));
  await audit(viewer.id, "payment.delete", `#${id} ${formatINR(p.amountPaise)}`);
  refresh();
}

/* ───────────── Expenses ───────────── */

export async function saveExpense(_: ActionState, f: FormData): Promise<ActionState> {
  try {
    const viewer = await requireRole(canManageFund);
    const id = Number(f.get("id") || 0);
    const amountPaise = parseRupees(f.get("amount"));
    const spentOn = str(f, "spentOn");
    const purpose = str(f, "purpose", 300);
    const category = CATEGORIES.some((c) => c.value === str(f, "category")) ? str(f, "category") : "other";
    const collectionId = Number(f.get("collectionId") || 0) || null;
    const beneficiaryPersonId = opt(f, "beneficiaryPersonId", 80);
    const payeeName = opt(f, "payeeName", 120);
    if (amountPaise == null) return { error: "Enter the amount spent." };
    if (!isDate(spentOn) || spentOn > todayIST()) return { error: "Pick the date (not in the future)." };
    if (!purpose) return { error: "Say what the money was for." };
    if (!beneficiaryPersonId && !payeeName) return { error: "Say who received the money." };
    const values = {
      amountPaise,
      spentOn,
      purpose,
      category,
      collectionId,
      beneficiaryPersonId,
      payeeName: beneficiaryPersonId ? null : payeeName,
      method: method(str(f, "method")),
      reference: opt(f, "reference", 80),
      private: f.get("private") === "on",
    };
    if (id) await db.update(expense).set(values).where(eq(expense.id, id));
    else await db.insert(expense).values({ ...values, recordedBy: viewer.id });
    await audit(viewer.id, id ? "expense.update" : "expense.record", `${formatINR(amountPaise)} — ${purpose}`);
    refresh();
    return { ok: true, message: id ? "Expense updated." : "Expense recorded." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteExpense(id: number) {
  const viewer = await requireRole(canManageFund);
  await db.delete(expense).where(eq(expense.id, id));
  await audit(viewer.id, "expense.delete", `#${id}`);
  refresh();
}

/** Mark several members as paid for one period (quick entry from the grid). */
export async function markPaid(collectionId: number, period: string, personIds: string[], methodValue: string) {
  const viewer = await requireRole(canManageFund);
  const [c] = await db.select().from(collection).where(eq(collection.id, collectionId));
  if (!c || c.amountPaise == null) throw new Error("Quick entry needs a fixed amount.");
  if (!duePeriods(c, todayIST()).includes(period)) throw new Error("That period hasn't started.");
  const already = await db
    .select({ personId: payment.personId })
    .from(payment)
    .where(and(eq(payment.collectionId, collectionId), eq(payment.period, period), inArray(payment.personId, personIds.length ? personIds : ["-"])));
  const skip = new Set(already.map((a) => a.personId));
  const rows = personIds
    .filter((p) => !skip.has(p))
    .map((personId) => ({
      collectionId,
      personId,
      period,
      amountPaise: c.amountPaise!,
      paidOn: todayIST(),
      method: method(methodValue),
      status: "verified",
      recordedBy: viewer.id,
      verifiedBy: viewer.id,
    }));
  if (rows.length) await db.insert(payment).values(rows);
  await audit(viewer.id, "payment.quick", `${c.name} ${period}: ${rows.length} marked paid`);
  refresh();
  return rows.length;
}

/* ───────────── People not in the tree yet ───────────── */

export async function addGuest(name: string): Promise<{ id: string; name: string }> {
  const viewer = await requireRole(canManageFund);
  const clean = name.trim().replace(/\s+/g, " ").slice(0, 80);
  if (!clean) throw new Error("Enter a name.");
  const id = `g-${crypto.randomUUID().slice(0, 8)}`;
  await db.insert(schema.guest).values({ id, name: clean });
  await audit(viewer.id, "guest.add", clean);
  return { id, name: clean };
}

export async function renameGuest(id: string, name: string) {
  const viewer = await requireRole(canManageFund);
  const clean = name.trim().replace(/\s+/g, " ").slice(0, 80);
  if (!clean) throw new Error("Enter a name.");
  await db.update(schema.guest).set({ name: clean }).where(eq(schema.guest.id, id));
  await audit(viewer.id, "guest.rename", `${id} → ${clean}`);
  refresh();
}

/**
 * Once someone is added to the family tree, move everything recorded under their
 * fund-only name (payments, memberships, help received, their login) to the tree person.
 */
export async function linkGuest(guestId: string, personId: string) {
  const viewer = await requireRole(canManageUsers);
  const [g] = await db.select().from(schema.guest).where(eq(schema.guest.id, guestId));
  const [p] = await db.select({ id: schema.person.id, name: schema.person.name }).from(schema.person).where(eq(schema.person.id, personId));
  if (!g || !p) throw new Error("Choose a person from the tree.");
  await db.transaction(async (tx) => {
    await tx.update(payment).set({ personId }).where(eq(payment.personId, guestId));
    const already = await tx.select({ c: collectionMember.collectionId }).from(collectionMember).where(eq(collectionMember.personId, personId));
    const skip = already.map((a) => a.c);
    if (skip.length) await tx.delete(collectionMember).where(and(eq(collectionMember.personId, guestId), inArray(collectionMember.collectionId, skip)));
    await tx.update(collectionMember).set({ personId }).where(eq(collectionMember.personId, guestId));
    await tx.update(expense).set({ beneficiaryPersonId: personId }).where(eq(expense.beneficiaryPersonId, guestId));
    await tx.update(schema.user).set({ personId }).where(eq(schema.user.personId, guestId));
    await tx.delete(schema.guest).where(eq(schema.guest.id, guestId));
  });
  await audit(viewer.id, "guest.link", `${g.name} → ${p.name}`);
  refresh();
}

export async function deleteGuest(id: string) {
  const viewer = await requireRole(canManageFund);
  const pays = await db.select({ id: payment.id }).from(payment).where(eq(payment.personId, id)).limit(1);
  if (pays.length) throw new Error("This person has payments. Link them to the tree instead of deleting.");
  await db.transaction(async (tx) => {
    await tx.delete(collectionMember).where(eq(collectionMember.personId, id));
    await tx.delete(schema.guest).where(eq(schema.guest.id, id));
  });
  await audit(viewer.id, "guest.delete", id);
  refresh();
}
