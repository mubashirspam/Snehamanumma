import type { Edge, Node } from "@xyflow/react";
import { branchColor, MARRIAGE_COLOR } from "./colors";
import { type FamilyIndex, coupleChildren } from "./family";
import type { Orientation, Person } from "./types";

export const CARD_W = 216;
export const CARD_H = 92;
export const UNION_SIZE = 24;
export const BUBBLE = 120;

export type PersonNodeData = {
  personId: string;
  orientation: Orientation;
  depth: number;
  color: string;
  isBlood: boolean;
  childCount: number;
  hiddenCount: number;
  collapsed: boolean;
};
export type UnionNodeData = { orientation: Orientation; depth: number; color: string };
export type BubbleNodeData = {
  personId: string;
  spouseIds: string[];
  depth: number;
  color: string;
  childCount: number;
  collapsed: boolean;
  hiddenCount: number;
};
export type FamilyEdgeData = {
  kind: "lineage" | "marriage" | "radial";
  color: string;
  depth: number;
  /** ids of the people at both ends, used for highlighting */
  from: string;
  to: string;
};

export type PersonFlowNode = Node<PersonNodeData, "person">;
export type UnionFlowNode = Node<UnionNodeData, "union">;
export type BubbleFlowNode = Node<BubbleNodeData, "bubble">;
export type FamilyFlowNode = PersonFlowNode | UnionFlowNode | BubbleFlowNode;
export type FamilyFlowEdge = Edge<FamilyEdgeData, "family">;

export interface LayoutOptions {
  rootId: string;
  orientation: Orientation;
  /** Whether a person's children are shown (depth is 0 for the root). */
  isOpen: (id: string, depth: number) => boolean;
}

function unitMembers(index: FamilyIndex, p: Person): Person[] {
  const spouses = p.spouseIds.map((id) => index.byId.get(id)).filter(Boolean) as Person[];
  if (spouses.length === 1 && p.gender === "female") return [spouses[0], p];
  return [p, ...spouses];
}

/** Tidy family tree: couples side by side, children centred under their parents. */
export function layoutTree(index: FamilyIndex, opts: LayoutOptions) {
  const root = index.byId.get(opts.rootId);
  const nodes: FamilyFlowNode[] = [];
  const edges: FamilyFlowEdge[] = [];
  if (!root) return { nodes, edges };

  const vertical = opts.orientation === "vertical";
  const B = vertical ? CARD_W : CARD_H; // breadth of a card
  const D = vertical ? CARD_H : CARD_W; // depth of a card
  const coupleGap = vertical ? 44 : 34;
  const siblingGap = vertical ? 30 : 18;
  const levelGap = vertical ? 120 : 130;

  const widths = new Map<string, number>();
  const kidsOf = (p: Person, depth: number) => (opts.isOpen(p.id, depth) ? coupleChildren(index, p) : []);

  const unitBreadth = (p: Person) => {
    const n = unitMembers(index, p).length;
    return n * B + (n - 1) * coupleGap;
  };
  const measure = (p: Person, depth: number): number => {
    const kids = kidsOf(p, depth);
    let w = unitBreadth(p);
    if (kids.length) {
      const kidsW = kids.reduce((s, k) => s + measure(k, depth + 1), 0) + siblingGap * (kids.length - 1);
      w = Math.max(w, kidsW);
    }
    widths.set(p.id, w);
    return w;
  };
  measure(root, 0);

  const at = (breadth: number, depthPx: number) => (vertical ? { x: breadth, y: depthPx } : { x: depthPx, y: breadth });

  const place = (p: Person, start: number, depth: number) => {
    const total = widths.get(p.id)!;
    const center = start + total / 2;
    const members = unitMembers(index, p);
    const uB = unitBreadth(p);
    const s = center - uB / 2;
    const depthPx = depth * (D + levelGap);
    const color = branchColor(index, p.id);
    const allKids = coupleChildren(index, p);
    const kids = kidsOf(p, depth);
    const hidden = kids.length ? 0 : allKids.reduce((n, k) => n + 1 + (index.descendantCount.get(k.id) ?? 0), 0);

    members.forEach((m, i) => {
      nodes.push({
        id: m.id,
        type: "person",
        position: at(s + i * (B + coupleGap), depthPx),
        width: CARD_W,
        height: CARD_H,
        data: {
          personId: m.id,
          orientation: opts.orientation,
          depth,
          color,
          isBlood: index.isBlood.get(m.id) !== false,
          childCount: m.id === p.id ? allKids.length : 0,
          hiddenCount: m.id === p.id ? hidden : 0,
          collapsed: m.id === p.id && allKids.length > 0 && kids.length === 0,
        },
      });
    });

    // Marriage connectors: a heart "union" between each consecutive pair.
    let childSource = p.id;
    for (let i = 0; i < members.length - 1; i++) {
      const unionId = `u-${p.id}-${i}`;
      const mid = s + (i + 1) * B + i * coupleGap + coupleGap / 2;
      nodes.push({
        id: unionId,
        type: "union",
        position: at(mid - UNION_SIZE / 2, depthPx + D / 2 - UNION_SIZE / 2),
        width: UNION_SIZE,
        height: UNION_SIZE,
        data: { orientation: opts.orientation, depth, color: MARRIAGE_COLOR },
      });
      const left = members[i];
      const right = members[i + 1];
      edges.push(
        {
          id: `m-${left.id}-${unionId}`,
          source: left.id,
          sourceHandle: "next",
          target: unionId,
          targetHandle: "prev",
          type: "family",
          data: { kind: "marriage", color: MARRIAGE_COLOR, depth, from: left.id, to: right.id },
        },
        {
          id: `m-${unionId}-${right.id}`,
          source: unionId,
          sourceHandle: "next",
          target: right.id,
          targetHandle: "prev",
          type: "family",
          data: { kind: "marriage", color: MARRIAGE_COLOR, depth, from: left.id, to: right.id },
        },
      );
      if (i === 0) childSource = unionId;
    }

    if (!kids.length) return;
    const kidsW = kids.reduce((sum, k) => sum + widths.get(k.id)!, 0) + siblingGap * (kids.length - 1);
    let cursor = center - kidsW / 2;
    for (const kid of kids) {
      place(kid, cursor, depth + 1);
      edges.push({
        id: `l-${p.id}-${kid.id}`,
        source: childSource,
        sourceHandle: "out",
        target: kid.id,
        targetHandle: "in",
        type: "family",
        data: { kind: "lineage", color: branchColor(index, kid.id), depth: depth + 1, from: p.id, to: kid.id },
      });
      cursor += widths.get(kid.id)! + siblingGap;
    }
  };

  place(root, 0, 0);
  return { nodes, edges };
}

/** Radial "map": the root couple in the centre, each generation on a wider ring. */
export function layoutRadial(index: FamilyIndex, opts: Omit<LayoutOptions, "orientation">) {
  const root = index.byId.get(opts.rootId);
  const nodes: FamilyFlowNode[] = [];
  const edges: FamilyFlowEdge[] = [];
  if (!root) return { nodes, edges };

  const kidsOf = (p: Person, depth: number) => (opts.isOpen(p.id, depth) ? coupleChildren(index, p) : []);
  const leaves = new Map<string, number>();
  const countLeaves = (p: Person, depth: number): number => {
    const kids = kidsOf(p, depth);
    const n = kids.length ? kids.reduce((s, k) => s + countLeaves(k, depth + 1), 0) : 1;
    leaves.set(p.id, n);
    return n;
  };
  countLeaves(root, 0);

  type Placed = { p: Person; depth: number; angle: number; span: number; parent: Person | null };
  const placed: Placed[] = [];
  const assign = (p: Person, a0: number, a1: number, depth: number, parent: Person | null) => {
    placed.push({ p, depth, angle: (a0 + a1) / 2, span: a1 - a0, parent });
    const kids = kidsOf(p, depth);
    const total = leaves.get(p.id)!;
    let a = a0;
    for (const kid of kids) {
      const share = ((a1 - a0) * leaves.get(kid.id)!) / total;
      assign(kid, a, a + share, depth + 1, p);
      a += share;
    }
  };
  assign(root, -Math.PI / 2, (3 * Math.PI) / 2, 0, null);

  // Ring radius per depth: wide enough that the tightest node on the ring still fits.
  const maxDepth = Math.max(...placed.map((x) => x.depth));
  const radius: number[] = [0];
  for (let d = 1; d <= maxDepth; d++) {
    const minSpan = Math.min(...placed.filter((x) => x.depth === d).map((x) => x.span));
    const needed = (BUBBLE * 1.08) / Math.max(minSpan, 0.0001);
    radius[d] = Math.max(radius[d - 1] + (d === 1 ? 300 : 230), Math.min(needed, radius[d - 1] + 1400));
  }

  for (const item of placed) {
    const r = radius[item.depth];
    const cx = r * Math.cos(item.angle);
    const cy = r * Math.sin(item.angle);
    const kids = coupleChildren(index, item.p);
    const shown = kidsOf(item.p, item.depth);
    nodes.push({
      id: item.p.id,
      type: "bubble",
      position: { x: cx - BUBBLE / 2, y: cy - BUBBLE / 2 },
      width: BUBBLE,
      height: BUBBLE,
      data: {
        personId: item.p.id,
        spouseIds: item.p.spouseIds.filter((id) => index.byId.has(id)),
        depth: item.depth,
        color: branchColor(index, item.p.id),
        childCount: kids.length,
        collapsed: kids.length > 0 && shown.length === 0,
        hiddenCount: shown.length ? 0 : kids.reduce((n, k) => n + 1 + (index.descendantCount.get(k.id) ?? 0), 0),
      },
    });
    if (item.parent) {
      edges.push({
        id: `r-${item.parent.id}-${item.p.id}`,
        source: item.parent.id,
        sourceHandle: "c",
        target: item.p.id,
        targetHandle: "c",
        type: "family",
        data: { kind: "radial", color: branchColor(index, item.p.id), depth: item.depth, from: item.parent.id, to: item.p.id },
      });
    }
  }
  return { nodes, edges, radius };
}
