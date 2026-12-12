"use client";

import { create } from "zustand";

export type FormState =
  | { mode: "edit"; personId: string }
  | { mode: "add"; preset?: { fatherId?: string | null; motherId?: string | null; spouseOf?: string; gender?: "male" | "female" } };

export type SaveStatus = { state: "idle" | "saving" | "saved" | "error"; message?: string };

interface UiState {
  save: SaveStatus;
  setSave: (save: SaveStatus) => void;
  selectedId: string | null;
  history: string[];
  paletteOpen: boolean;
  form: FormState | null;
  /** Ask the tree/map to fly to a person. `nonce` re-triggers the same id. */
  focus: { id: string; nonce: number } | null;
  relationPair: { a: string | null; b: string | null };
  openPerson: (id: string) => void;
  closePerson: () => void;
  back: () => void;
  setPaletteOpen: (open: boolean) => void;
  openForm: (form: FormState) => void;
  closeForm: () => void;
  focusPerson: (id: string) => void;
  setRelationPair: (pair: Partial<{ a: string | null; b: string | null }>) => void;
}

export const useUi = create<UiState>()((set) => ({
  save: { state: "idle" },
  setSave: (save) => set({ save }),
  selectedId: null,
  history: [],
  paletteOpen: false,
  form: null,
  focus: null,
  relationPair: { a: null, b: null },
  openPerson: (id) =>
    set((s) => ({
      selectedId: id,
      history: s.selectedId && s.selectedId !== id ? [...s.history, s.selectedId].slice(-20) : s.history,
    })),
  closePerson: () => set({ selectedId: null, history: [] }),
  back: () =>
    set((s) => {
      const history = [...s.history];
      const prev = history.pop() ?? null;
      return { selectedId: prev, history };
    }),
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
  openForm: (form) => set({ form }),
  closeForm: () => set({ form: null }),
  focusPerson: (id) => set((s) => ({ focus: { id, nonce: (s.focus?.nonce ?? 0) + 1 } })),
  setRelationPair: (pair) => set((s) => ({ relationPair: { ...s.relationPair, ...pair } })),
}));
