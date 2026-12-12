"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { replaceFamily, syncPeople } from "@/app/actions/family";
import { buildIndex, type FamilyIndex } from "@/lib/family";
import type { EdgeStyle, Orientation, Person } from "@/lib/types";
import { useUi } from "./ui-store";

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
  /** The server snapshot the store was last filled from. */
  snapshot: FamilySnapshot | null;
  hydrate: (snapshot: FamilySnapshot) => void;
  setFamilyName: (name: string) => void;
  addPerson: (person: Omit<Person, "id" | "spouseIds"> & { spouseIds?: string[] }) => string;
  updatePerson: (id: string, patch: Partial<Person>) => void;
  deletePerson: (id: string) => void;
  setSettings: (patch: Partial<Settings>) => void;
  replaceAll: (people: Person[], familyName?: string) => void;
}

export interface FamilySnapshot {
  familyName: string;
  people: Person[];
}

const newId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const DEFAULT_SETTINGS: Settings = {
  orientation: "vertical",
  edgeStyle: "curved",
  animations: true,
  showMiniMap: true,
  defaultDepth: 3,
};

/** People whose object changed between two lists, and ids that disappeared. */
function diff(before: Person[], after: Person[]) {
  const old = new Map(before.map((p) => [p.id, p]));
  const upsert = after.filter((p) => old.get(p.id) !== p);
  const ids = new Set(after.map((p) => p.id));
  const remove = before.filter((p) => !ids.has(p.id)).map((p) => p.id);
  return { upsert, remove };
}

/** Run a save in the background; put the old list back if the server refuses it. */
function track(task: Promise<unknown>, rollback: () => void) {
  const ui = useUi.getState();
  ui.setSave({ state: "saving" });
  task.then(
    () => useUi.getState().setSave({ state: "saved" }),
    (err: unknown) => {
      rollback();
      useUi.getState().setSave({ state: "error", message: err instanceof Error ? err.message : "Could not save. Check your connection." });
    },
  );
}

export const useFamilyStore = create<FamilyState>()(
  persist(
    (set, get) => {
      /** Apply a change to the people list locally, then save the difference. */
      const change = (fn: (people: Person[]) => Person[]) => {
        const before = get().people;
        const after = fn(before);
        if (after === before) return;
        set({ people: after });
        const { upsert, remove } = diff(before, after);
        if (upsert.length || remove.length) track(syncPeople({ upsert, remove }), () => set({ people: before }));
      };

      return {
        familyName: "",
        people: [],
        settings: DEFAULT_SETTINGS,
        snapshot: null,
        hydrate: (snapshot) => {
          if (get().snapshot === snapshot) return;
          set({ snapshot, people: snapshot.people, familyName: snapshot.familyName });
        },
        setFamilyName: (familyName) => set({ familyName }),
        addPerson: (input) => {
          const id = newId();
          change((people) => {
            const person: Person = { ...input, id, spouseIds: input.spouseIds ?? [] };
            // Keep spouse links symmetric.
            const next = people.map((p) =>
              person.spouseIds.includes(p.id) && !p.spouseIds.includes(id) ? { ...p, spouseIds: [...p.spouseIds, id] } : p,
            );
            return [...next, person];
          });
          return id;
        },
        updatePerson: (id, patch) =>
          change((people) => {
            const before = people.find((p) => p.id === id);
            if (!before) return people;
            const after: Person = { ...before, ...patch, id };
            const added = after.spouseIds.filter((x) => !before.spouseIds.includes(x));
            const removed = before.spouseIds.filter((x) => !after.spouseIds.includes(x));
            return people.map((p) => {
              if (p.id === id) return after;
              if (added.includes(p.id) && !p.spouseIds.includes(id)) return { ...p, spouseIds: [...p.spouseIds, id] };
              if (removed.includes(p.id)) return { ...p, spouseIds: p.spouseIds.filter((x) => x !== id) };
              return p;
            });
          }),
        deletePerson: (id) =>
          change((people) =>
            people
              .filter((p) => p.id !== id)
              .map((p) =>
                p.fatherId === id || p.motherId === id || p.spouseIds.includes(id)
                  ? {
                      ...p,
                      fatherId: p.fatherId === id ? null : p.fatherId,
                      motherId: p.motherId === id ? null : p.motherId,
                      spouseIds: p.spouseIds.filter((x) => x !== id),
                    }
                  : p,
              ),
          ),
        setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
        replaceAll: (people, familyName) => {
          const before = { people: get().people, familyName: get().familyName };
          set({ people, familyName: familyName ?? before.familyName });
          track(replaceFamily(people, familyName), () => set(before));
        },
      };
    },
    {
      name: "snehamanumma-settings",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Only view preferences live in the browser; the family comes from the server.
      partialize: (s) => ({ settings: s.settings }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<FamilyState>;
        return { ...current, settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) } };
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
