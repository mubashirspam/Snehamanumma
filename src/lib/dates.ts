const MS_DAY = 86_400_000;

/** Marks a late person whose date of passing isn't known. */
export const UNKNOWN_DATE = "?";

export function parseYmd(value: string) {
  const [y, m, d] = value.split("-").map(Number);
  return { y, m, d };
}

/** True for a complete YYYY-MM-DD date (not a year-only or unknown value). */
export function isFullDate(value?: string | null): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** "1956" for "1956" or "1956-03-14"; "" when unknown. */
export function yearOf(value?: string | null) {
  return value && /^\d{4}/.test(value) ? value.slice(0, 4) : "";
}

/** "1938–2015", "?–2015", "1938–?" */
export function lifespan(dob: string, dod?: string | null) {
  return `${yearOf(dob) || "?"}–${yearOf(dod) || "?"}`;
}

/** Sort key helper: known dates first, oldest first; unknown dates last. */
export function compareDates(a: string, b: string) {
  if (!yearOf(a) || !yearOf(b)) return (yearOf(a) ? 0 : 1) - (yearOf(b) ? 0 : 1);
  return a.localeCompare(b);
}

export function toYmd(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Whole years between a full dob and `at`. */
export function ageOn(dob: string, at: Date) {
  const { y, m, d } = parseYmd(dob);
  let age = at.getFullYear() - y;
  if (at.getMonth() + 1 < m || (at.getMonth() + 1 === m && at.getDate() < d)) age -= 1;
  return Math.max(age, 0);
}

/**
 * Age in years (at death for the late). Approximate when either date is year-only;
 * null when it can't be worked out.
 */
export function ageOf(dob: string, dod?: string | null, today = startOfToday()): number | null {
  if (!yearOf(dob)) return null;
  if (dod && !yearOf(dod)) return null;
  if (isFullDate(dob) && (!dod || isFullDate(dod))) {
    if (dod) {
      const { y, m, d } = parseYmd(dod);
      return ageOn(dob, new Date(y, m - 1, d));
    }
    return ageOn(dob, today);
  }
  const end = dod ? Number(yearOf(dod)) : today.getFullYear();
  return Math.max(end - Number(yearOf(dob)), 0);
}

const isApprox = (dob: string, dod?: string | null) => !isFullDate(dob) || (!!dod && !isFullDate(dod));

/** Age with unit, handling babies and partial dates: "34 yrs", "~70 yrs", "8 mo", "3 wk". */
export function ageLabel(dob: string, dod?: string | null, today = startOfToday()) {
  const years = ageOf(dob, dod, today);
  if (years === null) return dod ? "Late" : "Age unknown";
  if (isApprox(dob, dod)) return `~${years} yrs`;
  if (years >= 1 || dod) return `${years} yrs`;
  const { y, m, d } = parseYmd(dob);
  const born = new Date(y, m - 1, d);
  const days = Math.max(0, Math.round((today.getTime() - born.getTime()) / MS_DAY));
  if (days < 31) return `${Math.max(1, Math.floor(days / 7))} wk`;
  return `${Math.floor(days / 30.44)} mo`;
}

/** Next birthday, or null when the day and month of birth aren't known. */
export function nextBirthday(dob: string, today = startOfToday()) {
  if (!isFullDate(dob)) return null;
  const { m, d } = parseYmd(dob);
  const year = today.getFullYear();
  const make = (yr: number) => {
    // Feb 29 birthdays fall on Feb 28 in non-leap years.
    const leap = (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
    return new Date(yr, m - 1, m === 2 && d === 29 && !leap ? 28 : d);
  };
  let date = make(year);
  if (date < today) date = make(year + 1);
  const days = Math.round((date.getTime() - today.getTime()) / MS_DAY);
  const { y } = parseYmd(dob);
  return { date, days, turning: date.getFullYear() - y };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function formatDate(value: string, withYear = true) {
  if (!isFullDate(value)) return yearOf(value) ? (withYear ? `${yearOf(value)} (year only)` : "—") : "Not known";
  const { y, m, d } = parseYmd(value);
  return withYear ? `${d} ${MONTHS[m - 1]} ${y}` : `${d} ${MONTHS[m - 1]}`;
}

export function weekday(value: string) {
  if (!isFullDate(value)) return "";
  const { y, m, d } = parseYmd(value);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "long" });
}

export function countdownLabel(days: number) {
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 7) return `In ${days} days`;
  if (days < 14) return "Next week";
  return `In ${days} days`;
}

export function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
