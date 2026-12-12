"use client";

import { Check, CircleCheck, CircleX, LoaderCircle, Plus, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { type ReactNode, useActionState, useEffect, useMemo, useState, useTransition } from "react";
import {
  type ActionState,
  deleteCollection,
  deleteExpense,
  deletePayment,
  reviewPayment,
  saveCollection,
  saveExpense,
  savePayment,
  setCollectionStatus,
} from "@/app/(app)/fund/actions";
import { ageOf } from "@/lib/dates";
import { formatINR } from "@/lib/fund/money";
import { CATEGORIES, type CollectionKind, KIND_LABEL, METHODS, periodLabel, periodOf, periodsBetween, todayIST } from "@/lib/fund/periods";
import { useFamily } from "@/store/family-store";
import { Avatar } from "../person/avatar";
import { PersonPicker } from "../person/person-picker";
import { Button, cn } from "../ui/primitives";

export interface CollectionLite {
  id: number;
  name: string;
  kind: CollectionKind;
  amountPaise: number | null;
  startDate: string;
  endDate: string | null;
  status: "active" | "closed";
  description?: string | null;
  memberIds?: string[];
}

const input = "h-12 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition focus:border-accent";

function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "scroll-thin max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-line bg-surface shadow-2xl sm:rounded-3xl",
              wide ? "max-w-2xl" : "max-w-lg",
            )}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface/95 px-5 py-4 backdrop-blur">
              <h2 className="font-display text-xl font-semibold">{title}</h2>
              <button onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-surface-2" aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function useForm(action: (s: ActionState, f: FormData) => Promise<ActionState>, onDone: () => void) {
  const [state, formAction, pending] = useActionState(action, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return { state, formAction, pending };
}

function FormFooter({ state, pending, label }: { state: ActionState; pending: boolean; label: string }) {
  return (
    <div className="mt-5 space-y-3">
      {state?.error && (
        <p className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
          {state.error}
        </p>
      )}
      <Button variant="primary" className="w-full" disabled={pending}>
        {pending ? <LoaderCircle size={18} className="animate-spin" /> : <Check size={18} />} {label}
      </Button>
    </div>
  );
}

function Opener({ label, icon, variant = "primary", children, title, wide, size }: {
  label: ReactNode;
  icon?: ReactNode;
  variant?: "primary" | "outline" | "soft" | "ghost";
  title: string;
  wide?: boolean;
  size?: "sm" | "md";
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(0);
  const close = () => setOpen(false);
  return (
    <>
      <Button variant={variant} size={size} onClick={() => { setN((x) => x + 1); setOpen(true); }}>
        {icon ?? <Plus size={18} />} {label}
      </Button>
      <Modal open={open} onClose={close} title={title} wide={wide}>
        <div key={n}>{children(close)}</div>
      </Modal>
    </>
  );
}

/* ───────────── Collection ───────────── */

export function CollectionFormButton({ collection, label = "New collection", variant = "primary" }: { collection?: CollectionLite; label?: string; variant?: "primary" | "outline" | "soft" }) {
  return (
    <Opener label={label} variant={variant} title={collection ? "Edit collection" : "New collection"} wide icon={collection ? <span /> : undefined}>
      {(close) => <CollectionForm initial={collection} onDone={close} />}
    </Opener>
  );
}

function CollectionForm({ initial, onDone }: { initial?: CollectionLite; onDone: () => void }) {
  const { state, formAction, pending } = useForm(saveCollection, onDone);
  const [kind, setKind] = useState<CollectionKind>(initial?.kind ?? "monthly");
  const [voluntary, setVoluntary] = useState(initial ? initial.amountPaise == null : false);
  const [members, setMembers] = useState<string[]>(initial?.memberIds ?? []);
  return (
    <form action={formAction} className="space-y-4">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="kind" value={kind} />
      <Field label="Name">
        <input name="name" required defaultValue={initial?.name} placeholder="e.g. Monthly family fund" className={input} />
      </Field>
      <div>
        <span className="mb-1 block text-xs font-medium text-muted">How often</span>
        <div className="grid grid-cols-3 gap-2" role="radiogroup">
          {(["weekly", "monthly", "one_time"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={cn(
                "flex h-12 items-center justify-center gap-1.5 rounded-xl border text-sm font-medium transition",
                kind === k ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface text-muted hover:text-ink",
              )}
            >
              {kind === k && <Check size={16} />} {KIND_LABEL[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={kind === "one_time" ? "Amount per person (₹)" : `Amount per person, per ${kind === "weekly" ? "week" : "month"} (₹)`}>
          <input
            name="amount"
            inputMode="decimal"
            disabled={voluntary}
            defaultValue={initial?.amountPaise != null ? String(initial.amountPaise / 100) : ""}
            placeholder={voluntary ? "Any amount" : "500"}
            className={input}
          />
        </Field>
        <label className="flex items-center gap-3 self-end rounded-xl border border-line px-3 py-3 text-sm">
          <input type="checkbox" name="voluntary" checked={voluntary} onChange={(e) => setVoluntary(e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
          Any amount (voluntary)
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={kind === "one_time" ? "Date" : "Starts on"}>
          <input type="date" name="startDate" required defaultValue={initial?.startDate ?? todayIST()} className={input} />
        </Field>
        {kind !== "one_time" && (
          <Field label="Ends on (optional)">
            <input type="date" name="endDate" defaultValue={initial?.endDate ?? ""} className={input} />
          </Field>
        )}
      </div>
      <Field label="Description (optional)">
        <textarea name="description" rows={2} defaultValue={initial?.description ?? ""} placeholder="What is this collection for?" className={cn(input, "h-auto py-3")} />
      </Field>
      <MemberSelect value={members} onChange={setMembers} />
      {members.map((m) => (
        <input key={m} type="hidden" name="members" value={m} />
      ))}
      <FormFooter state={state} pending={pending} label={initial ? "Save changes" : "Create collection"} />
    </form>
  );
}

/** Pick who is expected to pay. */
function MemberSelect({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const index = useFamily();
  const [q, setQ] = useState("");
  const adults = useMemo(
    () =>
      index.people
        .filter((p) => !p.dod)
        .filter((p) => {
          const age = ageOf(p.dob, p.dod);
          return age == null || age >= 18;
        })
        .sort((a, b) => (index.generation.get(a.id) ?? 9) - (index.generation.get(b.id) ?? 9) || a.name.localeCompare(b.name)),
    [index],
  );
  const shown = adults.filter((p) => !q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase()) || p.house?.toLowerCase().includes(q.trim().toLowerCase()));
  const set = new Set(value);
  const toggle = (id: string) => onChange(set.has(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-medium text-muted">Who should pay · {value.length} chosen</span>
        <span className="flex gap-1">
          <button type="button" onClick={() => onChange([...new Set([...value, ...shown.map((p) => p.id)])])} className="h-9 rounded-lg px-2 text-xs font-medium text-accent hover:bg-accent-soft">
            Select {q ? "shown" : "all adults"}
          </button>
          <button type="button" onClick={() => onChange([])} className="h-9 rounded-lg px-2 text-xs font-medium text-muted hover:bg-surface-2">
            Clear
          </button>
        </span>
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or house…" className={cn(input, "mb-2 h-11")} />
      <div className="scroll-thin grid max-h-64 gap-1 overflow-y-auto rounded-xl border border-line p-1 sm:grid-cols-2">
        {shown.map((p) => (
          <button
            type="button"
            key={p.id}
            onClick={() => toggle(p.id)}
            aria-pressed={set.has(p.id)}
            className={cn("flex min-h-12 items-center gap-2 rounded-lg px-2 text-left text-sm transition", set.has(p.id) ? "bg-accent-soft" : "hover:bg-surface-2")}
          >
            <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border", set.has(p.id) ? "border-accent bg-accent text-white" : "border-line")}>
              {set.has(p.id) && <Check size={14} />}
            </span>
            <Avatar person={p} size={28} ring={false} />
            <span className="min-w-0 truncate">{p.name}</span>
          </button>
        ))}
        {!shown.length && <p className="p-3 text-sm text-muted">No one matches.</p>}
      </div>
      <p className="mt-1 text-xs text-muted">Leave empty for an open collection anyone can give to.</p>
    </div>
  );
}

export function CollectionAdminActions({ collection }: { collection: CollectionLite }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CollectionFormButton collection={collection} label="Edit" variant="outline" />
      <Button
        disabled={pending}
        onClick={() => start(() => setCollectionStatus(collection.id, collection.status === "active" ? "closed" : "active"))}
      >
        {collection.status === "active" ? "Close collection" : "Reopen"}
      </Button>
      <Button
        variant="danger"
        disabled={pending}
        onClick={() => {
          if (!window.confirm(`Delete “${collection.name}”?`)) return;
          start(async () => {
            try {
              await deleteCollection(collection.id);
              router.push("/fund");
            } catch (e) {
              setError(e instanceof Error ? e.message : "Could not delete.");
            }
          });
        }}
      >
        <Trash2 size={16} /> Delete
      </Button>
      {error && <p className="w-full text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}

/* ───────────── Payment ───────────── */

interface PaymentPreset {
  collectionId?: number;
  personId?: string;
  period?: string;
}

export function PaymentFormButton({
  collections,
  manager,
  unpaid,
  preset,
  label,
  variant = "primary",
  size,
}: {
  collections: CollectionLite[];
  manager: boolean;
  /** Periods the signed-in member still owes, per collection. */
  unpaid?: Record<number, string[]>;
  preset?: PaymentPreset;
  label?: string;
  variant?: "primary" | "outline" | "soft" | "ghost";
  size?: "sm" | "md";
}) {
  const open = collections.filter((c) => c.status === "active" || manager);
  if (!open.length) return null;
  return (
    <Opener label={label ?? (manager ? "Record payment" : "I paid")} variant={variant} size={size} title={manager ? "Record a payment" : "Tell the treasurer you paid"}>
      {(close) => <PaymentForm collections={open} manager={manager} unpaid={unpaid} preset={preset} onDone={close} />}
    </Opener>
  );
}

function periodOptions(c: CollectionLite) {
  if (c.kind === "one_time") return ["once"];
  const ahead = new Date();
  ahead.setUTCFullYear(ahead.getUTCFullYear() + 1);
  const limit = ahead.toISOString().slice(0, 10);
  return periodsBetween(c.kind, c.startDate, c.endDate && c.endDate < limit ? c.endDate : limit);
}

function PaymentForm({ collections, manager, unpaid, preset, onDone }: { collections: CollectionLite[]; manager: boolean; unpaid?: Record<number, string[]>; preset?: PaymentPreset; onDone: () => void }) {
  const { state, formAction, pending } = useForm(savePayment, onDone);
  const [collectionId, setCollectionId] = useState(preset?.collectionId ?? collections[0].id);
  const [personId, setPersonId] = useState<string | null>(preset?.personId ?? null);
  const c = collections.find((x) => x.id === collectionId) ?? collections[0];
  const options = useMemo(() => periodOptions(c), [c]);
  const today = todayIST();
  const defaultPeriod = preset?.period ?? unpaid?.[c.id]?.[0] ?? (options.includes(periodOf(c.kind, today)) ? periodOf(c.kind, today) : options[0]);
  const [period, setPeriod] = useState(defaultPeriod);
  const [count, setCount] = useState(1);
  const [amount, setAmount] = useState(c.amountPaise != null ? String(c.amountPaise / 100) : "");
  const pickCollection = (id: number) => {
    const next = collections.find((x) => x.id === id)!;
    setCollectionId(id);
    const opts = periodOptions(next);
    const cur = periodOf(next.kind, today);
    setPeriod(unpaid?.[id]?.[0] ?? (opts.includes(cur) ? cur : opts[0]));
    setCount(1);
    setAmount(next.amountPaise != null ? String(next.amountPaise / 100) : "");
  };
  const maxCount = Math.max(1, Math.min(24, options.length - options.indexOf(period)));
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="collectionId" value={c.id} />
      <Field label="Collection">
        <select value={c.id} onChange={(e) => pickCollection(Number(e.target.value))} className={input}>
          {collections.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} · {KIND_LABEL[x.kind]}
              {x.amountPaise != null ? ` · ${formatINR(x.amountPaise)}` : ""}
            </option>
          ))}
        </select>
      </Field>
      {manager && (
        <div>
          <span className="mb-1 block text-xs font-medium text-muted">Paid by</span>
          <PersonPicker value={personId} onChange={setPersonId} placeholder="Choose who paid" />
          <input type="hidden" name="personId" value={personId ?? ""} />
        </div>
      )}
      {c.kind !== "one_time" && (
        <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <Field label={c.kind === "weekly" ? "For the week" : "For the month"}>
            <select name="period" value={period} onChange={(e) => setPeriod(e.target.value)} className={input}>
              {options.map((k) => (
                <option key={k} value={k}>
                  {periodLabel(k)}
                  {unpaid?.[c.id]?.includes(k) ? " · due" : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label={c.kind === "weekly" ? "Weeks" : "Months"}>
            <input
              type="number"
              name="count"
              min={1}
              max={maxCount}
              value={count}
              onChange={(e) => {
                const n = Math.max(1, Math.min(maxCount, Number(e.target.value) || 1));
                setCount(n);
                if (c.amountPaise != null) setAmount(String((c.amountPaise * n) / 100));
              }}
              className={input}
            />
          </Field>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (₹)">
          <input name="amount" required inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={input} />
        </Field>
        <Field label="Paid on">
          <input type="date" name="paidOn" required max={today} defaultValue={today} className={input} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="How">
          <select name="method" defaultValue="upi" className={input}>
            {METHODS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </Field>
        <Field label="UPI / bank reference (optional)">
          <input name="reference" placeholder="UTR number" className={input} />
        </Field>
      </div>
      <Field label="Note (optional)">
        <input name="note" className={input} />
      </Field>
      {!manager && <p className="text-sm text-muted">The treasurer checks the payment, then it counts in the totals.</p>}
      <FormFooter state={state} pending={pending} label={manager ? "Save payment" : "Send to treasurer"} />
    </form>
  );
}

/** A grid cell that opens the payment form for that person and period. */
export function PayCell({ collections, collectionId, personId, period, children, title }: { collections: CollectionLite[]; collectionId: number; personId: string; period: string; children: ReactNode; title: string }) {
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(0);
  return (
    <>
      <button onClick={() => { setN((x) => x + 1); setOpen(true); }} title={title} aria-label={title} className="flex h-10 w-full items-center justify-center rounded-lg transition hover:ring-2 hover:ring-accent/40">
        {children}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Record a payment">
        <div key={n}>
          <PaymentForm collections={collections} manager preset={{ collectionId, personId, period }} onDone={() => setOpen(false)} />
        </div>
      </Modal>
    </>
  );
}

export function ReviewButtons({ id }: { id: number }) {
  const [pending, start] = useTransition();
  return (
    <span className="flex gap-1">
      <Button size="sm" variant="soft" disabled={pending} onClick={() => start(() => reviewPayment(id, "verified"))}>
        <CircleCheck size={15} /> Confirm
      </Button>
      <Button size="sm" variant="ghost" disabled={pending} onClick={() => start(() => reviewPayment(id, "rejected"))}>
        <CircleX size={15} /> Reject
      </Button>
    </span>
  );
}

export function DeleteButton({ kind, id, what }: { kind: "payment" | "expense"; id: number; what: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`Delete ${what}?`)) return;
        start(async () => {
          try {
            await (kind === "payment" ? deletePayment(id) : deleteExpense(id));
          } catch (e) {
            window.alert(e instanceof Error ? e.message : "Could not delete.");
          }
        });
      }}
      className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-danger/10 hover:text-danger disabled:opacity-50"
      aria-label={`Delete ${what}`}
      title="Delete"
    >
      {pending ? <LoaderCircle size={15} className="animate-spin" /> : <Trash2 size={15} />}
    </button>
  );
}

/* ───────────── Expense ───────────── */

export function ExpenseFormButton({ collections, presetCollectionId, label = "Record spending", variant = "outline" }: { collections: CollectionLite[]; presetCollectionId?: number; label?: string; variant?: "primary" | "outline" | "soft" }) {
  return (
    <Opener label={label} variant={variant} title="Record money spent" wide>
      {(close) => <ExpenseForm collections={collections} presetCollectionId={presetCollectionId} onDone={close} />}
    </Opener>
  );
}

function ExpenseForm({ collections, presetCollectionId, onDone }: { collections: CollectionLite[]; presetCollectionId?: number; onDone: () => void }) {
  const { state, formAction, pending } = useForm(saveExpense, onDone);
  const [toFamily, setToFamily] = useState(true);
  const [personId, setPersonId] = useState<string | null>(null);
  const today = todayIST();
  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (₹)">
          <input name="amount" required inputMode="decimal" placeholder="10000" className={input} />
        </Field>
        <Field label="Date">
          <input type="date" name="spentOn" required max={today} defaultValue={today} className={input} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category">
          <select name="category" defaultValue="other" className={input}>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Paid from">
          <select name="collectionId" defaultValue={presetCollectionId ?? ""} className={input}>
            <option value="">General fund</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="What for">
        <input name="purpose" required placeholder="e.g. College fees for first year" className={input} />
      </Field>
      <div>
        <span className="mb-1 block text-xs font-medium text-muted">Given to</span>
        <div className="mb-2 grid grid-cols-2 gap-2">
          {[true, false].map((v) => (
            <button
              key={String(v)}
              type="button"
              onClick={() => setToFamily(v)}
              aria-pressed={toFamily === v}
              className={cn("flex h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-medium", toFamily === v ? "border-accent bg-accent-soft text-accent" : "border-line text-muted")}
            >
              {toFamily === v && <Check size={16} />} {v ? "Family member" : "Someone else"}
            </button>
          ))}
        </div>
        {toFamily ? (
          <>
            <PersonPicker value={personId} onChange={setPersonId} placeholder="Choose the person" />
            <input type="hidden" name="beneficiaryPersonId" value={personId ?? ""} />
          </>
        ) : (
          <input name="payeeName" placeholder="Name of the person, shop or institution" className={input} />
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="How">
          <select name="method" defaultValue="upi" className={input}>
            {METHODS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Reference (optional)">
          <input name="reference" placeholder="UTR / receipt no." className={input} />
        </Field>
      </div>
      <label className="flex items-start gap-3 rounded-xl border border-line p-3 text-sm">
        <input type="checkbox" name="private" className="mt-0.5 h-5 w-5 accent-[var(--accent)]" />
        <span>
          <span className="font-medium">Keep the name private</span>
          <span className="block text-muted">Members see the amount and purpose, but not who received it. Good for medical help.</span>
        </span>
      </label>
      <FormFooter state={state} pending={pending} label="Save" />
    </form>
  );
}

/** Download rows as a CSV file. */
export function CsvButton({ rows, filename }: { rows: (string | number)[][]; filename: string }) {
  return (
    <Button
      variant="outline"
      onClick={() => {
        const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
        const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      }}
    >
      Export CSV
    </Button>
  );
}
