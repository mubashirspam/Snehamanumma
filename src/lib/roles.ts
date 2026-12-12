export const ROLES = ["admin", "treasurer", "editor", "member"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin",
  treasurer: "Treasurer",
  editor: "Tree editor",
  member: "Member",
};

export const ROLE_HINT: Record<Role, string> = {
  admin: "Controls everything: logins, fund, tree",
  treasurer: "Runs the fund: collections, payments, spending",
  editor: "Can add and edit people in the family tree",
  member: "Sees the tree, the totals and their own payments",
};

export function asRole(value: unknown): Role {
  return ROLES.includes(value as Role) ? (value as Role) : "member";
}

export const canEditTree = (r: Role) => r === "admin" || r === "editor";
export const canManageFund = (r: Role) => r === "admin" || r === "treasurer";
export const canManageUsers = (r: Role) => r === "admin";

/** What the browser is allowed to know about the signed-in user. */
export interface Viewer {
  id: string;
  name: string;
  username: string;
  role: Role;
  personId: string | null;
}
