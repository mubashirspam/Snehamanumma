import type { FamilyIndex } from "./family";

/** One hue per branch (child of the root couple). Identity is also given by the branch name. */
export const BRANCH_COLORS = [
  "#10b981", "#0ea5e9", "#f59e0b", "#8b5cf6", "#f43f5e", "#14b8a6",
  "#f97316", "#6366f1", "#84cc16", "#d946ef", "#06b6d4", "#ef4444",
];
export const ROOT_COLOR = "#c8a24a";
export const MARRIAGE_COLOR = "#c8a24a";

export function branchColor(index: FamilyIndex, personId: string) {
  const branch = index.branchOf.get(personId);
  if (!branch) return ROOT_COLOR;
  const i = index.branches.findIndex((b) => b.id === branch);
  return i < 0 ? ROOT_COLOR : BRANCH_COLORS[i % BRANCH_COLORS.length];
}

export function branchColorById(index: FamilyIndex, branchId: string) {
  const i = index.branches.findIndex((b) => b.id === branchId);
  return i < 0 ? ROOT_COLOR : BRANCH_COLORS[i % BRANCH_COLORS.length];
}
