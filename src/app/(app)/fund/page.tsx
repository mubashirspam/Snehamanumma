import { ArrowDownLeft, ArrowUpRight, ChevronRight, Clock3, Landmark, ListOrdered, Users, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FundSkeleton, KindBadge, PrivateBadge, Progress, SectionTitle, StatTile, StatusBadge } from "@/components/fund/bits";
import { toLite } from "@/components/fund/lite";
import { CollectionFormButton, ExpenseFormButton, PaymentFormButton } from "@/components/fund/forms";
import { BrowserOnly } from "@/components/shell/browser-only";
import { Empty, PageHeader } from "@/components/ui/primitives";
import { requireViewer } from "@/lib/dal";
import { formatDate } from "@/lib/dates";
import { formatINR } from "@/lib/fund/money";
import { categoryLabel, KIND_LABEL, periodLabel } from "@/lib/fund/periods";
import { canManageFund } from "@/lib/roles";
import { getFundOverview, listGuests } from "@/lib/server/fund";

export const metadata: Metadata = { title: "Family fund" };

export default function FundPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Together"
        title="Family fund"
        subtitle="Weekly, monthly and one-time collections — what came in, what went out, and to whom."
        actions={
          <Link href="/fund/transactions" className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-medium hover:bg-surface-2">
            <ListOrdered size={18} /> All transactions
          </Link>
        }
      />
      <Suspense fallback={<FundSkeleton />}>
        <Overview />
      </Suspense>
    </div>
  );
}

async function Overview() {
  const viewer = await requireViewer();
  const manager = canManageFund(viewer.role);
  const [data, guests] = await Promise.all([getFundOverview(viewer), manager ? listGuests() : Promise.resolve([])]);
  const lites = data.collections.map((c) => toLite(c));
  const unpaid = Object.fromEntries(data.myDues.map((d) => [d.collectionId, d.unpaidPeriods]));
  const owed = data.myDues.reduce((s, d) => s + d.outstandingPaise, 0);
  const maxCat = Math.max(1, ...data.byCategory.map((c) => c.amountPaise));

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        <BrowserOnly>
          {manager ? (
            <>
              <PaymentFormButton collections={lites} manager />
              <ExpenseFormButton collections={lites} />
              <CollectionFormButton variant="outline" guests={guests.map((g) => ({ id: g.id, name: g.name }))} />
            </>
          ) : (
            <PaymentFormButton collections={lites} manager={false} unpaid={unpaid} label="I paid — tell the treasurer" />
          )}
        </BrowserOnly>
      </div>

      {manager && data.pendingCount > 0 && (
        <Link href="/fund/transactions?show=pending" className="mb-5 flex items-center gap-3 rounded-2xl border border-gold/40 bg-gold-soft p-4 text-sm font-medium">
          <Clock3 size={18} className="text-gold" />
          {data.pendingCount} payment{data.pendingCount === 1 ? "" : "s"} waiting for you to confirm
          <ChevronRight size={18} className="ml-auto" />
        </Link>
      )}

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <StatTile label="Collected" value={formatINR(data.collectedPaise)} tone="in" icon={<ArrowDownLeft size={16} />} hint="Confirmed payments, all collections" />
        <StatTile label="Spent" value={formatINR(data.spentPaise)} tone="out" icon={<ArrowUpRight size={16} />} hint="Help given and costs paid" />
        <StatTile label="Balance" value={formatINR(data.balancePaise)} icon={<Landmark size={16} />} hint="Money in hand now" />
      </div>

      {viewer.personId && (
        <>
          <SectionTitle>My payments</SectionTitle>
          <div className="card p-5">
            {data.myDues.length === 0 ? (
              <p className="text-sm text-muted">You aren’t part of any collection yet.</p>
            ) : (
              <>
                <div className="mb-4 flex flex-wrap items-baseline gap-x-6 gap-y-1">
                  <span className="text-sm text-muted">Paid in total <b className="font-display text-xl text-ink tabular-nums">{formatINR(data.myDues.reduce((s, d) => s + d.paidPaise, 0))}</b></span>
                  <span className="text-sm text-muted">
                    Still due <b className={"font-display text-xl tabular-nums " + (owed ? "text-danger" : "text-accent")}>{formatINR(owed)}</b>
                  </span>
                </div>
                <ul className="divide-y divide-line">
                  {data.myDues.map((d) => (
                    <li key={d.collectionId} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                      <Link href={`/fund/${d.collectionId}`} className="min-w-0 flex-1 font-medium hover:text-accent">
                        {d.name} <span className="text-xs font-normal text-muted">· {KIND_LABEL[d.kind]}</span>
                      </Link>
                      <span className="text-sm tabular-nums">{formatINR(d.paidPaise)} paid</span>
                      {d.pendingPaise > 0 && <StatusBadge status="pending" />}
                      {d.duePaise != null && (
                        <span className={"text-sm font-medium tabular-nums " + (d.outstandingPaise ? "text-danger" : "text-accent")}>
                          {d.outstandingPaise ? `${formatINR(d.outstandingPaise)} due` : "All paid ✓"}
                        </span>
                      )}
                      {d.unpaidPeriods.length > 0 && (
                        <span className="w-full text-xs text-muted">
                          Not paid yet: {d.unpaidPeriods.slice(0, 4).map(periodLabel).join(", ")}
                          {d.unpaidPeriods.length > 4 ? ` and ${d.unpaidPeriods.length - 4} more` : ""}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {data.myRecent.length > 0 && (
              <div className="mt-4 border-t border-line pt-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Recent</div>
                <ul className="space-y-2">
                  {data.myRecent.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className="w-24 text-muted">{formatDate(p.paidOn)}</span>
                      <span className="min-w-0 flex-1 truncate">{p.collectionName} · {periodLabel(p.period)}</span>
                      <span className="font-medium tabular-nums">{formatINR(p.amountPaise)}</span>
                      <StatusBadge status={p.status} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </>
      )}

      <SectionTitle>Collections</SectionTitle>
      {data.collections.length === 0 ? (
        <Empty icon={<Wallet size={28} />} title="No collections yet" hint={manager ? "Create the first weekly, monthly or one-time collection." : "The treasurer hasn't started one yet."} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.collections.map((c) => (
            <Link key={c.id} href={`/fund/${c.id}`} className={"card group block p-5 transition hover:-translate-y-0.5 hover:shadow-card " + (c.status === "closed" ? "opacity-70" : "")}>
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate font-display text-lg font-semibold group-hover:text-accent">{c.name}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <KindBadge kind={c.kind} />
                    {c.amountPaise != null ? <span>{formatINR(c.amountPaise)} per person{c.kind === "weekly" ? " / week" : c.kind === "monthly" ? " / month" : ""}</span> : <span>Any amount</span>}
                    {c.status === "closed" && <span className="font-medium">Closed</span>}
                  </div>
                </div>
                <ChevronRight size={18} className="shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent" />
              </div>
              {c.expectedPaise ? (
                <Progress value={c.collectedPaise} max={c.expectedPaise} label={`${c.name} progress`} />
              ) : (
                <div className="font-display text-2xl font-semibold tabular-nums text-accent">{formatINR(c.collectedPaise)} <span className="font-sans text-sm font-normal text-muted">collected</span></div>
              )}
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                {c.memberCount > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Users size={13} /> {c.memberCount} members
                  </span>
                )}
                {c.currentPeriod && c.memberCount > 0 && c.kind !== "one_time" && (
                  <span>
                    {periodLabel(c.currentPeriod)}: {c.paidNowCount}/{c.memberCount} paid
                  </span>
                )}
                {c.spentPaise > 0 && <span>{formatINR(c.spentPaise)} spent</span>}
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-2 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <SectionTitle action={<Link href="/fund/transactions?show=out" className="text-sm font-medium text-accent">See all</Link>}>Where the money went</SectionTitle>
          <div className="card divide-y divide-line">
            {data.recentExpenses.length === 0 && <p className="p-5 text-sm text-muted">Nothing spent yet.</p>}
            {data.recentExpenses.map((e) => (
              <div key={e.id} className="flex items-start gap-3 p-4">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-female-soft text-[var(--female)]">
                  <ArrowUpRight size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{e.purpose}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                    <span>{categoryLabel(e.category)}</span>·<span>{e.beneficiary ?? (e.private ? "" : "—")}</span>
                    {e.private && <PrivateBadge />}·<span>{formatDate(e.spentOn)}</span>
                  </div>
                </div>
                <span className="font-semibold tabular-nums">{formatINR(e.amountPaise)}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <SectionTitle>Spending by purpose</SectionTitle>
          <div className="card space-y-3 p-5">
            {data.byCategory.length === 0 && <p className="text-sm text-muted">Nothing spent yet.</p>}
            {data.byCategory.map((c) => (
              <div key={c.category}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{categoryLabel(c.category)}</span>
                  <span className="font-medium tabular-nums">{formatINR(c.amountPaise)}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-surface-2">
                  <div className="grow-bar h-full rounded-full bg-[var(--female)]" style={{ width: `${Math.max(2, (c.amountPaise / maxCat) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
