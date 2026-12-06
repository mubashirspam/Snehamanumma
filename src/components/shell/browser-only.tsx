"use client";

import { type ReactNode, use } from "react";
import { browser } from "react-dom";

/** The family data lives in localStorage, so the app body renders only in the browser. */
export function BrowserOnly({ children }: { children: ReactNode }) {
  use(browser("Family data is stored in this browser (localStorage)."));
  return <>{children}</>;
}
