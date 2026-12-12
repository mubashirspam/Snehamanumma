import { ArrowDownLeft, ArrowLeft, ArrowUpRight, Clock3 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FundSkeleton, PrivateBadge, StatTile, StatusBadge } from "@/components/fund/bits";
import { CsvButton, DeleteButton, ReviewButtons } from "@/components/fund/forms";
import { BrowserOnly } from "@/components/shell/browser-only";
import clsx from "clsx";
import { Empty, PageHeader } from "@/components/ui/primitives";
import { requireViewer } from "@/lib/dal";
import { formatDate } from "@/lib/dates";
import { formatINR } from "@/lib/fund/money";
import { categoryLabel, methodLabel, periodLabel } from "@/lib/fund/periods";
import { canManageFund } from "@/lib/roles";
import { getLedger, type LedgerEntry } from "@/lib/server/fund";

export const metadata: Metadata = { title: "Transactions" };

const TABS = [
  { value: "all", label: "Everything" },
  { value: "in", label: "Money in" },
  { value: "out", label: "Money out" },
  { value: "pending", label: "Waiting" },
] as const;

type Show = (typeof TABS)[number]["value"];

export default function TransactionsPage({ searchParams }: PageProps<"/fund/transactions">) {
  return (
    <div>
      <Link href="/fund" className="mb-4 inline-flex h-11 items-center gap-2 rounded-xl pr-3 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={18} /> Family fund
      </Link>
      <Suspense fallback={<FundSkeleton />}>
        <Ledger searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function href(show: Show, c: string | undefined) {
  const q = new URLSearchParams();
  if (show !== "all") q.set("show", show);
  if (c) q.set("c", c);
  const s = q.toString();
  return `/fund/transactions${s ? `?${s}` : ""}`;
}

async function Ledger({ searchParams }: { searchParams: PageProps<"/fund/transactions">["searchParams"] }) {
  const sp = await searchParams;
  const viewer = await requireViewer();
  const manager = canManageFund(viewer.role);
  const show = (TABS.find((t) => t.value === sp.show)?.value ?? "all") as Show;
  const cFilter = typeof sp.c === "string" ? sp.c : undefined;
  const { entries, collections } = await getLedger(viewer);

  const byCollection = cFilter
    ? entries.filter((e) => (cFilter === "general" ? e.type === "out" && e.collectionId == null : String(e.collectionId) === cFilter))
    : entries;
  const list = byCollection.filter((e) =>
    show === "in" ? e.type === "in" : show === "out" ? e.type === "out" : show === "pending" ? e.type === "in" && e.status === "pending" : true,
  );
  const inTotal = byCollection.reduce((s, e) => s + (e.type === "in" && e.status === "verified" ? e.amountPaise : 0), 0);
  const outTotal = byCollection.reduce((s, e) => s + (e.type === "out" ? e.amountPaise : 0), 0);
  const pending = byCollection.filter((e) => e.type === "in" && e.status === "pending").length;

  const csv: (string | number)[][] = [
    ["Date", "Type", "Collection", "Who", "Details", "Amount (₹)", "Method", "Reference", "Status"],
    ...list.map((e) =>
      e.type === "in"
        ? [e.paidOn, "In", e.collectionName, e.personName, periodLabel(e.period), e.amountPaise / 100, methodLabel(e.method), e.reference ?? "", e.status]
        : [e.spentOn, "Out", e.collectionName ?? "General fund", e.beneficiary ?? (e.private ? "Private" : ""), `${categoryLabel(e.category)}: ${e.purpose}`, e.amountPaise / 100, methodLabel(e.method), e.reference ?? "", ""],
    ),
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Family fund"
        title="Transactions"
        subtitle={manager ? "Every payment received and every rupee spent." : "Your own payments, and everything the fund has spent."}
        actions={
          <BrowserOnly>
            <CsvButton rows={csv} filename="family-fund-transactions.csv" />
          </BrowserOnly>
        }
      />

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <StatTile label={manager ? "Money in" : "I paid"} value={formatINR(inTotal)} tone="in" icon={<ArrowDownLeft size={16} />} hint="Confirmed only" />
        <StatTile label="Money out" value={formatINR(outTotal)} tone="out" icon={<ArrowUpRight size={16} />} />
        {manager ? (
          <StatTile label="Balance" value={formatINR(inTotal - outTotal)} hint={pending ? `${pending} waiting to confirm` : "Nothing waiting"} />
        ) : (
          <StatTile label="Entries" value={String(list.length)} />
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {TABS.filter((t) => t.value !== "pending" || pending || show === "pending").map((t) => (
          <Link
            key={t.value}
            href={href(t.value, cFilter)}
            className={clsx(
              "inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition",
              show === t.value ? "border-transparent bg-ink text-bg" : "border-line bg-surface text-muted hover:text-ink",
            )}
          >
            {t.value === "pending" && <Clock3 size={14} />}
            {t.label}
            {t.value === "pending" && pending > 0 && <span className="rounded-full bg-gold px-1.5 text-xs text-white">{pending}</span>}
          </Link>
        ))}
        <span className="mx-1 hidden h-6 w-px bg-line sm:block" />
        {[{ id: undefined as string | undefined, name: "All collections" }, ...collections.map((c) => ({ id: String(c.id), name: c.name })), { id: "general", name: "General fund" }].map((c) => (
          <Link
            key={c.id ?? "all"}
            href={href(show, c.id)}
            className={clsx(
              "inline-flex h-10 items-center rounded-full border px-3 text-sm transition",
              cFilter === c.id ? "border-accent bg-accent-soft font-medium text-accent" : "border-line bg-surface text-muted hover:text-ink",
            )}
          >
            {c.name}
          </Link>
        ))}
      </div>

      <div className="mt-4">
        {list.length === 0 ? (
          <Empty icon={<ArrowDownLeft size={28} />} title="Nothing here" hint="Try another filter." />
        ) : (
          <div className="card divide-y divide-line">
            {list.slice(0, 500).map((e) => (
              <Row key={`${e.type}${e.id}`} e={e} manager={manager} />
            ))}
          </div>
        )}
        {list.length > 500 && <p className="mt-2 text-sm text-muted">Showing the latest 500. Export CSV for everything.</p>}
      </div>
    </div>
  );
}

function Row({ e, manager }: { e: LedgerEntry; manager: boolean }) {
  if (e.type === "in") {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent" aria-label="Money in">
          <ArrowDownLeft size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-medium">{e.personName} <span className="font-normal text-muted">→ {e.collectionName}</span></div>
          <div className="text-xs text-muted">
            {periodLabel(e.period)} · {formatDate(e.paidOn)} · {methodLabel(e.method)}
            {e.reference && <> · Ref {e.reference}</>}
            {e.note && <> · {e.note}</>}
          </div>
        </div>
        <span className="font-semibold tabular-nums text-accent">+{formatINR(e.amountPaise)}</span>
        <StatusBadge status={e.status} />
        <BrowserOnly>
          {manager && e.status === "pending" && <ReviewButtons id={e.id} />}
          {(manager || e.status === "pending") && <DeleteButton kind="payment" id={e.id} what={`this ${formatINR(e.amountPaise)} payment`} />}
        </BrowserOnly>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-female-soft text-[var(--female)]" aria-label="Money out">
        <ArrowUpRight size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="font-medium">{e.purpose}</div>
        <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
          {categoryLabel(e.category)} · {e.beneficiary ? <>to {e.beneficiary}</> : null} {e.private && <PrivateBadge />} · {e.collectionName ?? "General fund"} · {formatDate(e.spentOn)}
          {e.reference && <> · Ref {e.reference}</>}
        </div>
      </div>
      <span className="font-semibold tabular-nums">−{formatINR(e.amountPaise)}</span>
      <BrowserOnly>{manager && <DeleteButton kind="expense" id={e.id} what={`“${e.purpose}”`} />}</BrowserOnly>
    </div>
  );
}
