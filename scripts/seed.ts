/**
 * Load the family from src/lib/family-data.ts into the database.
 *   npm run db:seed            — people + family name (skips if people already exist)
 *   npm run db:seed -- --force — replace everyone in the person table
 *   npm run db:seed -- --demo  — also add sample collections, payments and expenses
 */
import { sql } from "drizzle-orm";
import { db, schema } from "../src/db";
import { createFamily, FAMILY_NAME } from "../src/lib/family-data";
import { personToRow } from "../src/lib/server/family-rows";

const args = new Set(process.argv.slice(2));

async function main() {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.person);
  if (count > 0 && !args.has("--force")) {
    console.log(`The person table already has ${count} people. Use --force to replace them.`);
  } else {
    const people = createFamily();
    await db.transaction(async (tx) => {
      await tx.delete(schema.person);
      await tx.insert(schema.person).values(people.map(personToRow));
      await tx
        .insert(schema.familySetting)
        .values({ key: "familyName", value: FAMILY_NAME })
        .onConflictDoUpdate({ target: schema.familySetting.key, set: { value: FAMILY_NAME } });
    });
    console.log(`Loaded ${people.length} people.`);
  }
  if (args.has("--demo")) await demo();
  await db.$client.end();
}

/** Sample fund data so every screen has something to show. */
async function demo() {
  const people = await db.select().from(schema.person);
  const root = people.find((p) => !p.fatherId && !p.motherId && p.gender === "male");
  const children = people.filter((p) => root && p.fatherId === root.id);
  const payers = children.map((c) => c.id);
  if (!payers.length) return console.log("No children found for demo data.");
  const today = new Date().toISOString().slice(0, 10);
  const monthsAgo = (n: number) => {
    const d = new Date();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - n);
    return d.toISOString().slice(0, 10);
  };
  const [monthly] = await db
    .insert(schema.collection)
    .values({ name: "Monthly family fund", kind: "monthly", amountPaise: 50000, startDate: monthsAgo(5), description: "₹500 a month from each house, for scholarships and help in hard times." })
    .returning();
  const [weekly] = await db
    .insert(schema.collection)
    .values({ name: "Weekly sadaqa box", kind: "weekly", amountPaise: 10000, startDate: monthsAgo(1), description: "₹100 a week for charity." })
    .returning();
  const [once] = await db
    .insert(schema.collection)
    .values({ name: "Family get-together 2026", kind: "one_time", amountPaise: 200000, startDate: monthsAgo(2), description: "Hall, food and gifts for the children." })
    .returning();
  await db.insert(schema.collectionMember).values([monthly, weekly, once].flatMap((c) => payers.map((personId) => ({ collectionId: c.id, personId }))));

  const { periodsBetween } = await import("../src/lib/fund/periods");
  const rows: (typeof schema.payment.$inferInsert)[] = [];
  payers.forEach((pid, i) => {
    const months = periodsBetween("monthly", monthly.startDate, today);
    months.forEach((m, j) => {
      if ((i + j) % 5 === 4 && j >= months.length - 2) return; // a few unpaid recent months
      rows.push({ collectionId: monthly.id, personId: pid, amountPaise: 50000, period: m, paidOn: `${m}-0${1 + (i % 8)}`, method: i % 3 ? "upi" : "cash", reference: i % 3 ? `UTR${400000 + i * 31 + j}` : null, status: "verified" });
    });
    periodsBetween("weekly", weekly.startDate, today).forEach((w, j) => {
      if ((i + j) % 4 === 3) return;
      rows.push({ collectionId: weekly.id, personId: pid, amountPaise: 10000, period: w, paidOn: today, method: "upi", status: "verified" });
    });
    if (i % 3 !== 2) rows.push({ collectionId: once.id, personId: pid, amountPaise: 200000, period: "once", paidOn: monthsAgo(1), method: "bank", status: "verified" });
  });
  rows.push({ collectionId: monthly.id, personId: payers[1], amountPaise: 50000, period: periodsBetween("monthly", monthly.startDate, today).at(-1)!, paidOn: today, method: "upi", reference: "UTR998877", status: "pending", note: "Paid on GPay" });
  await db.insert(schema.payment).values(rows);

  const grandkid = people.find((p) => children.some((c) => p.fatherId === c.id || p.motherId === c.id));
  await db.insert(schema.expense).values([
    { collectionId: monthly.id, amountPaise: 1500000, spentOn: monthsAgo(1), category: "scholarship", beneficiaryPersonId: grandkid?.id ?? null, payeeName: grandkid ? null : "Student", purpose: "First-year college fees", method: "bank", reference: "NEFT-22841" },
    { collectionId: monthly.id, amountPaise: 800000, spentOn: monthsAgo(0), category: "medical", beneficiaryPersonId: children[2]?.id ?? null, purpose: "Hospital bill", method: "upi", private: true },
    { collectionId: once.id, amountPaise: 900000, spentOn: monthsAgo(0), category: "event", payeeName: "Green Palace Auditorium", purpose: "Hall booking advance", method: "bank" },
    { collectionId: weekly.id, amountPaise: 300000, spentOn: today, category: "charity", payeeName: "Local orphanage", purpose: "Rice and groceries", method: "cash" },
  ]);
  console.log(`Demo: 3 collections, ${rows.length} payments, 4 expenses.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
