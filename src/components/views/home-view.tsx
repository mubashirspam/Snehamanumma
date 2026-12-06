"use client";

import { ArrowRight, Cake, GitFork, HeartHandshake, MapPin, Network, Orbit, Sparkles, Users } from "lucide-react";
import { animate, motion, useInView } from "motion/react";
import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { BRANCH_COLORS } from "@/lib/colors";
import { ageLabel, compareDates, countdownLabel, formatDate, lifespan, nextBirthday, ordinal, yearOf } from "@/lib/dates";
import { spousesOf } from "@/lib/family";
import { useFamily, useFamilyStore } from "@/store/family-store";
import { useUi } from "@/store/ui-store";
import { Avatar } from "../person/avatar";

function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView || !ref.current) return;
    const node = ref.current;
    const controls = animate(0, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (v) => (node.textContent = Math.round(v).toLocaleString("en-IN")),
    });
    return () => controls.stop();
  }, [inView, value]);
  return <span ref={ref}>0</span>;
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 24 } } };

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={item} className={`card p-5 ${className}`}>
      {children}
    </motion.div>
  );
}

function CardTitle({ icon, title, action }: { icon: ReactNode; title: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="flex items-center gap-2 font-semibold">
        <span className="text-accent">{icon}</span> {title}
      </h2>
      {action}
    </div>
  );
}

function BarRow({ label, value, max, color, onClick, sub }: { label: ReactNode; value: number; max: number; color: string; onClick?: () => void; sub?: string }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="group grid w-full grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 rounded-lg py-1 text-left text-sm"
      title={sub ? `${sub}: ${value}` : `${value}`}
    >
      <span className="truncate text-muted group-hover:text-ink">{label}</span>
      <span className="relative h-3 rounded-full bg-surface-2">
        <motion.span
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ background: color, opacity: hover ? 1 : 0.85 }}
          initial={{ width: 0 }}
          whileInView={{ width: `${Math.max((value / max) * 100, 2)}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
      </span>
      <span className="text-right font-semibold tabular-nums">{value}</span>
    </button>
  );
}

export function HomeView() {
  const index = useFamily();
  const familyName = useFamilyStore((s) => s.familyName);
  const openPerson = useUi((s) => s.openPerson);
  const root = index.rootId ? index.byId.get(index.rootId) : undefined;
  const rootSpouse = root ? spousesOf(index, root)[0] : undefined;

  const stats = useMemo(() => {
    const living = index.people.filter((p) => !p.dod);
    const places = new Map<string, number>();
    for (const p of living) if (p.location) places.set(p.location, (places.get(p.location) ?? 0) + 1);
    const perGen = new Map<number, number>();
    for (const g of index.generation.values()) perGen.set(g, (perGen.get(g) ?? 0) + 1);
    const male = index.people.filter((p) => p.gender === "male").length;
    const upcoming = living
      .flatMap((p) => {
        const b = nextBirthday(p.dob);
        return b ? [{ p, b }] : [];
      })
      .sort((a, b) => a.b.days - b.b.days)
      .slice(0, 6);
    const branchSizes = index.branches.map((b, i) => {
      const members = index.people.filter((p) => index.branchOf.get(p.id) === b.id).length;
      return { b, members, color: BRANCH_COLORS[i % BRANCH_COLORS.length] };
    });
    const dated = living.filter((p) => yearOf(p.dob));
    const youngest = [...dated].sort((a, b) => compareDates(b.dob, a.dob))[0];
    const eldest = [...dated].sort((a, b) => compareDates(a.dob, b.dob))[0];
    return {
      living: living.length,
      places: [...places.entries()].sort((a, b) => b[1] - a[1]),
      perGen: [...perGen.entries()].sort((a, b) => a[0] - b[0]),
      male,
      female: index.people.length - male,
      upcoming,
      branchSizes,
      youngest,
      eldest,
    };
  }, [index]);

  const maxGen = Math.max(...stats.perGen.map(([, n]) => n), 1);
  const maxBranch = Math.max(...stats.branchSizes.map((b) => b.members), 1);
  const malePct = Math.round((stats.male / Math.max(index.people.length, 1)) * 100);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="grid gap-5">
      {/* Hero */}
      <motion.section
        variants={item}
        className="relative overflow-hidden rounded-[2rem] p-6 text-white shadow-card sm:p-8"
        style={{ background: "linear-gradient(135deg, #0b5c47 0%, #0f8a6a 45%, #b88a2c 120%)" }}
      >
        <svg className="pointer-events-none absolute -right-10 -top-10 h-80 w-80 opacity-15" viewBox="0 0 200 200" aria-hidden>
          <g fill="none" stroke="white" strokeWidth="1.5">
            <circle cx="100" cy="30" r="12" />
            <path d="M100 42v30M100 72c-30 0-50 12-50 30M100 72c30 0 50 12 50 30M50 102v20M150 102v20M100 72v50" />
            <circle cx="50" cy="134" r="10" />
            <circle cx="100" cy="134" r="10" />
            <circle cx="150" cy="134" r="10" />
            <path d="M50 144v14M150 144v14M30 172h40M130 172h40M50 158c-10 0-20 6-20 14M50 158c10 0 20 6 20 14M150 158c-10 0-20 6-20 14M150 158c10 0 20 6 20 14" />
          </g>
        </svg>
        <div className="relative grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
              <Sparkles size={13} /> {index.maxGeneration} generation{index.maxGeneration === 1 ? "" : "s"}{yearOf(root?.dob) ? ` · since ${yearOf(root?.dob)}` : ""}
            </div>
            <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{familyName}</h1>
            <p className="mt-1 font-ml text-lg text-white/85">സ്നേഹത്തോടെ ഒരു കുടുംബം</p>
            <p className="mt-3 max-w-xl text-white/80">
              Every member of our family in one place: birthdays, photos and how everyone is related, from
              Uppa and Ummamma down to the newest little ones.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/tree" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#0b5c47] transition hover:scale-[1.03]">
                <Network size={17} /> Open family tree
              </Link>
              <Link href="/map" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/15 px-4 text-sm font-semibold backdrop-blur transition hover:bg-white/25">
                <Orbit size={17} /> Family map
              </Link>
              <Link href="/relations" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/15 px-4 text-sm font-semibold backdrop-blur transition hover:bg-white/25">
                <HeartHandshake size={17} /> How are we related?
              </Link>
            </div>
          </div>
          {root && (
            <div className="flex items-center justify-center gap-3 rounded-3xl bg-white/10 p-5 backdrop-blur">
              {[root, rootSpouse].filter(Boolean).map((p, i) => (
                <motion.button
                  key={p!.id}
                  onClick={() => openPerson(p!.id)}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.25 + i * 0.12, type: "spring" }}
                  className="flex flex-col items-center text-center"
                >
                  <Avatar person={p!} size={84} />
                  <span className="mt-2 text-sm font-semibold">{p!.name}</span>
                  <span className="text-xs text-white/75">
                    {i === 0 ? "Uppa · ഉപ്പാപ്പ" : "Ummamma · ഉമ്മാമ"}
                    {p!.dod ? ` · ${lifespan(p!.dob, p!.dod)}` : ` · ${ageLabel(p!.dob)}`}
                  </span>
                </motion.button>
              ))}
              {rootSpouse && <span className="heart-beat -mx-1 mb-10 text-2xl">❤</span>}
            </div>
          )}
        </div>
      </motion.section>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Family members", value: index.people.length, icon: <Users size={18} />, href: "/members" },
          { label: "Living today", value: stats.living, icon: <Sparkles size={18} />, href: "/members" },
          { label: "Branches", value: index.branches.length, icon: <GitFork size={18} />, href: "/branches" },
          { label: "Places we live", value: stats.places.length, icon: <MapPin size={18} />, href: "/members" },
        ].map((s) => (
          <motion.div key={s.label} variants={item}>
            <Link href={s.href} className="card group block p-5 transition hover:-translate-y-1">
              <div className="flex items-center justify-between text-muted">
                <span className="text-sm">{s.label}</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent transition group-hover:rotate-6">{s.icon}</span>
              </div>
              <div className="mt-2 font-display text-4xl font-semibold tabular-nums">
                <CountUp value={s.value} />
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Upcoming birthdays */}
        <Card className="lg:col-span-1">
          <CardTitle
            icon={<Cake size={18} />}
            title="Upcoming birthdays"
            action={<Link href="/birthdays" className="flex items-center gap-1 text-sm text-accent hover:underline">All <ArrowRight size={14} /></Link>}
          />
          <div className="grid gap-1">
            {stats.upcoming.map(({ p, b }) => (
              <button key={p.id} onClick={() => openPerson(p.id)} className="flex items-center gap-3 rounded-xl p-2 text-left transition hover:bg-surface-2">
                <Avatar person={p} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{p.name}</span>
                  <span className="block text-xs text-muted">
                    {formatDate(p.dob, false)} · turns {ordinal(b.turning)}
                  </span>
                </span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${b.days === 0 ? "bg-gold text-white" : "bg-gold-soft text-gold"}`}>
                  {b.days === 0 ? "🎉 Today" : countdownLabel(b.days)}
                </span>
              </button>
            ))}
          </div>
        </Card>

        {/* Generations */}
        <Card>
          <CardTitle icon={<Network size={18} />} title="Members per generation" />
          <div className="grid gap-1.5">
            {stats.perGen.map(([g, n]) => (
              <BarRow key={g} label={`Generation ${g}`} value={n} max={maxGen} color="var(--accent)" sub={`Generation ${g}`} />
            ))}
          </div>
          <div className="mt-5">
            <div className="mb-2 flex justify-between text-xs text-muted">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-male" /> ♂ Male {stats.male}</span>
              <span className="flex items-center gap-1.5">♀ Female {stats.female} <span className="h-2.5 w-2.5 rounded-full bg-female" /></span>
            </div>
            <div className="flex h-3 gap-[2px] overflow-hidden rounded-full" title={`Male ${malePct}% · Female ${100 - malePct}%`}>
              <motion.span className="h-full rounded-l-full bg-male" initial={{ width: 0 }} animate={{ width: `${malePct}%` }} transition={{ duration: 1 }} />
              <span className="h-full flex-1 rounded-r-full bg-female" />
            </div>
            <div className="mt-1 flex justify-between text-xs font-semibold tabular-nums">
              <span>{malePct}%</span>
              <span>{100 - malePct}%</span>
            </div>
          </div>
        </Card>

        {/* Places */}
        <Card>
          <CardTitle icon={<MapPin size={18} />} title="Where we live" />
          <div className="flex flex-wrap gap-2">
            {stats.places.slice(0, 16).map(([place, n], i) => (
              <motion.span
                key={place}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.03 }}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-sm"
              >
                {place} <span className="rounded-full bg-surface px-1.5 text-xs font-semibold tabular-nums">{n}</span>
              </motion.span>
            ))}
          </div>
          {stats.eldest && stats.youngest && stats.eldest !== stats.youngest && (
            <div className="mt-5 grid grid-cols-2 gap-2">
              {[
                { t: "Eldest", p: stats.eldest },
                { t: "Youngest", p: stats.youngest },
              ].map(({ t, p }) => (
                <button key={t} onClick={() => openPerson(p.id)} className="flex items-center gap-2 rounded-xl bg-surface-2 p-2.5 text-left">
                  <Avatar person={p} size={36} />
                  <span className="min-w-0">
                    <span className="block text-[11px] uppercase tracking-wide text-muted">{t}</span>
                    <span className="block truncate text-sm font-medium">{p.name.split(" ")[0]}</span>
                    <span className="block text-xs text-muted">{ageLabel(p.dob)}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* The twelve */}
      <Card>
        <CardTitle
          icon={<GitFork size={18} />}
          title={`The ${index.branches.length} children & their families`}
          action={<Link href="/branches" className="flex items-center gap-1 text-sm text-accent hover:underline">Branches <ArrowRight size={14} /></Link>}
        />
        <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {stats.branchSizes.map(({ b, color }) => {
              const spouse = spousesOf(index, b)[0];
              return (
                <button
                  key={b.id}
                  onClick={() => openPerson(b.id)}
                  className="group relative flex items-center gap-2 overflow-hidden rounded-2xl border border-line bg-surface p-2.5 text-left transition hover:-translate-y-0.5 hover:shadow-card"
                >
                  <span className="absolute inset-x-0 top-0 h-1" style={{ background: color }} />
                  <span className="flex -space-x-3">
                    <Avatar person={b} size={36} ring={false} />
                    {spouse && <Avatar person={spouse} size={36} ring={false} className="ring-2 ring-surface" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{b.name}</span>
                    <span className="block truncate text-xs text-muted">{spouse ? `& ${spouse.name.split(" ")[0]}` : b.dod ? "Late" : "—"}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="grid content-start gap-1">
            <div className="mb-1 text-xs text-muted">Members in each branch (incl. spouses)</div>
            {stats.branchSizes.map(({ b, members, color }) => (
              <BarRow key={b.id} label={b.name} value={members} max={maxBranch} color={color} onClick={() => openPerson(b.id)} sub={`${b.name}'s branch`} />
            ))}
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
