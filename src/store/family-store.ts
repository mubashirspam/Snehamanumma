"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createDemoFamily } from "@/lib/demo-data";
import { buildIndex, type FamilyIndex } from "@/lib/family";
import type { EdgeStyle, Orientation, Person } from "@/lib/types";

export interface Settings {
  orientation: Orientation;
  edgeStyle: EdgeStyle;
  animations: boolean;
  showMiniMap: boolean;
  defaultDepth: number;
}

interface FamilyState {
  familyName: string;
  people: Person[];
  settings: Settings;
  setFamilyName: (name: string) => void;
  addPerson: (person: Omit<Person, "id" | "spouseIds"> & { spouseIds?: string[] }) => string;
  updatePerson: (id: string, patch: Partial<Person>) => void;
  deletePerson: (id: string) => void;
  setSettings: (patch: Partial<Settings>) => void;
  replaceAll: (people: Person[], familyName?: string) => void;
  resetDemo: () => void;
}

const newId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const DEFAULT_SETTINGS: Settings = {
  orientation: "vertical",
  edgeStyle: "curved",
  animations: true,
  showMiniMap: true,
  defaultDepth: 3,
};

export const useFamilyStore = create<FamilyState>()(
  persist(
    (set) => ({
      familyName: "Snehamanumma",
      people: createDemoFamily(),
      settings: DEFAULT_SETTINGS,
      setFamilyName: (familyName) => set({ familyName }),
      addPerson: (input) => {
        const id = newId();
        set((s) => {
          const person: Person = { ...input, id, spouseIds: input.spouseIds ?? [] };
          // Keep spouse links symmetric.
          const people = s.people.map((p) =>
            person.spouseIds.includes(p.id) && !p.spouseIds.includes(id) ? { ...p, spouseIds: [...p.spouseIds, id] } : p,
          );
          return { people: [...people, person] };
        });
        return id;
      },
      updatePerson: (id, patch) =>
        set((s) => {
          const before = s.people.find((p) => p.id === id);
          if (!before) return s;
          const after: Person = { ...before, ...patch, id };
          const added = after.spouseIds.filter((x) => !before.spouseIds.includes(x));
          const removed = before.spouseIds.filter((x) => !after.spouseIds.includes(x));
          return {
            people: s.people.map((p) => {
              if (p.id === id) return after;
              if (added.includes(p.id) && !p.spouseIds.includes(id)) return { ...p, spouseIds: [...p.spouseIds, id] };
              if (removed.includes(p.id)) return { ...p, spouseIds: p.spouseIds.filter((x) => x !== id) };
              return p;
            }),
          };
        }),
      deletePerson: (id) =>
        set((s) => ({
          people: s.people
            .filter((p) => p.id !== id)
            .map((p) => ({
              ...p,
              fatherId: p.fatherId === id ? null : p.fatherId,
              motherId: p.motherId === id ? null : p.motherId,
              spouseIds: p.spouseIds.filter((x) => x !== id),
            })),
        })),
      setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      replaceAll: (people, familyName) => set((s) => ({ people, familyName: familyName ?? s.familyName })),
      resetDemo: () => set({ people: createDemoFamily(), familyName: "Snehamanumma" }),
    }),
    {
      name: "snehamanumma-family",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<FamilyState>;
        return { ...current, ...p, settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) } };
      },
    },
  ),
);

const indexCache = new WeakMap<Person[], FamilyIndex>();

function indexFor(people: Person[]) {
  let index = indexCache.get(people);
  if (!index) {
    index = buildIndex(people);
    indexCache.set(people, index);
  }
  return index;
}

/** Derived, memoised family index shared by every view. */
export function useFamily(): FamilyIndex {
  return indexFor(useFamilyStore((s) => s.people));
}
