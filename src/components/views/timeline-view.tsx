"use client";

import { Baby, Feather, Heart } from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { branchColor } from "@/lib/colors";
import { formatDate, yearOf } from "@/lib/dates";
import { parentsOf, spousesOf } from "@/lib/family";
import type { Person } from "@/lib/types";
import { useFamily } from "@/store/family-store";
import { useUi } from "@/store/ui-store";
import { Avatar } from "../person/avatar";
import { Chip, PageHeader } from "../ui/primitives";

type Event = { date: string; kind: "birth" | "passing"; person: Person };

export function TimelineView() {
  const index = useFamily();
  const openPerson = useUi((s) => s.openPerson);
  const [branch, setBranch] = useState("all");
  const [showPassings, setShowPassings] = useState(true);
  const [onlyBlood, setOnlyBlood] = useState(false);

  const decades = useMemo(() => {
    const events: Event[] = [];
    for (const p of index.people) {
      if (branch !== "all" && index.branchOf.get(p.id) !== branch) continue;
      if (onlyBlood && index.isBlood.get(p.id) === false) continue;
      if (yearOf(p.dob)) events.push({ date: p.dob, kind: "birth", person: p });
      if (yearOf(p.dod) && showPassings) events.push({ date: p.dod!, kind: "passing", person: p });
    }
    events.sort((a, b) => a.date.localeCompare(b.date));
    const map = new Map<number, Event[]>();
    for (const e of events) {
      const d = Math.floor(Number(e.date.slice(0, 4)) / 10) * 10;
      map.set(d, [...(map.get(d) ?? []), e]);
    }
    return [...map.entries()];
  }, [index, branch, showPassings, onlyBlood]);

  return (
    <div>
      <PageHeader
        eyebrow="Through the years"
        title="Family timeline"
        subtitle="Every birth (and every goodbye), decade by decade."
        actions={
          <>
            <select value={branch} onChange={(e) => setBranch(e.target.value)} className="h-11 rounded-xl border border-line bg-surface px-3 text-sm" aria-label="Branch">
              <option value="all">All branches</option>
              {index.branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}&apos;s branch</option>
              ))}
            </select>
            <Chip active={onlyBlood} onClick={() => setOnlyBlood((v) => !v)}>By birth only</Chip>
            <Chip active={showPassings} onClick={() => setShowPassings((v) => !v)}>🕊 Passings</Chip>
          </>
        }
      />
      <div className="relative">
        <div className="absolute bottom-0 left-[19px] top-0 w-0.5 bg-gradient-to-b from-gold via-accent to-transparent sm:left-1/2 sm:-translate-x-1/2" />
        {decades.map(([decade, events]) => (
          <section key={decade} className="relative mb-10">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-40px" }}
              className="sticky top-2 z-10 mb-4 flex sm:justify-center"
            >
              <span className="rounded-full border border-line bg-surface px-4 py-1.5 font-display text-lg font-semibold shadow-card">
                {decade}s <span className="ml-1 text-sm font-normal text-muted">{events.filter((e) => e.kind === "birth").length} born</span>
              </span>
            </motion.div>
            <div className="grid gap-3">
              {events.map((e, i) => {
                const left = i % 2 === 0;
                const color = branchColor(index, e.person.id);
                const { father } = parentsOf(index, e.person);
                const spouse = spousesOf(index, e.person)[0];
                return (
                  <motion.div
                    key={`${e.kind}-${e.person.id}`}
                    initial={{ opacity: 0, x: left ? -30 : 30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-30px" }}
                    transition={{ type: "spring", stiffness: 200, damping: 24 }}
                    className={`relative flex pl-12 sm:w-1/2 sm:pl-0 ${left ? "sm:pr-10" : "sm:ml-auto sm:pl-10"}`}
                  >
                    <span
                      className={`absolute left-[11px] top-5 flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 border-surface ${left ? "sm:left-auto sm:-right-[9px]" : "sm:-left-[9px]"}`}
                      style={{ background: e.kind === "birth" ? color : "var(--muted)" }}
                    />
                    <button onClick={() => openPerson(e.person.id)} className="card flex w-full items-center gap-3 p-3 text-left transition hover:-translate-y-0.5">
                      <Avatar person={e.person} size={42} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-xs text-muted">
                          {e.kind === "birth" ? <Baby size={13} /> : <Feather size={13} />}
                          {formatDate(e.date)} · {e.kind === "birth" ? "Born" : "Passed away"}
                        </span>
                        <span className="block truncate font-semibold">{e.person.name}</span>
                        <span className="block truncate text-xs text-muted">
                          {index.isBlood.get(e.person.id) === false && spouse ? (
                            <span className="inline-flex items-center gap-1"><Heart size={11} /> married {spouse.name}</span>
                          ) : father ? (
                            `${e.person.gender === "male" ? "Son" : "Daughter"} of ${father.name}`
                          ) : (
                            e.person.house
                          )}
                        </span>
                      </span>
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
