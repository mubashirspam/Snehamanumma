import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";
import { asRole, type Role, type Viewer } from "./roles";

/** The signed-in user, or null. Reads the session cookie, so call it inside <Suspense>. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const u = session.user as typeof session.user & { role?: string; personId?: string | null; banned?: boolean; username?: string | null };
  if (u.banned) return null;
  return { id: u.id, name: u.name, username: u.username ?? "", role: asRole(u.role), personId: u.personId ?? null };
});

/** For pages: send signed-out visitors to /login. */
export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  return viewer;
}

/** For server actions: throw unless the user has one of `roles`. */
export async function requireRole(check: (role: Role) => boolean): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) throw new Error("Please sign in again.");
  if (!check(viewer.role)) throw new Error("You don't have permission to do that.");
  return viewer;
}
