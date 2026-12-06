"use client";

import confetti from "canvas-confetti";
import { CalendarDays, ChevronLeft, ChevronRight, Gift, List, PartyPopper, Rows3 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { formatDate, isFullDate, MONTH_NAMES, nextBirthday, ordinal, parseYmd, startOfToday, toYmd, weekday } from "@/lib/dates";
import type { Person } from "@/lib/types";
import { useFamily } from "@/store/family-store";
import { useUi } from "@/store/ui-store";
import { Avatar } from "../person/avatar";
import { Chip, Empty, PageHeader, Segmented, cn } from "../ui/primitives";

type Tab = "upcoming" | "calendar" | "year";

export function BirthdaysView() {
  const index = useFamily();
  const openPerson = useUi((s) => s.openPerson);
  const [tab, setTab] = useState<Tab>("upcoming");
  const [includeLate, setIncludeLate] = useState(false);
  const people = useMemo(() => index.people.filter((p) => isFullDate(p.dob) && (includeLate || !p.dod)), [index, includeLate]);
  const withNext = useMemo(() => people.flatMap((p) => { const b = nextBirthday(p.dob); return b ? [{ p, b }] : []; }).sort((a, b) => a.b.days - b.b.days), [people]);
  const today = withNext.filter((x) => x.b.days === 0 && !x.p.dod);

  useEffect(() => {
    if (!today.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => {
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.3 }, colors: ["#0f8a6a", "#b88a2c", "#db2777", "#257de0"] });
    }, 400);
    return () => window.clearTimeout(t);
  }, [today.length]);

  return (
    <div>
      <PageHeader
        eyebrow="Celebrate"
        title="Birthdays"
        subtitle="Never miss a birthday in the family."
        actions={
          <>
            <Chip active={includeLate} onClick={() => setIncludeLate((v) => !v)}>🕊 Remember the late</Chip>
            <Segmented
              layoutId="bday-tab"
              value={tab}
              onChange={setTab}
              options={[
                { value: "upcoming", label: <><List size={16} /> <span className="hidden sm:inline">Upcoming</span></> },
                { value: "calendar", label: <><CalendarDays size={16} /> <span className="hidden sm:inline">Calendar</span></> },
                { value: "year", label: <><Rows3 size={16} /> <span className="hidden sm:inline">Year</span></> },
              ]}
            />
          </>
        }
      />

      {today.length > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative mb-6 overflow-hidden rounded-3xl p-6 text-white shadow-card"
          style={{ background: "linear-gradient(120deg, #b88a2c, #db2777 70%, #7c3aed)" }}
        >
          <PartyPopper className="absolute -right-4 -top-4 h-32 w-32 opacity-20" />
          <div className="text-sm font-medium text-white/85">Today · {formatDate(toYmd(startOfToday()))}</div>
          <h2 className="font-display text-3xl font-semibold">Happy birthday! 🎂</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {today.map(({ p, b }) => (
              <button key={p.id} onClick={() => openPerson(p.id)} className="flex items-center gap-3 rounded-2xl bg-white/15 p-2 pr-4 backdrop-blur transition hover:bg-white/25">
                <Avatar person={p} size={48} />
                <span className="text-left">
                  <span className="block font-semibold">{p.name}</span>
                  <span className="block text-sm text-white/85">turns {ordinal(b.turning)} today</span>
                </span>
              </button>
            ))}
          </div>
        </motion.div>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          {tab === "upcoming" && <Upcoming items={withNext} />}
          {tab === "calendar" && <Calendar people={people} />}
          {tab === "year" && <Year people={people} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Upcoming({ items }: { items: { p: Person; b: NonNullable<ReturnType<typeof nextBirthday>> }[] }) {
  const openPerson = useUi((s) => s.openPerson);
  const groups = [
    { title: "This week", list: items.filter((x) => x.b.days > 0 && x.b.days <= 7) },
    { title: "Next 30 days", list: items.filter((x) => x.b.days > 7 && x.b.days <= 30) },
    { title: "Coming up later", list: items.filter((x) => x.b.days > 30 && x.b.days <= 90) },
  ];
  if (groups.every((g) => !g.list.length)) return <Empty icon={<Gift size={32} />} title="No birthdays in the next 3 months" />;
  return (
    <div className="grid gap-8">
      {groups.map(
        (g) =>
          g.list.length > 0 && (
            <section key={g.title}>
              <h3 className="mb-3 flex items-center gap-2 font-semibold">
                {g.title} <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">{g.list.length}</span>
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {g.list.map(({ p, b }, i) => {
                  const pct = Math.max(4, 100 - (b.days / 90) * 100);
                  return (
                    <motion.button
                      key={p.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i, 12) * 0.03 }}
                      onClick={() => openPerson(p.id)}
                      className="card flex items-center gap-4 p-4 text-left transition hover:-translate-y-1"
                    >
                      <span className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                        <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
                          <circle cx="18" cy="18" r="16" fill="none" stroke="var(--border)" strokeWidth="2.5" />
                          <motion.circle
                            cx="18" cy="18" r="16" fill="none" stroke="var(--gold)" strokeWidth="2.5" strokeLinecap="round"
                            pathLength={100} strokeDasharray="100"
                            initial={{ strokeDashoffset: 100 }} animate={{ strokeDashoffset: 100 - pct }} transition={{ duration: 1, delay: 0.1 }}
                          />
                        </svg>
                        <Avatar person={p} size={48} ring={false} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">
                          {p.dod && <span className="font-normal text-muted">🕊 </span>}
                          {p.name}
                        </span>
                        <span className="block text-sm text-muted">
                          {formatDate(p.dob, false)} · {weekday(`${b.date.getFullYear()}-${p.dob.slice(5)}`)}
                        </span>
                        <span className="block text-xs text-muted">{p.dod ? `Would be ${b.turning}` : `Turns ${ordinal(b.turning)}`}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-display text-2xl font-semibold tabular-nums">{b.days}</span>
                        <span className="block text-[11px] text-muted">{b.days === 1 ? "day" : "days"}</span>
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </section>
          ),
      )}
    </div>
  );
}

function Calendar({ people }: { people: Person[] }) {
  const openPerson = useUi((s) => s.openPerson);
  const today = startOfToday();
  const [cursor, setCursor] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const first = new Date(cursor.y, cursor.m, 1);
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const lead = first.getDay();
  const byDay = new Map<number, Person[]>();
  for (const p of people) {
    const { m, d } = parseYmd(p.dob);
    if (m - 1 !== cursor.m) continue;
    byDay.set(d, [...(byDay.get(d) ?? []), p]);
  }
  const move = (delta: number) =>
    setCursor((c) => {
      const d = new Date(c.y, c.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  return (
    <div className="card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={() => move(-1)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-line hover:bg-surface-2" aria-label="Previous month">
          <ChevronLeft size={18} />
        </button>
        <AnimatePresence mode="wait">
          <motion.h3 key={`${cursor.y}-${cursor.m}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="font-display text-xl font-semibold">
            {MONTH_NAMES[cursor.m]} {cursor.y}
            <span className="ml-2 text-sm font-normal text-muted">{[...byDay.values()].flat().length} birthdays</span>
          </motion.h3>
        </AnimatePresence>
        <button onClick={() => move(1)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-line hover:bg-surface-2" aria-label="Next month">
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="py-2">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: lead }).map((_, i) => (
          <div key={`e${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
          const list = byDay.get(day) ?? [];
          const isToday = day === today.getDate() && cursor.m === today.getMonth() && cursor.y === today.getFullYear();
          return (
            <div
              key={day}
              className={cn(
                "min-h-20 rounded-xl border p-1.5 text-left sm:min-h-24",
                isToday ? "border-accent bg-accent-soft" : list.length ? "border-gold/40 bg-gold-soft/50" : "border-line",
              )}
            >
              <div className={cn("text-xs font-semibold", isToday && "text-accent")}>{day}</div>
              <div className="mt-1 flex flex-wrap gap-0.5">
                {list.slice(0, 4).map((p) => (
                  <button key={p.id} onClick={() => openPerson(p.id)} title={p.name} className="transition hover:scale-110">
                    <Avatar person={p} size={26} ring={false} />
                  </button>
                ))}
                {list.length > 4 && <span className="text-[10px] text-muted">+{list.length - 4}</span>}
              </div>
              {list.length === 1 && <div className="mt-0.5 hidden truncate text-[11px] sm:block">{list[0].name.split(" ")[0]}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Year({ people }: { people: Person[] }) {
  const openPerson = useUi((s) => s.openPerson);
  const months = MONTH_NAMES.map((name, i) => ({
    name,
    list: people.filter((p) => parseYmd(p.dob).m === i + 1).sort((a, b) => parseYmd(a.dob).d - parseYmd(b.dob).d),
  }));
  const current = startOfToday().getMonth();
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {months.map((m, i) => (
        <motion.div
          key={m.name}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.03 }}
          className={cn("card p-4", i === current && "ring-2 ring-accent")}
        >
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">{m.name}</h3>
            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">{m.list.length}</span>
          </div>
          <div className="scroll-thin grid max-h-64 gap-0.5 overflow-y-auto">
            {m.list.map((p) => (
              <button key={p.id} onClick={() => openPerson(p.id)} className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-left text-sm hover:bg-surface-2">
                <span className="w-6 text-right text-xs font-semibold tabular-nums text-muted">{parseYmd(p.dob).d}</span>
                <Avatar person={p} size={24} ring={false} />
                <span className="truncate">{p.name}</span>
              </button>
            ))}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
