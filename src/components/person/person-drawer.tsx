"use client";

import { canEditTree } from "@/lib/roles";
import { useViewer } from "../shell/session";
import {
  ArrowLeft,
  Baby,
  Briefcase,
  Cake,
  CalendarDays,
  Heart,
  HeartHandshake,
  House as HouseIcon,
  MapPin,
  Network,
  Orbit,
  Pencil,
  Phone,
  Trash2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { branchColor } from "@/lib/colors";
import { ageLabel, countdownLabel, formatDate, nextBirthday, ordinal, weekday } from "@/lib/dates";
import { coupleChildren, lineage, parentsOf, siblingsOf, spousesOf } from "@/lib/family";
import type { Person } from "@/lib/types";
import { useFamily, useFamilyStore } from "@/store/family-store";
import { useUi } from "@/store/ui-store";
import { Button } from "../ui/primitives";
import { Avatar, GenderTag, PersonChip } from "./avatar";

function Info({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-surface-2 p-3">
      <span className="mt-0.5 text-muted">{icon}</span>
      <span className="min-w-0">
        <span className="block text-xs text-muted">{label}</span>
        <span className="block text-sm font-medium">{value}</span>
      </span>
    </div>
  );
}

function Section({ title, children, count }: { title: string; children: ReactNode; count?: number }) {
  return (
    <section className="mt-6">
      <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
        {title}
        {count !== undefined && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] normal-case tracking-normal">{count}</span>}
      </h3>
      {children}
    </section>
  );
}

export function PersonDrawer() {
  const selectedId = useUi((s) => s.selectedId);
  const history = useUi((s) => s.history);
  const close = useUi((s) => s.closePerson);
  const back = useUi((s) => s.back);
  const index = useFamily();
  const person = selectedId ? index.byId.get(selectedId) : undefined;

  return (
    <AnimatePresence>
      {person && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />
          <motion.aside
            role="dialog"
            aria-label={`${person.name} profile`}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-surface shadow-2xl sm:inset-y-3 sm:right-3 sm:rounded-3xl sm:border sm:border-line"
            initial={{ x: "105%" }}
            animate={{ x: 0 }}
            exit={{ x: "105%" }}
            transition={{ type: "spring", stiffness: 340, damping: 36 }}
          >
            <div className="absolute left-3 right-3 top-3 z-10 flex justify-between">
              {history.length > 0 ? (
                <button onClick={back} className="glass flex h-11 w-11 items-center justify-center rounded-xl" aria-label="Back">
                  <ArrowLeft size={18} />
                </button>
              ) : (
                <span />
              )}
              <button onClick={close} className="glass flex h-11 w-11 items-center justify-center rounded-xl" aria-label="Close profile">
                <X size={18} />
              </button>
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={person.id}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.2 }}
                className="scroll-thin flex-1 overflow-y-auto"
              >
                <Profile person={person} />
              </motion.div>
            </AnimatePresence>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Profile({ person }: { person: Person }) {
  const index = useFamily();
  const router = useRouter();
  const openPerson = useUi((s) => s.openPerson);
  const closePerson = useUi((s) => s.closePerson);
  const openForm = useUi((s) => s.openForm);
  const focusPerson = useUi((s) => s.focusPerson);
  const setRelationPair = useUi((s) => s.setRelationPair);
  const deletePerson = useFamilyStore((s) => s.deletePerson);
  const canEdit = canEditTree(useViewer().role);

  const { father, mother } = parentsOf(index, person);
  const spouses = spousesOf(index, person);
  const kids = coupleChildren(index, person);
  const siblings = siblingsOf(index, person);
  const line = lineage(index, person);
  const gen = index.generation.get(person.id);
  const color = branchColor(index, person.id);
  const branchId = index.branchOf.get(person.id);
  const branch = branchId ? index.byId.get(branchId) : null;
  const bday = nextBirthday(person.dob);
  const male = person.gender === "male";
  const isBlood = index.isBlood.get(person.id) !== false;

  const go = (path: string) => {
    focusPerson(person.id);
    closePerson();
    router.push(path);
  };

  const sub = (p: Person) => `${ageLabel(p.dob, p.dod)}${p.dod ? " · Late" : ""}${p.location ? ` · ${p.location}` : ""}`;

  return (
    <div className="pb-8">
      {/* Header */}
      <div
        className="relative h-36 overflow-hidden sm:rounded-t-3xl"
        style={{
          background: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color} 30%, var(--${male ? "male" : "female"})))`,
        }}
      >
        <svg className="absolute inset-0 h-full w-full opacity-20" aria-hidden>
          <defs>
            <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.5" fill="white" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots)" />
        </svg>
      </div>
      <div className="-mt-14 px-5">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
          <Avatar person={person} size={104} />
        </motion.div>
        <h2 className="mt-3 font-display text-2xl font-semibold leading-tight">
          {person.dod && <span className="text-muted">Late </span>}
          {person.name}
        </h2>
        <div className="mt-1 text-sm text-muted">
          {father ?? mother ? `${male ? "S/o" : "D/o"} ${(father ?? mother)!.name}` : person.house ? `${person.house} family` : ""}
          {spouses[0] && (
            <>
              {" · "}
              {male ? "Husband of" : "Wife of"} {spouses[0].name}
            </>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <GenderTag gender={person.gender} />
          {gen && <span className="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold">Generation {gen}</span>}
          {branch && (
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium">
              <span className="h-2 w-2 rounded-full" style={{ background: color }} /> {branch.name}&apos;s branch
            </span>
          )}
          {!isBlood && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium text-muted">Married in</span>}
          {person.dod ? (
            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium text-muted">🕊 Late · {formatDate(person.dod)}</span>
          ) : (
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">● Living</span>
          )}
        </div>

        {/* Birthday highlight */}
        {bday && !person.dod && (
          <div className="mt-5 flex items-center gap-4 rounded-2xl border border-line bg-gradient-to-r from-gold-soft to-transparent p-4">
            <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-surface shadow-card">
              <span className="text-lg font-bold leading-none">{bday.days}</span>
              <span className="text-[10px] uppercase text-muted">days</span>
            </div>
            <div className="text-sm">
              <div className="flex items-center gap-1.5 font-semibold">
                <Cake size={16} className="text-gold" /> {bday.days === 0 ? "Happy birthday today! 🎉" : `${countdownLabel(bday.days)}`}
              </div>
              <div className="text-muted">
                Turns {ordinal(bday.turning)} on {formatDate(person.dob, false)}
              </div>
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Info icon={<CalendarDays size={16} />} label="Date of birth" value={`${formatDate(person.dob)}`} />
          <Info icon={<Cake size={16} />} label={person.dod ? "Age at passing" : "Age"} value={`${ageLabel(person.dob, person.dod)} · ${weekday(person.dob)}`} />
          {person.house && <Info icon={<HouseIcon size={16} />} label="House" value={person.house} />}
          {person.location && <Info icon={<MapPin size={16} />} label="Lives in" value={person.location} />}
          {person.occupation && <Info icon={<Briefcase size={16} />} label="Designation" value={person.occupation} />}
          {person.phone && (
            <Info icon={<Phone size={16} />} label="Phone" value={<a className="text-accent hover:underline" href={`tel:${person.phone.replace(/\s/g, "")}`}>{person.phone}</a>} />
          )}
        </div>
        {person.bio && <p className="mt-4 rounded-xl border-l-4 bg-surface-2 p-3 text-sm italic" style={{ borderColor: color }}>“{person.bio}”</p>}

        <div className="mt-5 grid grid-cols-3 gap-2">
          <Button size="sm" variant="soft" onClick={() => go("/tree")}><Network size={16} /> Tree</Button>
          <Button size="sm" variant="soft" onClick={() => go("/map")}><Orbit size={16} /> Map</Button>
          <Button
            size="sm"
            variant="soft"
            onClick={() => {
              setRelationPair({ a: person.id });
              closePerson();
              router.push("/relations");
            }}
          >
            <HeartHandshake size={16} /> Relate
          </Button>
        </div>

        {/* Lineage */}
        {line.length > 1 && (
          <Section title="Lineage">
            <div className="flex flex-wrap items-center gap-1 text-sm">
              {line.map((p, i) => (
                <span key={p.id} className="flex items-center gap-1">
                  <button onClick={() => openPerson(p.id)} className={`rounded-lg px-2 py-1 hover:bg-surface-2 ${p.id === person.id ? "font-semibold text-accent" : ""}`}>
                    {p.name.split(" ")[0]}
                  </button>
                  {i < line.length - 1 && <span className="text-muted">›</span>}
                </span>
              ))}
            </div>
          </Section>
        )}

        {(father || mother) && (
          <Section title="Parents">
            <div className="grid grid-cols-2 gap-2">
              {[father, mother].filter(Boolean).map((p) => (
                <PersonChip key={p!.id} person={p!} sub={p!.gender === "male" ? "Father · ഉപ്പ" : "Mother · ഉമ്മ"} onClick={() => openPerson(p!.id)} />
              ))}
            </div>
          </Section>
        )}

        {spouses.length > 0 && (
          <Section title={male ? "Wife" : "Husband"}>
            <div className="grid gap-2">
              {spouses.map((s) => (
                <PersonChip key={s.id} person={s} sub={`${s.house ?? ""} · ${sub(s)}`} onClick={() => openPerson(s.id)} />
              ))}
            </div>
          </Section>
        )}

        <Section title="Children" count={kids.length}>
          {kids.length ? (
            <div className="grid grid-cols-2 gap-2">
              {kids.map((k) => (
                <PersonChip key={k.id} person={k} sub={sub(k)} onClick={() => openPerson(k.id)} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">No children added yet.</p>
          )}
        </Section>

        {siblings.length > 0 && (
          <Section title="Brothers & sisters" count={siblings.length}>
            <div className="grid grid-cols-2 gap-2">
              {siblings.map((k) => (
                <PersonChip key={k.id} person={k} sub={sub(k)} onClick={() => openPerson(k.id)} />
              ))}
            </div>
          </Section>
        )}

        {canEdit && <Section title="Manage">
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" onClick={() => openForm({ mode: "edit", personId: person.id })}><Pencil size={16} /> Edit</Button>
            <Button
              size="sm"
              onClick={() => {
                const spouse = spouses[0];
                openForm({
                  mode: "add",
                  preset: {
                    fatherId: male ? person.id : spouse?.id ?? null,
                    motherId: male ? spouse?.id ?? null : person.id,
                  },
                });
              }}
            >
              <Baby size={16} /> Add child
            </Button>
            <Button size="sm" onClick={() => openForm({ mode: "add", preset: { spouseOf: person.id, gender: male ? "female" : "male" } })}>
              <Heart size={16} /> Add {male ? "wife" : "husband"}
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                if (window.confirm(`Remove ${person.name} from the family tree? Their links to others will be removed too.`)) {
                  deletePerson(person.id);
                  closePerson();
                }
              }}
            >
              <Trash2 size={16} /> Delete
            </Button>
          </div>
        </Section>}
      </div>
    </div>
  );
}
