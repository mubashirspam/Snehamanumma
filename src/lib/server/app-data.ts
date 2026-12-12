import "server-only";
import { getViewer } from "@/lib/dal";
import type { Viewer } from "@/lib/roles";
import { type FamilySnapshot, loadFamily } from "./family";

export interface AppData {
  viewer: Viewer;
  family: FamilySnapshot;
}

/** Everything the app shell needs. Null when the visitor isn't signed in. */
export async function loadAppData(): Promise<AppData | null> {
  const viewer = await getViewer();
  if (!viewer) return null;
  return { viewer, family: await loadFamily() };
}
