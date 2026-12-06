"use client";

import { ArrowUpDown, Briefcase, Cake, LayoutGrid, MapPin, Mars, Rows3, Search, Table2, Users, Venus, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { BRANCH_COLORS, branchColor } from "@/lib/colors";
import { ageLabel, ageOf, compareDates, countdownLabel, formatDate, nextBirthday, yearOf } from "@/lib/dates";
import { parentsOf, spousesOf } from "@/lib/family";
import { designationOptions } from "@/lib/designations";
import type { Person } from "@/lib/types";
import { useFamily } from "@/store/family-store";
import { useUi } from "@/store/ui-store";
import { Avatar } from "../person/avatar";
import { Chip, Empty, PageHeader, Segmented, cn } from "../ui/primitives";

type View = "grid" | "table" | "generations";
type Sort = "name" | "eldest" | "youngest" | "birthday" | "generation";

export function MembersView() {
  const index = useFamily();
  const openPerson = useUi((s) => s.openPerson);
  const [view, setView] = useState<View>("grid");
  const [q, setQ] = useState("");
  const [gens, setGens] = useState<number[]>([]);
  const [gender, setGender] = useState<"all" | "male" | "female">("all");
  const [status, setStatus] = useState<"all" | "living" | "late">("all");
  const [branch, setBranch] = useState("all");
  const [designation, setDesignation] = useState("all");
  const [blood, setBlood] = useState<"all" | "blood" | "inlaw">("all");
  const [sort, setSort] = useState<Sort>("generation");

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    const filtered = index.people.filter((p) => {
      if (query && ![p.name, p.house, p.location, p.occupation].some((v) => v?.toLowerCase().includes(query))) return false;
      if (gens.length && !gens.includes(index.generation.get(p.id) ?? 0)) return false;
      if (gender !== "all" && p.gender !== gender) return false;
      if (status === "living" && p.dod) return false;
      if (status === "late" && !p.dod) return false;
      if (branch !== "all" && index.branchOf.get(p.id) !== branch) return false;
      if (designation !== "all" && (p.occupation?.trim().toLowerCase() ?? "") !== designation) return false;
      if (blood === "blood" && index.isBlood.get(p.id) === false) return false;
      if (blood === "inlaw" && index.isBlood.get(p.id) !== false) return false;
      return true;
    });
    const cmp: Record<Sort, (a: Person, b: Person) => number> = {
      name: (a, b) => a.name.localeCompare(b.name),
      eldest: (a, b) => compareDates(a.dob, b.dob),
      youngest: (a, b) => compareDates(b.dob, a.dob) || (yearOf(a.dob) ? 0 : 1) - (yearOf(b.dob) ? 0 : 1),
      birthday: (a, b) => (a.dod ? 1 : 0) - (b.dod ? 1 : 0) || (nextBirthday(a.dob)?.days ?? 999) - (nextBirthday(b.dob)?.days ?? 999),
      generation: (a, b) => (index.generation.get(a.id) ?? 9) - (index.generation.get(b.id) ?? 9) || compareDates(a.dob, b.dob),
    };
    return filtered.sort(cmp[sort]);
  }, [index, q, gens, gender, status, branch, designation, blood, sort]);

  const activeFilters = (q ? 1 : 0) + gens.length + (gender !== "all" ? 1 : 0) + (status !== "all" ? 1 : 0) + (branch !== "all" ? 1 : 0) + (designation !== "all" ? 1 : 0) + (blood !== "all" ? 1 : 0);
  const reset = () => {
    setQ("");
    setGens([]);
    setGender("all");
    setStatus("all");
    setBranch("all");
    setDesignation("all");
    setBlood("all");
  };

  const usedDesignations = useMemo(() => designationOptions(index.people).filter((d) => d.count > 0), [index.people]);

  const grouped = useMemo(() => {
    const m = new Map<number, Person[]>();
    for (const p of list) {
      const g = index.generation.get(p.id) ?? 0;
      m.set(g, [...(m.get(g) ?? []), p]);
    }
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [list, index]);

  return (
    <div>
      <PageHeader
        eyebrow="Directory"
        title="Family members"
        subtitle={`${list.length} of ${index.people.length} people`}
        actions={
          <Segmented
            layoutId="members-view"
            value={view}
            onChange={setView}
            options={[
              { value: "grid", label: <><LayoutGrid size={16} /> <span className="hidden sm:inline">Cards</span></> },
              { value: "table", label: <><Table2 size={16} /> <span className="hidden sm:inline">Table</span></> },
              { value: "generations", label: <><Rows3 size={16} /> <span className="hidden sm:inline">By generation</span></> },
            ]}
          />
        }
      />

      {/* Filters */}
      <div className="card mb-6 grid gap-3 p-4">
        <div className="flex flex-wrap gap-2">
          <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-surface px-3 focus-within:border-accent sm:max-w-sm">
            <Search size={17} className="text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, house, place, job…" className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none" />
            {q && (
              <button onClick={() => setQ("")} aria-label="Clear search">
                <X size={15} />
              </button>
            )}
          </label>
          <select value={branch} onChange={(e) => setBranch(e.target.value)} className="h-11 rounded-xl border border-line bg-surface px-3 text-sm" aria-label="Branch">
            <option value="all">All branches</option>
            {index.branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}&apos;s branch</option>
            ))}
          </select>
          <select value={designation} onChange={(e) => setDesignation(e.target.value)} className="h-11 rounded-xl border border-line bg-surface px-3 text-sm" aria-label="Designation">
            <option value="all">All designations</option>
            {usedDesignations.map((d) => (
              <option key={d.label} value={d.label.toLowerCase()}>{d.label} ({d.count})</option>
            ))}
            {usedDesignations.length === 0 && <option disabled>None added yet</option>}
          </select>
          <label className="flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm">
            <ArrowUpDown size={15} className="text-muted" />
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="bg-transparent outline-none" aria-label="Sort">
              <option value="generation">Generation</option>
              <option value="name">Name A–Z</option>
              <option value="eldest">Eldest first</option>
              <option value="youngest">Youngest first</option>
              <option value="birthday">Next birthday</option>
            </select>
          </label>
          {activeFilters > 0 && (
            <button onClick={reset} className="h-11 rounded-xl px-3 text-sm text-accent hover:bg-accent-soft">
              Clear {activeFilters} filter{activeFilters > 1 ? "s" : ""}
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({ length: index.maxGeneration }, (_, i) => i + 1).map((g) => (
            <Chip key={g} active={gens.includes(g)} onClick={() => setGens((s) => (s.includes(g) ? s.filter((x) => x !== g) : [...s, g]))}>
              Gen {g}
            </Chip>
          ))}
          <span className="mx-1 h-6 w-px bg-line" />
          <Chip active={gender === "male"} onClick={() => setGender(gender === "male" ? "all" : "male")}>
            <Mars size={14} /> Male
          </Chip>
          <Chip active={gender === "female"} onClick={() => setGender(gender === "female" ? "all" : "female")}>
            <Venus size={14} /> Female
          </Chip>
          <span className="mx-1 h-6 w-px bg-line" />
          <Chip active={status === "living"} onClick={() => setStatus(status === "living" ? "all" : "living")}>Living</Chip>
          <Chip active={status === "late"} onClick={() => setStatus(status === "late" ? "all" : "late")}>🕊 Late</Chip>
          <span className="mx-1 h-6 w-px bg-line" />
          <Chip active={blood === "blood"} onClick={() => setBlood(blood === "blood" ? "all" : "blood")}>By birth</Chip>
          <Chip active={blood === "inlaw"} onClick={() => setBlood(blood === "inlaw" ? "all" : "inlaw")}>Married in</Chip>
        </div>
      </div>

      {list.length === 0 ? (
        <Empty icon={<Users size={32} />} title="No one matches these filters" hint="Try clearing a filter or searching another name." />
      ) : view === "table" ? (
        <MembersTable list={list} />
      ) : view === "generations" ? (
        <div className="grid gap-8">
          {grouped.map(([g, people]) => (
            <section key={g}>
              <h2 className="mb-3 flex items-center gap-3 font-display text-xl font-semibold">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-soft text-sm text-gold">G{g}</span>
                Generation {g}
                <span className="text-sm font-normal text-muted">{people.length} people</span>
              </h2>
              <div className="scroll-thin flex snap-x gap-3 overflow-x-auto pb-3">
                {people.map((p) => (
                  <div key={p.id} className="w-64 shrink-0 snap-start">
                    <MemberCard p={p} onOpen={() => openPerson(p.id)} />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <motion.div layout className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {list.slice(0, 400).map((p, i) => (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1, transition: { delay: Math.min(i, 24) * 0.02 } }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <MemberCard p={p} onOpen={() => openPerson(p.id)} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}

function MemberCard({ p, onOpen }: { p: Person; onOpen: () => void }) {
  const index = useFamily();
  const color = branchColor(index, p.id);
  const spouse = spousesOf(index, p)[0];
  const { father, mother } = parentsOf(index, p);
  const b = nextBirthday(p.dob);
  const male = p.gender === "male";
  return (
    <button
      onClick={onOpen}
      className={cn("card group relative flex h-full w-full flex-col overflow-hidden p-4 text-left transition hover:-translate-y-1 hover:shadow-xl", p.dod && "bg-surface-2")}
    >
      <span className="absolute inset-x-0 top-0 h-1" style={{ background: color }} />
      <div className="flex items-center gap-3">
        <Avatar person={p} size={52} />
        <div className="min-w-0">
          <div className="truncate font-semibold group-hover:text-accent">
            {p.dod && <span className="font-normal text-muted">Late </span>}
            {p.name}
          </div>
          <div className="truncate text-xs text-muted">
            {father ?? mother ? `${male ? "S/o" : "D/o"} ${(father ?? mother)!.name}` : p.house ? `${p.house} family` : "—"}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
        <span className="rounded-md bg-gold-soft px-1.5 py-0.5 font-semibold text-gold">G{index.generation.get(p.id) ?? "–"}</span>
        <span className="rounded-md bg-surface-2 px-1.5 py-0.5">{ageLabel(p.dob, p.dod)}</span>
        <span className="rounded-md bg-surface-2 px-1.5 py-0.5">{formatDate(p.dob)}</span>
      </div>
      <div className="mt-3 grid gap-1 text-xs text-muted">
        {spouse && <span className="truncate">♥ {male ? "Wife" : "Husband"}: {spouse.name}</span>}
        {p.occupation && (
          <span className="flex items-center gap-1 truncate">
            <Briefcase size={12} /> {p.occupation}
          </span>
        )}
        {p.location && (
          <span className="flex items-center gap-1 truncate">
            <MapPin size={12} /> {p.location}
          </span>
        )}
      </div>
      {!p.dod && b && b.days <= 30 && (
        <span className="mt-3 inline-flex w-fit items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold">
          <Cake size={12} /> {b.days === 0 ? "Birthday today!" : countdownLabel(b.days)}
        </span>
      )}
    </button>
  );
}

function MembersTable({ list }: { list: Person[] }) {
  const index = useFamily();
  const openPerson = useUi((s) => s.openPerson);
  return (
    <div className="card scroll-thin overflow-x-auto">
      <table className="w-full min-w-[860px] text-sm">
        <thead className="sticky top-0 bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="px-4 py-3">Name</th>
            <th className="px-3 py-3">Gen</th>
            <th className="px-3 py-3">Born</th>
            <th className="px-3 py-3">Age</th>
            <th className="px-3 py-3">Next birthday</th>
            <th className="px-3 py-3">Father / Husband</th>
            <th className="px-3 py-3">Branch</th>
            <th className="px-3 py-3">Lives in</th>
          </tr>
        </thead>
        <tbody>
          {list.map((p) => {
            const { father } = parentsOf(index, p);
            const spouse = spousesOf(index, p)[0];
            const b = nextBirthday(p.dob);
            const branchId = index.branchOf.get(p.id);
            const bi = index.branches.findIndex((x) => x.id === branchId);
            return (
              <tr key={p.id} onClick={() => openPerson(p.id)} className="cursor-pointer border-t border-line transition hover:bg-surface-2">
                <td className="px-4 py-2.5">
                  <span className="flex items-center gap-2.5">
                    <Avatar person={p} size={32} />
                    <span className="font-medium">
                      {p.name}
                      {p.dod && <span className="ml-1 text-xs text-muted">(Late)</span>}
                    </span>
                  </span>
                </td>
                <td className="px-3">{index.generation.get(p.id) ?? "–"}</td>
                <td className="px-3 tabular-nums">{formatDate(p.dob)}</td>
                <td className="px-3 tabular-nums">{ageLabel(p.dob, p.dod)}</td>
                <td className="px-3">{p.dod || !b ? "—" : `${formatDate(p.dob, false)} · ${countdownLabel(b.days)}`}</td>
                <td className="px-3 text-muted">{p.gender === "female" && spouse ? `W/o ${spouse.name}` : father ? `${p.gender === "male" ? "S/o" : "D/o"} ${father.name}` : spouse ? `H/o ${spouse.name}` : "—"}</td>
                <td className="px-3">
                  {bi >= 0 ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: BRANCH_COLORS[bi % BRANCH_COLORS.length] }} />
                      {index.branches[bi].name}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-3 text-muted">{p.location ?? "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="px-4 py-3 text-xs text-muted">Ages are in years{list.some((p) => ageOf(p.dob) === 0) ? "; babies show weeks or months" : ""}.</p>
    </div>
  );
}
