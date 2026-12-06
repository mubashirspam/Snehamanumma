"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ageLabel, compareDates } from "@/lib/dates";
import type { Gender, Person } from "@/lib/types";
import { useFamily } from "@/store/family-store";
import { cn } from "../ui/primitives";
import { Avatar } from "./avatar";

export function PersonPicker({
  value,
  onChange,
  placeholder = "Choose a person",
  gender,
  exclude = [],
  className,
  label,
}: {
  value: string | null | undefined;
  onChange: (id: string | null) => void;
  placeholder?: string;
  gender?: Gender;
  exclude?: string[];
  className?: string;
  label?: string;
}) {
  const index = useFamily();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const selected = value ? index.byId.get(value) : undefined;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return index.people
      .filter((p) => (!gender || p.gender === gender) && !exclude.includes(p.id))
      .filter((p) => !query || p.name.toLowerCase().includes(query) || p.house?.toLowerCase().includes(query))
      .sort((a, b) => (index.generation.get(a.id) ?? 9) - (index.generation.get(b.id) ?? 9) || compareDates(a.dob, b.dob))
      .slice(0, 60);
  }, [index, q, gender, exclude]);

  const pick = (p: Person | null) => {
    onChange(p?.id ?? null);
    setOpen(false);
    setQ("");
  };

  return (
    <div ref={ref} className={cn("relative", className)}>
      {label && <span className="mb-1 block text-xs font-medium text-muted">{label}</span>}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-12 w-full items-center gap-2.5 rounded-xl border border-line bg-surface px-2.5 text-left text-sm transition hover:border-accent/40"
      >
        {selected ? (
          <>
            <Avatar person={selected} size={30} />
            <span className="min-w-0 flex-1 truncate font-medium">{selected.name}</span>
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear"
              onClick={(e) => {
                e.stopPropagation();
                pick(null);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2"
            >
              <X size={14} />
            </span>
          </>
        ) : (
          <>
            <span className="flex-1 truncate px-1 text-muted">{placeholder}</span>
            <ChevronDown size={16} className="text-muted" />
          </>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 z-[80] mt-1.5 overflow-hidden rounded-xl border border-line bg-surface shadow-2xl"
          >
            <div className="flex items-center gap-2 border-b border-line px-3">
              <Search size={15} className="text-muted" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Type to search…"
                className="h-11 flex-1 bg-transparent text-sm outline-none"
              />
            </div>
            <div className="scroll-thin max-h-64 overflow-y-auto p-1">
              {list.length === 0 && <div className="p-4 text-center text-sm text-muted">No match</div>}
              {list.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => pick(p)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-surface-2"
                >
                  <Avatar person={p} size={28} ring={false} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{p.name}</span>
                    <span className="block text-[11px] text-muted">
                      Gen {index.generation.get(p.id) ?? "–"} · {ageLabel(p.dob, p.dod)}{p.house ? ` · ${p.house}` : ""}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
