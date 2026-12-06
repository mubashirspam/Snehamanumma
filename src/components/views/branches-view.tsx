"use client";

import { ChevronRight, Network, Orbit, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BRANCH_COLORS } from "@/lib/colors";
import { ageLabel, yearOf } from "@/lib/dates";
import { coupleChildren, descendantsOf, spousesOf } from "@/lib/family";
import type { Person } from "@/lib/types";
import { useFamily } from "@/store/family-store";
import { useUi } from "@/store/ui-store";
import { Avatar } from "../person/avatar";
import { Button, PageHeader, cn } from "../ui/primitives";

export function BranchesView() {
  const index = useFamily();
  const [activeId, setActiveId] = useState<string | null>(index.branches[0]?.id ?? null);
  const active = activeId ? index.byId.get(activeId) : undefined;
  const activeIdx = index.branches.findIndex((b) => b.id === activeId);

  return (
    <div>
      <PageHeader
        eyebrow="Explore by family"
        title="The branches"
        subtitle={`Each of the ${index.branches.length} children of Uppa & Ummamma started a branch of the family. Pick one to see everyone in it.`}
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {index.branches.map((b, i) => (
          <BranchCard key={b.id} person={b} color={BRANCH_COLORS[i % BRANCH_COLORS.length]} order={i + 1} active={b.id === activeId} onClick={() => setActiveId(b.id)} />
        ))}
      </div>
      <AnimatePresence mode="wait">
        {active && (
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="mt-6"
          >
            <BranchDetail person={active} color={BRANCH_COLORS[activeIdx % BRANCH_COLORS.length]} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function BranchCard({ person, color, order, active, onClick }: { person: Person; color: string; order: number; active: boolean; onClick: () => void }) {
  const index = useFamily();
  const spouse = spousesOf(index, person)[0];
  const kids = coupleChildren(index, person);
  const total = index.people.filter((p) => index.branchOf.get(p.id) === person.id).length;
  return (
    <motion.button
      layout
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      aria-pressed={active}
      className={cn("card relative overflow-hidden p-4 text-left transition-shadow", active && "shadow-xl")}
      style={active ? { boxShadow: `0 0 0 2px ${color}, var(--shadow)` } : undefined}
    >
      <span className="absolute inset-0 opacity-[0.09]" style={{ background: `radial-gradient(circle at 100% 0%, ${color}, transparent 70%)` }} />
      <div className="relative flex items-center justify-between">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white" style={{ background: color }}>
          {order}
        </span>
        <span className="flex items-center gap-1 text-xs text-muted">
          <Users size={13} /> {total}
        </span>
      </div>
      <div className="relative mt-3 flex items-center gap-3">
        <span className="flex -space-x-1.5">
          <Avatar person={person} size={44} />
          {spouse && <Avatar person={spouse} size={44} />}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">{person.name}</span>
          <span className="block truncate text-xs text-muted">{spouse ? `& ${spouse.name}` : "—"}</span>
        </span>
      </div>
      <div className="relative mt-3 flex -space-x-2">
        {kids.slice(0, 6).map((k) => (
          <Avatar key={k.id} person={k} size={26} ring={false} className="ring-2 ring-surface" />
        ))}
        {kids.length > 6 && <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-surface-2 text-[10px] ring-2 ring-surface">+{kids.length - 6}</span>}
        <span className="pl-3 text-xs text-muted">{kids.length} children</span>
      </div>
    </motion.button>
  );
}

function BranchDetail({ person, color }: { person: Person; color: string }) {
  const index = useFamily();
  const router = useRouter();
  const focusPerson = useUi((s) => s.focusPerson);
  const spouse = spousesOf(index, person)[0];

  const stats = useMemo(() => {
    const desc = descendantsOf(index, person.id);
    const base = index.generation.get(person.id) ?? 2;
    const by = (n: number) => desc.filter((d) => (index.generation.get(d.id) ?? 0) - base === n).length;
    return {
      children: by(1),
      grand: by(2),
      great: by(3),
      total: index.people.filter((p) => index.branchOf.get(p.id) === person.id).length,
      living: index.people.filter((p) => index.branchOf.get(p.id) === person.id && !p.dod).length,
    };
  }, [index, person]);

  return (
    <div className="card overflow-hidden">
      <div className="relative flex flex-wrap items-center gap-4 p-5" style={{ background: `linear-gradient(120deg, color-mix(in oklab, ${color} 18%, transparent), transparent)` }}>
        <span className="flex -space-x-4">
          <Avatar person={person} size={64} />
          {spouse && <Avatar person={spouse} size={64} />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl font-semibold">{person.name}&apos;s branch</h2>
          <p className="text-sm text-muted">
            {spouse ? `${person.name} & ${spouse.name}` : person.name} {yearOf(person.dob) ? ` · born ${yearOf(person.dob)}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => { focusPerson(person.id); router.push("/tree"); }}><Network size={16} /> Tree</Button>
          <Button size="sm" onClick={() => { focusPerson(person.id); router.push("/map"); }}><Orbit size={16} /> Map</Button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-5">
        {[
          ["Children", stats.children],
          ["Grandchildren", stats.grand],
          ["Great-grandchildren", stats.great],
          ["Members (incl. spouses)", stats.total],
          ["Living", stats.living],
        ].map(([label, value]) => (
          <div key={label} className="bg-surface p-4">
            <div className="font-display text-2xl font-semibold tabular-nums">{value}</div>
            <div className="text-xs text-muted">{label}</div>
          </div>
        ))}
      </div>
      <div className="p-3 sm:p-5">
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">Family outline</div>
        <Outline person={person} color={color} level={0} />
      </div>
    </div>
  );
}

function Outline({ person, color, level }: { person: Person; color: string; level: number }) {
  const index = useFamily();
  const openPerson = useUi((s) => s.openPerson);
  const [open, setOpen] = useState(level < 2);
  const kids = coupleChildren(index, person);
  const spouse = spousesOf(index, person)[0];

  return (
    <div className={cn(level > 0 && "ml-4 border-l-2 pl-3 sm:ml-6 sm:pl-4")} style={level > 0 ? { borderColor: `color-mix(in oklab, ${color} 45%, transparent)` } : undefined}>
      <div className="flex items-center gap-1 py-1">
        <button
          onClick={() => setOpen((o) => !o)}
          disabled={!kids.length}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-2 disabled:opacity-0"
          aria-label={open ? "Collapse" : "Expand"}
        >
          <motion.span animate={{ rotate: open ? 90 : 0 }}>
            <ChevronRight size={16} />
          </motion.span>
        </button>
        <button onClick={() => openPerson(person.id)} className="flex min-w-0 items-center gap-2 rounded-xl px-2 py-1.5 text-left hover:bg-surface-2">
          <Avatar person={person} size={32} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">
              {person.dod && <span className="text-muted">Late </span>}
              {person.name} <span className="font-normal text-muted">· {ageLabel(person.dob, person.dod)}</span>
            </span>
            {spouse && <span className="block truncate text-xs text-muted">♥ {spouse.name}</span>}
          </span>
        </button>
        {kids.length > 0 && <span className="ml-1 shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-muted">{kids.length}</span>}
      </div>
      <AnimatePresence initial={false}>
        {open && kids.length > 0 && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            {kids.map((k) => (
              <Outline key={k.id} person={k} color={color} level={level + 1} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
