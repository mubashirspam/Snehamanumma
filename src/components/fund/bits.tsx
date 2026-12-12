import { CircleCheck, CircleX, Clock3, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { formatINR } from "@/lib/fund/money";
import { type CollectionKind, KIND_LABEL } from "@/lib/fund/periods";

export function StatTile({ label, value, hint, tone = "default", icon }: { label: string; value: string; hint?: ReactNode; tone?: "default" | "in" | "out" | "accent"; icon?: ReactNode }) {
  return (
    <div className="card relative min-w-0 overflow-hidden p-3 sm:p-5">
      <div className="flex items-center gap-1.5 text-xs text-muted sm:gap-2 sm:text-sm">
        {icon}
        {label}
      </div>
      <div
        className={
          "mt-1 truncate font-display text-lg font-semibold tabular-nums tracking-tight sm:mt-2 sm:text-3xl " +
          (tone === "in" ? "text-accent" : tone === "out" ? "text-[var(--female)]" : "")
        }
      >
        {value}
      </div>
      {hint && <div className="mt-1 hidden text-xs text-muted sm:block">{hint}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: "pending" | "verified" | "rejected" }) {
  if (status === "verified")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">
        <CircleCheck size={13} /> Confirmed
      </span>
    );
  if (status === "pending")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold">
        <Clock3 size={13} /> Waiting
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-danger/10 px-2 py-0.5 text-xs font-medium text-danger">
      <CircleX size={13} /> Rejected
    </span>
  );
}

export function KindBadge({ kind }: { kind: CollectionKind }) {
  return <span className="rounded-full border border-line bg-surface-2 px-2 py-0.5 text-xs font-medium text-muted">{KIND_LABEL[kind]}</span>;
}

export function PrivateBadge() {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted" title="Only the admin and treasurer see who received this">
      <Lock size={12} /> Private
    </span>
  );
}

/** A labelled progress bar; value and max in paise. */
export function Progress({ value, max, label }: { value: number; max: number; label?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div>
      <div className="h-2.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className="grow-bar h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted tabular-nums">
        <span>{formatINR(value)} collected</span>
        <span>{pct}% of {formatINR(max)}</span>
      </div>
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 mt-8 flex items-center justify-between gap-3">
      <h2 className="font-display text-xl font-semibold">{children}</h2>
      {action}
    </div>
  );
}

export function FundSkeleton() {
  return (
    <div>
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="skeleton h-32 rounded-[1.25rem]" />
        ))}
      </div>
      <div className="skeleton mt-8 h-7 w-48 rounded-lg" />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="skeleton h-44 rounded-[1.25rem]" />
        ))}
      </div>
      <p className="sr-only">Loading the fund…</p>
    </div>
  );
}
