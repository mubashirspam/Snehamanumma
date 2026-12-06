import type { Person } from "./types";

/** Common designations offered in the picker; anything else can be typed in. */
export const DESIGNATIONS = [
  "Doctor",
  "Dentist",
  "Nurse",
  "Pharmacist",
  "Engineer",
  "Software engineer",
  "Teacher",
  "Professor",
  "Madrasa teacher",
  "Imam / Usthad",
  "Lawyer",
  "Accountant",
  "Banker",
  "Government employee",
  "Police",
  "Army",
  "Business",
  "Shop owner",
  "Contractor",
  "Electrician",
  "Mechanic",
  "Driver",
  "Farmer",
  "Working abroad (Gulf)",
  "Student",
  "Homemaker",
  "Retired",
] as const;

/** Presets plus every designation already used in the family, most used first. */
export function designationOptions(people: Person[]) {
  const counts = new Map<string, { label: string; count: number }>();
  for (const label of DESIGNATIONS) counts.set(label.toLowerCase(), { label, count: 0 });
  for (const p of people) {
    const label = p.occupation?.trim();
    if (!label) continue;
    const key = label.toLowerCase();
    const hit = counts.get(key);
    counts.set(key, { label: hit?.label ?? label, count: (hit?.count ?? 0) + 1 });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}
