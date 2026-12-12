"use client";

import { type ReactNode, Suspense, use } from "react";
import { browser } from "react-dom";
import { useFamilyStore } from "@/store/family-store";
import { cn } from "../ui/primitives";
import { useAppDataIfAny } from "./session";

/**
 * Suspends during prerendering; renders only in the browser (view settings live in
 * localStorage), and only once the signed-in user's family data has arrived.
 */
function BrowserGate({ children }: { children: ReactNode }) {
  use(browser("View settings are stored in this browser (localStorage)."));
  useAppDataIfAny();
  return <>{children}</>;
}

/**
 * Renders `children` only in the browser, showing `fallback` in the prerendered HTML.
 * Keep this *inside* a page or component — never around a layout's `{children}` —
 * so every route segment still renders on the server (required for instant-navigation validation).
 */
export function BrowserOnly({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <Suspense fallback={fallback}>
      <BrowserGate>{children}</BrowserGate>
    </Suspense>
  );
}

function AnimationScope({ children }: { children: ReactNode }) {
  const animations = useFamilyStore((s) => s.settings.animations);
  return <div className={cn("contents", !animations && "no-anim")}>{children}</div>;
}

/** Browser-only wrapper for a page's view, with a skeleton in the prerendered HTML. */
export function BrowserView({ children }: { children: ReactNode }) {
  return (
    <BrowserOnly fallback={<PageSkeleton />}>
      <AnimationScope>{children}</AnimationScope>
    </BrowserOnly>
  );
}

function PageSkeleton() {
  return (
    <div className="p-1">
      <div className="skeleton mb-6 h-12 w-72 rounded-xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-28 rounded-2xl" />
        ))}
      </div>
      <div className="skeleton mt-6 h-80 rounded-2xl" />
      <p className="sr-only">Loading the family…</p>
    </div>
  );
}
