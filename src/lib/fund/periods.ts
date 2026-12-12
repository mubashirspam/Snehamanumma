export type CollectionKind = "weekly" | "monthly" | "one_time";

export const KIND_LABEL: Record<CollectionKind, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  one_time: "One-time",
};

export function asKind(v: unknown): CollectionKind {
  return v === "weekly" || v === "monthly" ? v : "one_time";
}

/** Today in India as YYYY-MM-DD. */
export function todayIST(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

function utc(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** ISO week key for a date: 2026-W50 */
export function isoWeek(ymd: string) {
  const d = utc(ymd);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day); // Thursday of this week decides the year
  const year = d.getUTCFullYear();
  const week = Math.ceil(((d.getTime() - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

/** Monday of an ISO week key. */
export function weekStart(key: string) {
  const [y, w] = key.split("-W").map(Number);
  const jan4 = new Date(Date.UTC(y, 0, 4));
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() || 7) - 1) + (w - 1) * 7);
  return monday;
}

export function periodOf(kind: CollectionKind, ymd: string) {
  if (kind === "weekly") return isoWeek(ymd);
  if (kind === "monthly") return ymd.slice(0, 7);
  return "once";
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function periodLabel(key: string) {
  if (key === "once") return "One-time";
  if (key.includes("-W")) {
    const start = weekStart(key);
    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + 6);
    const f = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
    return `${f(start)} – ${f(end)}`;
  }
  const [y, m] = key.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function periodShort(key: string) {
  if (key === "once") return "Once";
  if (key.includes("-W")) {
    const s = weekStart(key);
    return `${s.getUTCDate()} ${MONTHS[s.getUTCMonth()]}`;
  }
  const [y, m] = key.split("-").map(Number);
  return `${MONTHS[m - 1]} ’${String(y).slice(2)}`;
}

/** Every period from start up to (and including) `until`, oldest first. */
export function periodsBetween(kind: CollectionKind, start: string, until: string): string[] {
  if (kind === "one_time") return ["once"];
  if (until < start) return [];
  const out: string[] = [];
  if (kind === "monthly") {
    let [y, m] = start.slice(0, 7).split("-").map(Number);
    const end = until.slice(0, 7);
    for (let i = 0; i < 1200; i++) {
      const key = `${y}-${String(m).padStart(2, "0")}`;
      if (key > end) break;
      out.push(key);
      m++;
      if (m > 12) { m = 1; y++; }
    }
    return out;
  }
  const d = weekStart(isoWeek(start));
  const endKey = isoWeek(until);
  for (let i = 0; i < 5200; i++) {
    const key = isoWeek(d.toISOString().slice(0, 10));
    out.push(key);
    if (key === endKey) break;
    d.setUTCDate(d.getUTCDate() + 7);
  }
  return out;
}

/** Periods that have started so far for a collection. */
export function duePeriods(c: { kind: string; startDate: string; endDate: string | null }, today = todayIST()) {
  const kind = asKind(c.kind);
  if (kind === "one_time") return c.startDate <= today ? ["once"] : [];
  const until = c.endDate && c.endDate < today ? c.endDate : today;
  return periodsBetween(kind, c.startDate, until);
}

export const METHODS = [
  { value: "upi", label: "UPI" },
  { value: "cash", label: "Cash" },
  { value: "bank", label: "Bank transfer" },
  { value: "other", label: "Other" },
] as const;

export const CATEGORIES = [
  { value: "scholarship", label: "Scholarship" },
  { value: "education", label: "Education" },
  { value: "medical", label: "Medical help" },
  { value: "marriage", label: "Marriage help" },
  { value: "housing", label: "Housing" },
  { value: "event", label: "Family event" },
  { value: "charity", label: "Charity" },
  { value: "other", label: "Other" },
] as const;

export const methodLabel = (v: string) => METHODS.find((m) => m.value === v)?.label ?? v;
export const categoryLabel = (v: string) => CATEGORIES.find((c) => c.value === v)?.label ?? v;
