/**
 * Snehamanumma – Sahara Bharat weekly fund: ₹10 a week, 25 people (list shared on WhatsApp).
 *   npm run fund:sahara                      — starts this week (Monday)
 *   npm run fund:sahara -- --start 2026-12-07
 * Safe to run twice: it stops if the collection already exists.
 * People already in the family tree are linked to their tree entry; the rest are added as
 * "not in the tree yet" and can be linked later from the Logins page.
 */
import { eq } from "drizzle-orm";
import { db, schema } from "../src/db";
import { isoWeek, periodsBetween, todayIST, weekStart } from "../src/lib/fund/periods";

const NAME = "Sahara Bharat Weekly Fund";

// [name as shown in the app, tree person id if already in the tree]
const MEMBERS: [string, string | null][] = [
  ["Ammalumma", null],
  ["Ali ikka", "c12-ali"],
  ["Basim Ghazzali", null],
  ["Mammutty", "c02-mammutty"],
  ["Darimi", null],
  ["Bishar", null],
  ["Ichaya", null],
  ["Naseema", "c06-naseema"],
  ["Farhana", null],
  ["Cheri ikka", null],
  ["Nachikka", null],
  ["Sinan P Thara", null],
  ["Jessy", null],
  ["Mubeena", null],
  ["Pennu", null],
  ["Nafiya", null],
  ["Asna", null],
  ["Icha", null],
  ["Nachikka Icha", null],
  ["Saina", "c09-saina"],
  ["Husna", null],
  ["Rafna", "c10s-rafna"],
  ["Pathootti Mammutty", "c02s-pathootti"],
  ["Fathima Mubashir", null],
  ["Mubashir", null],
];

/** Already paid when the list was shared (marked ✔️). */
const PAID: [name: string, rupees: number][] = [["Ammalumma", 50]];

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const start = arg("start") ?? weekStart(isoWeek(todayIST())).toISOString().slice(0, 10);
  const [existing] = await db.select().from(schema.collection).where(eq(schema.collection.name, NAME));
  if (existing) {
    console.log(`“${NAME}” already exists (#${existing.id}). Nothing changed.`);
    return db.$client.end();
  }
  const treeIds = new Set((await db.select({ id: schema.person.id }).from(schema.person)).map((p) => p.id));
  const guests = await db.select().from(schema.guest);

  await db.transaction(async (tx) => {
    const ids = new Map<string, string>();
    for (const [name, personId] of MEMBERS) {
      if (personId && treeIds.has(personId)) {
        ids.set(name, personId);
        continue;
      }
      const found = guests.find((g) => g.name.toLowerCase() === name.toLowerCase());
      if (found) {
        ids.set(name, found.id);
        continue;
      }
      const id = `g-${crypto.randomUUID().slice(0, 8)}`;
      await tx.insert(schema.guest).values({ id, name });
      ids.set(name, id);
    }
    const [c] = await tx
      .insert(schema.collection)
      .values({
        name: NAME,
        kind: "weekly",
        amountPaise: 1000,
        startDate: start,
        description: "സ്നേഹമാണുമ്മ – സഹാറ ഭാരത് വീക്കിലി ഫണ്ട് കളക്ഷൻ: ആഴ്ചയിൽ ₹10.",
      })
      .returning();
    await tx.insert(schema.collectionMember).values([...new Set(ids.values())].map((personId) => ({ collectionId: c.id, personId })));

    const weeks = periodsBetween("weekly", start, `${Number(start.slice(0, 4)) + 2}-12-31`);
    for (const [name, rupees] of PAID) {
      const n = Math.max(1, Math.floor(rupees / 10));
      await tx.insert(schema.payment).values(
        weeks.slice(0, n).map((period) => ({
          collectionId: c.id,
          personId: ids.get(name)!,
          amountPaise: 1000,
          period,
          paidOn: todayIST(),
          method: "cash",
          note: `₹${rupees} paid in advance (marked ✔️ on the WhatsApp list)`,
          status: "verified",
        })),
      );
    }
    const linked = MEMBERS.filter(([, id]) => id && treeIds.has(id)).length;
    console.log(`Created “${NAME}” (#${c.id}), ₹10/week from ${start}: ${MEMBERS.length} people (${linked} from the tree, ${MEMBERS.length - linked} not in the tree yet).`);
  });
  await db.$client.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
