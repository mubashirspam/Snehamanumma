import { createRandom } from "./random";
import type { Gender, Person } from "./types";

/**
 * Deterministic demo family: Uppa & Ummamma, their 12 children with spouses,
 * and three more generations below (five generations in total).
 * Reference date is fixed so the data never changes between loads.
 */
const REF_YEAR = 2026;
const REF_MONTH = 11; // up to and including November 2026

const MALE_NAMES = [
  "Muhammed", "Abdul Rahman", "Ibrahim", "Ismail", "Yusuf", "Hamza", "Ashraf", "Basheer",
  "Faisal", "Nizar", "Rashid", "Anwar", "Salim", "Shameer", "Shihab", "Jaleel", "Riyas",
  "Nishad", "Sameer", "Shafi", "Arshad", "Fahad", "Adil", "Ameen", "Irfan", "Junaid",
  "Mubarak", "Naseer", "Rafeeq", "Sadiq", "Thoufeeq", "Zubair", "Haris", "Afsal", "Jabir",
  "Shanavas", "Muneer", "Siraj", "Noushad", "Anas", "Hisham", "Navas", "Shabeer", "Asif",
  "Fazil", "Rameez", "Safwan", "Aslam", "Ajmal", "Shahid", "Sinan", "Rizwan", "Nihal",
  "Fayiz", "Hadi", "Midhlaj", "Shaheen", "Raihan", "Aman", "Fardeen",
];
const MALE_YOUNG = [
  "Ayaan", "Rayan", "Zayan", "Ehan", "Aariz", "Ibaan", "Azlan", "Rehan", "Zidan", "Haadi",
  "Ayan", "Arham", "Mehran", "Izaan", "Zeyan", "Rafan", "Eshan", "Aydin", "Hamdan", "Rizan",
  "Nuhaan", "Ammar", "Zakwan", "Sahal", "Muaz", "Yahya", "Saad", "Hayan", "Imran", "Faiz",
];
const FEMALE_NAMES = [
  "Fathima", "Aysha", "Khadeeja", "Zainaba", "Mariyam", "Safiya", "Ruksana", "Shabna",
  "Sajna", "Jasmine", "Haseena", "Sumayya", "Nasreena", "Shahana", "Rasheeda", "Sabira",
  "Shameema", "Raihanath", "Suhara", "Jameela", "Naseema", "Sabitha", "Ramla", "Shereena",
  "Asma", "Muhsina", "Thasni", "Fousiya", "Shabnam", "Nadira", "Rinsha", "Shibila",
  "Fasna", "Jumana", "Nashwa", "Hiba", "Hana", "Nida", "Fida", "Shifa", "Lubna", "Nafla",
  "Dilsha", "Ansila", "Sana", "Liyana", "Najma", "Rahma", "Afra", "Hanan",
];
const FEMALE_YOUNG = [
  "Ayra", "Inaya", "Zara", "Mehrin", "Amna", "Eshal", "Alina", "Zoya", "Haniya", "Anaya",
  "Mishal", "Izza", "Aleena", "Hoorain", "Maryam", "Zainab", "Ilma", "Dua", "Noor", "Ayat",
  "Rida", "Minha", "Fiza", "Sidra", "Aafiya", "Inshira", "Naira", "Huda", "Rayya", "Lamiya",
];
const HOUSES = [
  "Puthiyaveettil", "Kunnath", "Valiyakath", "Thekkeppurath", "Cheruvalappil", "Kizhakkethil",
  "Padinjarethil", "Manjakkulam", "Parambil", "Karuvanthodi", "Melethil", "Chalil",
  "Kottakkal", "Ottayil", "Pullat", "Moochikkal", "Vadakkayil", "Kallingal",
];
const PLACES = [
  "Kozhikode", "Malappuram", "Kannur", "Thrissur", "Kochi", "Tirur", "Vadakara", "Manjeri",
  "Perinthalmanna", "Thalassery", "Bengaluru", "Chennai", "Dubai", "Abu Dhabi", "Sharjah",
  "Doha", "Riyadh", "Jeddah", "Muscat", "Kuwait City", "London", "Toronto",
];
const JOBS_M = [
  "Business", "Civil Engineer", "Software Engineer", "Doctor", "Pharmacist", "Accountant",
  "Teacher", "Sales Manager", "Banker", "Architect", "Advocate", "Contractor", "Lecturer",
  "Mechanical Engineer", "Entrepreneur", "Chartered Accountant", "Government Officer",
  "Textile Business", "Travel Agency", "Electrical Engineer",
];
const JOBS_F = [
  "Teacher", "Doctor", "Homemaker", "Pharmacist", "Software Engineer", "Nurse", "Lecturer",
  "Homemaker", "Architect", "Designer", "Banker", "Dentist", "Homemaker", "Accountant",
  "Physiotherapist", "Entrepreneur",
];
const COURSES = ["B.Tech", "MBBS", "B.Com", "BBA", "B.Sc Nursing", "BA English", "B.Arch", "BDS", "LLB", "B.Pharm"];
const BIOS = [
  "Loves evening tea with the whole family on the veranda.",
  "Known for the best biriyani at every family get-together.",
  "Enjoys gardening and growing curry leaves and jasmine.",
  "Football fan; never misses a Kerala Blasters match.",
  "Always the first to call on birthdays.",
  "Keeps the old family photo albums safe.",
  "Loves travelling and collecting stories.",
  "Teaches the little ones Quran every evening.",
  "The family's go-to person for advice.",
  "Enjoys reading, calligraphy and long walks.",
  "Cricket on Fridays with the cousins.",
  "Makes the sweetest unniyappam for Eid.",
  "Organises the yearly family reunion.",
  "Loves painting and handmade crafts.",
  "Happiest at the beach with the kids.",
];

type Draft = Person & { _year: number };

export function createDemoFamily(): Person[] {
  const r = createRandom(20261206);
  const people: Draft[] = [];
  const used = new Set<string>();
  let counter = 0;

  const nextId = () => `p${String(++counter).padStart(3, "0")}`;

  const uniqueName = (gender: Gender, birthYear: number) => {
    const young = birthYear >= 2005;
    const pool = gender === "male" ? (young ? MALE_YOUNG : MALE_NAMES) : young ? FEMALE_YOUNG : FEMALE_NAMES;
    for (let i = 0; i < 40; i++) {
      const name = r.pick(pool);
      if (!used.has(name)) {
        used.add(name);
        return name;
      }
    }
    for (let i = 0; i < 200; i++) {
      const name =
        gender === "male"
          ? `${r.pick(young ? MALE_YOUNG : ["Muhammed", "Abdul", "Mohammed"])} ${r.pick(MALE_NAMES)}`
          : `${r.pick(pool)} ${r.pick(["Fathima", "Mariyam", "Nasrin", "Sherin", "Hiba"])}`;
      if (!used.has(name)) {
        used.add(name);
        return name;
      }
    }
    return `${r.pick(pool)} ${counter}`;
  };

  const date = (year: number) => {
    const month = year === REF_YEAR ? r.int(1, REF_MONTH) : r.int(1, 12);
    const day = r.int(1, 28);
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };

  const occupation = (gender: Gender, year: number, dead: boolean) => {
    const age = REF_YEAR - year;
    if (age < 3) return "Little one";
    if (age < 5) return "Kindergarten";
    if (age < 18) return `Student · Class ${Math.min(12, age - 5)}`;
    if (age < 23) return `${r.pick(COURSES)} student`;
    const job = r.pick(gender === "male" ? JOBS_M : JOBS_F);
    if (age >= 62 && !dead && job !== "Homemaker") return `Retired ${job}`;
    return job;
  };

  const phone = () => `+91 9${r.int(4, 9)}${r.int(100, 999)} ${r.int(10000, 99999)}`;

  const make = (
    gender: Gender,
    year: number,
    extra: Partial<Person> & { name?: string; house: string },
  ): Draft => {
    const age = REF_YEAR - year;
    let dod: string | null = null;
    if (age > 66 && r.chance(Math.min(0.85, (age - 62) / 22))) {
      const deathYear = r.int(Math.max(year + 60, 2001), 2025);
      dod = date(deathYear);
    }
    const p: Draft = {
      id: nextId(),
      name: extra.name ?? uniqueName(gender, year),
      gender,
      dob: date(year),
      dod,
      photo: null,
      house: extra.house,
      occupation: occupation(gender, year, !!dod),
      location: age < 18 ? undefined : r.pick(PLACES),
      phone: age >= 16 && !dod ? phone() : undefined,
      bio: r.chance(0.75) ? r.pick(BIOS) : undefined,
      fatherId: extra.fatherId ?? null,
      motherId: extra.motherId ?? null,
      spouseIds: [],
      _year: year,
    };
    if (extra.name) used.add(extra.name);
    if (extra.dod !== undefined) p.dod = extra.dod;
    if (extra.occupation) p.occupation = extra.occupation;
    if (extra.location) p.location = extra.location;
    if (extra.bio) p.bio = extra.bio;
    people.push(p);
    return p;
  };

  const marry = (a: Draft, b: Draft) => {
    a.spouseIds.push(b.id);
    b.spouseIds.push(a.id);
  };

  const children = (father: Draft, mother: Draft, count: number, firstYear: number, house: string) => {
    const kids: Draft[] = [];
    let year = firstYear;
    for (let i = 0; i < count; i++) {
      if (year > REF_YEAR) break;
      const gender: Gender = r.chance(0.5) ? "male" : "female";
      kids.push(make(gender, year, { house, fatherId: father.id, motherId: mother.id }));
      year += r.int(2, 4);
    }
    return kids;
  };

  /** Marry a blood member to someone from another house and add their children. */
  const growFamily = (member: Draft, generation: number) => {
    if (generation >= 5) return;
    const age = REF_YEAR - member._year;
    const minAge = member.gender === "male" ? 25 : 21;
    if (age < minAge || !r.chance(generation <= 3 ? 0.97 : 0.9)) return;

    const spouseGender: Gender = member.gender === "male" ? "female" : "male";
    const spouseYear =
      member.gender === "male" ? member._year + r.int(3, 7) : member._year - r.int(3, 7);
    const spouseHouse = r.pick(HOUSES.filter((h) => h !== member.house));
    const spouse = make(spouseGender, spouseYear, { house: spouseHouse });
    marry(member, spouse);

    const father = member.gender === "male" ? member : spouse;
    const mother = member.gender === "female" ? member : spouse;
    const motherAgeAtFirst = generation <= 3 ? r.int(19, 22) : r.int(20, 24);
    const firstYear = mother._year + motherAgeAtFirst;
    if (firstYear > REF_YEAR) return;

    const kidCount = generation === 2 ? r.int(3, 5) : generation === 3 ? r.int(2, 5) : r.int(1, 3);
    const kids = children(father, mother, kidCount, firstYear, father.house ?? spouseHouse);
    for (const kid of kids) growFamily(kid, generation + 1);
  };

  // Generation 1 — Uppa & Ummamma
  const uppa = make("male", 1926, {
    name: "Haji Muhammed Kutty",
    house: "Snehamanumma",
    dod: "2009-11-02",
    occupation: "Farmer & Merchant",
    location: "Kozhikode",
    bio: "Founder of the Snehamanumma family. Built the old tharavad with his own hands.",
  });
  uppa.dob = "1926-03-14";
  const ummamma = make("female", 1933, {
    name: "Fathima Beevi",
    house: "Kunnath",
    dod: null,
    occupation: "Homemaker",
    location: "Kozhikode",
    bio: "The heart of the family. Every Eid still starts at her home.",
  });
  ummamma.dob = "1933-07-21";
  ummamma.phone = "+91 94470 12345";
  marry(uppa, ummamma);

  // Generation 2 — twelve children
  const twelve: { name: string; gender: Gender }[] = [
    { name: "Abdul Rahman", gender: "male" },
    { name: "Khadeeja", gender: "female" },
    { name: "Moosa", gender: "male" },
    { name: "Ibrahim Kutty", gender: "male" },
    { name: "Aysha", gender: "female" },
    { name: "Abdul Kader", gender: "male" },
    { name: "Zainaba", gender: "female" },
    { name: "Hamza", gender: "male" },
    { name: "Safiya", gender: "female" },
    { name: "Ashraf", gender: "male" },
    { name: "Ruksana", gender: "female" },
    { name: "Basheer", gender: "male" },
  ];
  let year = 1951;
  for (const child of twelve) {
    const kid = make(child.gender, year, {
      name: child.name,
      house: "Snehamanumma",
      fatherId: uppa.id,
      motherId: ummamma.id,
    });
    growFamily(kid, 2);
    year += r.int(1, 3);
  }

  // Guarantee a fifth generation exists: give the eldest childless gen-4 couple a baby.
  const generationOf = new Map<string, number>([[uppa.id, 1]]);
  const order = [...people].sort((a, b) => a._year - b._year);
  for (const p of order) {
    const parent = p.fatherId ?? p.motherId;
    if (parent && generationOf.has(parent)) generationOf.set(p.id, generationOf.get(parent)! + 1);
  }
  const hasGen5 = people.some((p) => generationOf.get(p.id) === 5);
  if (!hasGen5) {
    const gen4 = people
      .filter((p) => generationOf.get(p.id) === 4 && p.spouseIds.length > 0)
      .sort((a, b) => a._year - b._year)[0];
    if (gen4) {
      const spouse = people.find((p) => p.id === gen4.spouseIds[0])!;
      const father = gen4.gender === "male" ? gen4 : spouse;
      const mother = gen4.gender === "female" ? gen4 : spouse;
      children(father, mother, 1, Math.min(REF_YEAR, mother._year + 24), father.house ?? "");
    }
  }

  return people.map(({ _year, ...p }) => {
    void _year;
    return p;
  });
}
