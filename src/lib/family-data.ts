import type { Person } from "./types";

/**
 * The real Snehamanumma family — the app's starting data.
 * Dates: "YYYY-MM-DD", "YYYY" when only the year is known, "" when unknown.
 * `dod: "?"` means late, date of passing not known.
 * Bump DATA_VERSION whenever people are added or changed here, so browsers
 * that already have an older copy saved pick up the new data.
 */
export const FAMILY_NAME = "Snehamanumma";
export const DATA_VERSION = 4;

// Children of Soopi Haji & Ayisha, in the order given (eldest first, birth dates not known yet),
// each with their husband / wife. Children keep the Eenthan house name.
const CHILDREN: [child: string, gender: "male" | "female", spouse: string][] = [
  ["Biyyathu", "female", "Ibrahim"],
  ["Mammutty", "male", "Pathootti"],
  ["Usman", "male", "Suhara"],
  ["Asiya", "female", "Moidu"],
  ["Nasar", "male", "Rahmath"],
  ["Naseema", "female", "Usman"],
  ["Ramla", "female", "Nasar"],
  ["Rukya", "female", "Nasar"],
  ["Saina", "female", "Nasar"],
  ["Rafeeque", "male", "Rafna"],
  ["Jumaila", "female", "Noorudheen Faizy"],
  ["Ali", "male", "Pathooty"], // position in the birth order not confirmed yet
];

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function generation2(): Person[] {
  return CHILDREN.flatMap(([child, gender, spouse], i) => {
    const n = String(i + 1).padStart(2, "0");
    const childId = `c${n}-${slug(child)}`;
    const spouseId = `c${n}s-${slug(spouse)}`;
    return [
      {
        id: childId,
        name: child,
        gender,
        dob: "",
        house: "Eenthan",
        fatherId: "soopi-haji",
        motherId: "ayisha",
        spouseIds: [spouseId],
      },
      {
        id: spouseId,
        name: spouse,
        gender: gender === "male" ? "female" : "male",
        dob: "",
        spouseIds: [childId],
      },
    ];
  });
}

const PEOPLE: Person[] = [
  // ── Generation 1 ─────────────────────────────────────────────
  {
    id: "soopi-haji",
    name: "Soopi Haji",
    gender: "male",
    dob: "",
    dod: "?",
    house: "Eenthan",
    spouseIds: ["ayisha"],
  },
  {
    id: "ayisha",
    name: "Ayisha",
    gender: "female",
    dob: "1956", // age 70 in 2026; exact date not known
    house: "Chooryan",
    spouseIds: ["soopi-haji"],
  },

  // ── Generation 2 ─────────────────────────────────────────────
  ...generation2(),
];

export function createFamily(): Person[] {
  return structuredClone(PEOPLE);
}
