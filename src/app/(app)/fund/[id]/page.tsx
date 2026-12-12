import { ArrowLeft, ArrowUpRight, Check, Clock3, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FundSkeleton, KindBadge, PrivateBadge, Progress, SectionTitle, StatTile, StatusBadge } from "@/components/fund/bits";
import { CollectionAdminActions, DeleteButton, ExpenseFormButton, PayCell, PaymentFormButton, ReviewButtons } from "@/components/fund/forms";
import { toLite } from "@/components/fund/lite";
import { BrowserOnly } from "@/components/shell/browser-only";
import { requireViewer } from "@/lib/dal";
import { formatDate } from "@/lib/dates";
import { formatINR } from "@/lib/fund/money";
import { categoryLabel, methodLabel, periodLabel, periodShort } from "@/lib/fund/periods";
import { canManageFund } from "@/lib/roles";
import { getCollectionDetail, listGuests } from "@/lib/server/fund";

export const metadata: Metadata = { title: "Collection" };

// The id is only known per request, and the shell reads the pathname.
export const instant = false;

export default function CollectionPage({ params }: PageProps<"/fund/[id]">) {
  return (
    <div>
      <Link href="/fund" className="mb-4 inline-flex h-11 items-center gap-2 rounded-xl pr-3 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={18} /> Family fund
      </Link>
      <Suspense fallback={<FundSkeleton />}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}

async function Detail({ params }: { params: PageProps<"/fund/[id]">["params"] }) {
  const { id } = await params;
  const viewer = await requireViewer();
  const d = Number.isInteger(Number(id)) ? await getCollectionDetail(Number(id), viewer) : null;
  if (!d) notFound();
  const c = d.summary;
  const manager = canManageFund(viewer.role);
  const lite = toLite(c, d.memberIds);
  const guests = manager ? (await listGuests()).map((g) => ({ id: g.id, name: g.name })) : [];
  const unpaid = d.myDue ? { [c.id]: d.myDue.unpaidPeriods } : undefined;
  const per = c.kind === "weekly" ? " / week" : c.kind === "monthly" ? " / month" : "";

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <KindBadge kind={c.kind} />
            <span>{c.amountPaise != null ? `${formatINR(c.amountPaise)} per person${per}` : "Any amount"}</span>
            <span>· from {formatDate(c.startDate)}{c.endDate ? ` to ${formatDate(c.endDate)}` : ""}</span>
            {c.status === "closed" && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium">Closed</span>}
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{c.name}</h1>
          {c.description && <p className="mt-1.5 max-w-2xl text-muted">{c.description}</p>}
        </div>
        <BrowserOnly>
          <div className="flex flex-wrap gap-2">
            {manager ? (
              <>
                <PaymentFormButton collections={[lite]} manager preset={{ collectionId: c.id }} />
                <ExpenseFormButton collections={[lite]} presetCollectionId={c.id} />
              </>
            ) : (
              c.status === "active" && <PaymentFormButton collections={[lite]} manager={false} unpaid={unpaid} label="I paid" />
            )}
          </div>
        </BrowserOnly>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <StatTile label="Collected" value={formatINR(c.collectedPaise)} tone="in" hint={c.expectedPaise ? `of ${formatINR(c.expectedPaise)} due so far` : undefined} />
        <StatTile label="Spent from this" value={formatINR(c.spentPaise)} tone="out" />
        <StatTile label="Left" value={formatINR(c.collectedPaise - c.spentPaise)} hint={c.memberCount ? <span className="inline-flex items-center gap-1"><Users size={12} /> {c.memberCount} members</span> : "Open to everyone"} />
      </div>
      {c.expectedPaise ? <div className="card mt-4 p-5"><Progress value={c.collectedPaise} max={c.expectedPaise} label="Collected so far" /></div> : null}

      {d.myDue && (
        <>
          <SectionTitle>My share</SectionTitle>
          <div className="card flex flex-wrap items-center gap-x-8 gap-y-2 p-5">
            <span className="text-sm text-muted">Paid <b className="font-display text-xl text-ink tabular-nums">{formatINR(d.myDue.paidPaise)}</b></span>
            {d.myDue.duePaise != null && (
              <span className="text-sm text-muted">
                Due <b className={"font-display text-xl tabular-nums " + (d.myDue.outstandingPaise ? "text-danger" : "text-accent")}>{formatINR(d.myDue.outstandingPaise)}</b>
              </span>
            )}
            {d.myDue.pendingPaise > 0 && <span className="text-sm text-muted">{formatINR(d.myDue.pendingPaise)} waiting to be confirmed</span>}
            {d.myDue.unpaidPeriods.length > 0 && (
              <span className="w-full text-xs text-muted">Not paid yet: {d.myDue.unpaidPeriods.map(periodLabel).join(", ")}</span>
            )}
          </div>
        </>
      )}

      {manager && d.grid && d.grid.length > 0 && (
        <>
          <SectionTitle>Who has paid</SectionTitle>
          <div className="card overflow-hidden">
            <div className="scroll-thin overflow-x-auto">
              <table className="w-full min-w-max text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-muted">
                    <th className="sticky left-0 z-10 bg-surface px-4 py-3 font-medium">Member</th>
                    {d.gridPeriods.map((k) => (
                      <th key={k} className="px-1 py-3 text-center font-medium" title={periodLabel(k)}>{periodShort(k)}</th>
                    ))}
                    <th className="px-4 py-3 text-right font-medium">Paid</th>
                    <th className="px-4 py-3 text-right font-medium">Due</th>
                  </tr>
                </thead>
                <tbody>
                  {d.grid.map((r) => (
                    <tr key={r.personId} className="border-b border-line last:border-0">
                      <td className="sticky left-0 z-10 max-w-[12rem] truncate bg-surface px-4 py-1.5 font-medium">
                        <span className={"mr-2 inline-block h-2 w-2 rounded-full " + (r.guest ? "border border-muted" : r.gender === "female" ? "bg-female" : "bg-male")} aria-hidden />
                        {r.name}
                      </td>
                      {r.cells.map((cell) => {
                        const full = c.amountPaise == null ? cell.paidPaise > 0 : cell.paidPaise >= c.amountPaise;
                        const part = !full && cell.paidPaise > 0;
                        const label = `${r.name}, ${periodLabel(cell.period)}: ${full ? `paid ${formatINR(cell.paidPaise)}` : part ? `part paid ${formatINR(cell.paidPaise)}` : cell.pending ? "waiting to confirm" : "not paid"}`;
                        return (
                          <td key={cell.period} className="w-12 px-1 py-1.5 text-center">
                            <BrowserOnly fallback={<span className="block h-10" />}>
                              <PayCell collections={[lite]} collectionId={c.id} personId={r.personId} period={cell.period} title={label}>
                                {full ? (
                                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-white dark:text-[#06231b]"><Check size={15} strokeWidth={3} /></span>
                                ) : part ? (
                                  <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-accent text-[10px] font-bold text-accent">½</span>
                                ) : cell.pending ? (
                                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold-soft text-gold"><Clock3 size={14} /></span>
                                ) : (
                                  <span className="h-7 w-7 rounded-full border-2 border-dashed border-line" />
                                )}
                              </PayCell>
                            </BrowserOnly>
                          </td>
                        );
                      })}
                      <td className="px-4 py-1.5 text-right tabular-nums">{formatINR(r.paidPaise)}</td>
                      <td className={"px-4 py-1.5 text-right font-medium tabular-nums " + (r.outstandingPaise ? "text-danger" : "text-accent")}>
                        {r.outstandingPaise ? formatINR(r.outstandingPaise) : "✓"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap gap-4 border-t border-line px-4 py-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5"><span className="flex h-4 w-4 items-center justify-center rounded-full bg-accent text-white"><Check size={10} strokeWidth={3} /></span> Paid</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-4 w-4 rounded-full border-2 border-accent" /> Part paid</span>
              <span className="inline-flex items-center gap-1.5"><Clock3 size={14} className="text-gold" /> Waiting to confirm</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-4 w-4 rounded-full border-2 border-dashed border-line" /> Not paid — tap to record</span>
              {d.allPeriods.length > d.gridPeriods.length && <span>Showing the last {d.gridPeriods.length} of {d.allPeriods.length}</span>}
            </div>
          </div>
        </>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <SectionTitle>{manager ? "Payments" : "My payments here"}</SectionTitle>
          <div className="card divide-y divide-line">
            {d.payments.length === 0 && <p className="p-5 text-sm text-muted">No payments yet.</p>}
            {d.payments.slice(0, 60).map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{manager ? p.personName : periodLabel(p.period)}</div>
                  <div className="text-xs text-muted">
                    {manager && <>{periodLabel(p.period)} · </>}
                    {formatDate(p.paidOn)} · {methodLabel(p.method)}
                    {p.reference && <> · {p.reference}</>}
                  </div>
                </div>
                <span className="font-semibold tabular-nums">{formatINR(p.amountPaise)}</span>
                <StatusBadge status={p.status} />
                <BrowserOnly>
                  {manager && p.status === "pending" && <ReviewButtons id={p.id} />}
                  {(manager || p.status === "pending") && <DeleteButton kind="payment" id={p.id} what={`this ${formatINR(p.amountPaise)} payment`} />}
                </BrowserOnly>
              </div>
            ))}
          </div>
        </div>
        <div>
          <SectionTitle>Spent from this collection</SectionTitle>
          <div className="card divide-y divide-line">
            {d.expenses.length === 0 && <p className="p-5 text-sm text-muted">Nothing spent from this collection.</p>}
            {d.expenses.map((e) => (
              <div key={e.id} className="flex items-start gap-3 px-4 py-3 text-sm">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-female-soft text-[var(--female)]"><ArrowUpRight size={15} /></span>
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{e.purpose}</div>
                  <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
                    {categoryLabel(e.category)} · {e.beneficiary ?? ""} {e.private && <PrivateBadge />} · {formatDate(e.spentOn)}
                  </div>
                </div>
                <span className="font-semibold tabular-nums">{formatINR(e.amountPaise)}</span>
                <BrowserOnly>{manager && <DeleteButton kind="expense" id={e.id} what={`“${e.purpose}”`} />}</BrowserOnly>
              </div>
            ))}
          </div>
        </div>
      </div>

      {manager && (
        <div className="mt-8 border-t border-line pt-6">
          <BrowserOnly>
            <CollectionAdminActions collection={lite} guests={guests} />
          </BrowserOnly>
        </div>
      )}
    </div>
  );
}
