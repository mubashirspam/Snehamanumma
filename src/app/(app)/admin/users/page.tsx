import { desc, gt } from "drizzle-orm";
import type { Metadata } from "next";
import { Suspense } from "react";
import { db, schema } from "@/db";
import { FundSkeleton } from "@/components/fund/bits";
import { BrowserOnly } from "@/components/shell/browser-only";
import { PageHeader } from "@/components/ui/primitives";
import { requireViewer } from "@/lib/dal";
import { asRole, canManageUsers } from "@/lib/roles";
import { listGuests } from "@/lib/server/fund";
import { UsersManager, type UserRow } from "./users-manager";

export const metadata: Metadata = { title: "Logins" };

export default function UsersPage() {
  return (
    <div>
      <PageHeader eyebrow="Admin" title="Logins" subtitle="Only people with a login can open this site. Make one for each family member and link it to their name in the tree." />
      <Suspense fallback={<FundSkeleton />}>
        <Users />
      </Suspense>
    </div>
  );
}

async function Users() {
  const viewer = await requireViewer();
  if (!canManageUsers(viewer.role)) {
    return <p className="card p-5 text-muted">Only the admin can manage logins.</p>;
  }
  const [users, sessions, log, guests] = await Promise.all([
    db.select().from(schema.user).orderBy(schema.user.name),
    db.select({ userId: schema.session.userId, updatedAt: schema.session.updatedAt }).from(schema.session).where(gt(schema.session.expiresAt, new Date())),
    db.select().from(schema.auditLog).orderBy(desc(schema.auditLog.createdAt)).limit(40),
    listGuests(),
  ]);
  const lastSeen = new Map<string, string>();
  for (const s of sessions) {
    const t = s.updatedAt.toISOString();
    if (!lastSeen.has(s.userId) || lastSeen.get(s.userId)! < t) lastSeen.set(s.userId, t);
  }
  const names = new Map(users.map((u) => [u.id, u.name]));
  const rows: UserRow[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    username: u.username ?? "",
    role: asRole(u.role),
    personId: u.personId,
    banned: u.banned,
    lastSeen: lastSeen.get(u.id) ?? null,
    me: u.id === viewer.id,
  }));
  return (
    <>
      <BrowserOnly>
        <UsersManager users={rows} guests={guests} />
      </BrowserOnly>
      <h2 className="mb-3 mt-10 font-display text-xl font-semibold">Recent activity</h2>
      <div className="card divide-y divide-line text-sm">
        {log.length === 0 && <p className="p-4 text-muted">Nothing yet.</p>}
        {log.map((l) => (
          <div key={l.id} className="flex flex-wrap gap-x-3 px-4 py-2.5">
            <span className="w-36 shrink-0 text-xs text-muted tabular-nums">{l.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC</span>
            <span className="font-medium">{(l.userId && names.get(l.userId)) ?? "—"}</span>
            <span className="text-muted">{l.action}</span>
            <span className="min-w-0 flex-1 truncate">{l.detail}</span>
          </div>
        ))}
      </div>
    </>
  );
}
