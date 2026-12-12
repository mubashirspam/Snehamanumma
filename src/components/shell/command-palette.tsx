"use client";

import { canEditTree } from "@/lib/roles";
import { useViewer } from "./session";
import { Command } from "cmdk";
import { MapPin, Moon, Search, UserPlus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useMemo, useState } from "react";
import { ageLabel } from "@/lib/dates";
import { branchColor } from "@/lib/colors";
import { useFamily } from "@/store/family-store";
import { useUi } from "@/store/ui-store";
import { Avatar } from "../person/avatar";
import { navFor } from "./app-shell";

export function CommandPalette() {
  const open = useUi((s) => s.paletteOpen);
  const setOpen = useUi((s) => s.setPaletteOpen);
  const openPerson = useUi((s) => s.openPerson);
  const openForm = useUi((s) => s.openForm);
  const viewer = useViewer();
  const focusPerson = useUi((s) => s.focusPerson);
  const index = useFamily();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [query, setQuery] = useState("");

  const people = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? index.people.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.house?.toLowerCase().includes(q) ||
            p.location?.toLowerCase().includes(q) ||
            p.occupation?.toLowerCase().includes(q),
        )
      : index.people.filter((p) => (index.generation.get(p.id) ?? 9) <= 2);
    return list.slice(0, 40);
  }, [index, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-start justify-center bg-black/40 p-3 pt-[10vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            initial={{ y: -16, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -10, scale: 0.98, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Command shouldFilter={false} label="Search the family" onKeyDown={(e) => e.key === "Escape" && close()}>
              <div className="flex items-center gap-3 border-b border-line px-4">
                <Search size={18} className="text-muted" />
                <Command.Input
                  autoFocus
                  value={query}
                  onValueChange={setQuery}
                  placeholder="Search a name, house, place or job…"
                  className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
                />
                <kbd className="rounded-md border border-line px-1.5 py-0.5 font-mono text-[11px] text-muted">Esc</kbd>
              </div>
              <Command.List className="scroll-thin max-h-[60vh] overflow-y-auto p-2">
                <Command.Empty className="p-6 text-center text-sm text-muted">No one found for “{query}”.</Command.Empty>
                {people.length > 0 && (
                  <Command.Group heading={query ? `People (${people.length})` : "Elders & the twelve"} className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted">
                    {people.map((p) => (
                      <Command.Item
                        key={p.id}
                        value={p.id}
                        onSelect={() => {
                          openPerson(p.id);
                          focusPerson(p.id);
                          close();
                        }}
                        className="flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2 data-[selected=true]:bg-surface-2"
                      >
                        <Avatar person={p} size={36} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">
                            {p.name}
                            {p.dod && <span className="ml-1.5 text-xs text-muted">(Late)</span>}
                          </span>
                          <span className="flex items-center gap-1.5 truncate text-xs text-muted">
                            <span className="h-2 w-2 rounded-full" style={{ background: branchColor(index, p.id) }} />
                            Gen {index.generation.get(p.id) ?? "–"} · {ageLabel(p.dob, p.dod)}
                            {p.location && (
                              <>
                                <MapPin size={11} /> {p.location}
                              </>
                            )}
                          </span>
                        </span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}
                <Command.Group heading="Go to" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted">
                  {navFor(viewer.role).filter((n) => !query || n.label.toLowerCase().includes(query.toLowerCase())).map((n) => (
                    <Command.Item
                      key={n.href}
                      value={`nav-${n.href}`}
                      onSelect={() => {
                        router.push(n.href);
                        close();
                      }}
                      className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm data-[selected=true]:bg-surface-2"
                    >
                      <n.icon size={18} className="text-muted" /> {n.label}
                    </Command.Item>
                  ))}
                  {canEditTree(viewer.role) && <Command.Item
                    value="action-add"
                    onSelect={() => {
                      openForm({ mode: "add" });
                      close();
                    }}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm data-[selected=true]:bg-surface-2"
                  >
                    <UserPlus size={18} className="text-muted" /> Add a family member
                  </Command.Item>}
                  <Command.Item
                    value="action-theme"
                    onSelect={() => {
                      setTheme(resolvedTheme === "dark" ? "light" : "dark");
                      close();
                    }}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm data-[selected=true]:bg-surface-2"
                  >
                    <Moon size={18} className="text-muted" /> Toggle light / dark theme
                  </Command.Item>
                </Command.Group>
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
