"use client";

import { createContext, type ReactNode, use } from "react";
import type { Viewer } from "@/lib/roles";
import { type FamilySnapshot, useFamilyStore } from "@/store/family-store";

export interface AppData {
  viewer: Viewer;
  family: FamilySnapshot;
}

const AppDataContext = createContext<Promise<AppData | null> | null>(null);

export function SessionProvider({ data, children }: { data: Promise<AppData | null>; children: ReactNode }) {
  return <AppDataContext value={data}>{children}</AppDataContext>;
}

const ready = new WeakMap<Promise<AppData | null>, Promise<AppData>>();
const never = new Promise<never>(() => {});

/**
 * The server data, once it has been copied into the family store.
 * The copy happens in a promise callback, outside React's render.
 */
function hydrated(source: Promise<AppData | null>) {
  let p = ready.get(source);
  if (!p) {
    // The server-sent value is a React thenable; its .then() returns nothing, so wrap it.
    p = Promise.resolve(source).then((data) => {
      if (!data) {
        // Signed out (or the session expired): go to the login page.
        window.location.replace(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
        return never;
      }
      useFamilyStore.getState().hydrate(data.family);
      return data;
    });
    ready.set(source, p);
  }
  return p;
}

/** Suspends until the family is loaded. Browser only. */
export function useAppData(): AppData {
  const source = use(AppDataContext);
  if (!source) throw new Error("useAppData needs <SessionProvider>");
  return use(hydrated(source));
}

/** Like useAppData, but does nothing outside the signed-in area (e.g. the login page). */
export function useAppDataIfAny(): AppData | null {
  const source = use(AppDataContext);
  return source ? use(hydrated(source)) : null;
}

export function useViewer(): Viewer {
  return useAppData().viewer;
}
