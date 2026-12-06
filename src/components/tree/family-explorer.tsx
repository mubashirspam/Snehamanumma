"use client";

import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  type Node,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import {
  ArrowDownFromLine,
  ArrowRightFromLine,
  ChevronsDownUp,
  ChevronsUpDown,
  Heart,
  Info,
  Mars,
  Spline,
  Venus,
  Waypoints,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BRANCH_COLORS, branchColor } from "@/lib/colors";
import { type FamilyIndex, bloodAnchor, lineage } from "@/lib/family";
import { type FamilyFlowNode, layoutRadial, layoutTree } from "@/lib/layout";
import { useFamily, useFamilyStore } from "@/store/family-store";
import { useUi } from "@/store/ui-store";
import { Avatar } from "../person/avatar";
import { PersonPicker } from "../person/person-picker";
import { Segmented, cn } from "../ui/primitives";
import { edgeTypes } from "./edges";
import { CanvasContext, type CanvasContextValue, nodeTypes } from "./nodes";

type Mode = "tree" | "map";

export function FamilyExplorer({ mode }: { mode: Mode }) {
  return (
    <ReactFlowProvider>
      <Explorer mode={mode} />
    </ReactFlowProvider>
  );
}

/** Ancestors that must be open for `id` to be visible, plus which branch it lives in. */
function pathToReveal(index: FamilyIndex, id: string) {
  const person = index.byId.get(id);
  if (!person) return null;
  const anchor = bloodAnchor(index, person);
  const line = lineage(index, anchor).filter((p) => p.id !== anchor.id);
  return { openIds: line.map((p) => p.id), anchorId: anchor.id, branch: index.branchOf.get(person.id) ?? null };
}

function Explorer({ mode }: { mode: Mode }) {
  const index = useFamily();
  const settings = useFamilyStore((s) => s.settings);
  const setSettings = useFamilyStore((s) => s.setSettings);
  const openPerson = useUi((s) => s.openPerson);
  const flow = useReactFlow();

  const initialFocus = useUi.getState().focus;
  const initialReveal = initialFocus ? pathToReveal(index, initialFocus.id) : null;

  const [branchId, setBranchId] = useState<string>("all");
  const [depth, setDepth] = useState(() => (mode === "map" ? 5 : settings.defaultDepth));
  const [overrides, setOverrides] = useState<Map<string, boolean>>(
    () => new Map((initialReveal?.openIds ?? []).map((id) => [id, true])),
  );
  const [selectedId, setSelectedId] = useState<string | null>(initialFocus?.id ?? null);
  const [legendOpen, setLegendOpen] = useState(false);
  const pending = useRef<string | null>(initialFocus?.id ?? null);
  const justFocused = useRef(false);

  const orientation = settings.orientation;
  const rootId = branchId === "all" ? index.rootId : branchId;

  const layout = useMemo(() => {
    if (!rootId) return { nodes: [] as FamilyFlowNode[], edges: [] };
    const isOpen = (id: string, d: number) => overrides.get(id) ?? d + 1 < depth;
    return mode === "map" ? layoutRadial(index, { rootId, isOpen }) : layoutTree(index, { rootId, orientation, isOpen });
  }, [index, rootId, overrides, depth, orientation, mode]);

  const highlight = useMemo(() => {
    const set = new Set<string>();
    const p = selectedId ? index.byId.get(selectedId) : undefined;
    if (!p) return set;
    for (const x of lineage(index, p)) set.add(x.id);
    set.add(p.id);
    for (const s of p.spouseIds) set.add(s);
    return set;
  }, [index, selectedId]);

  const toggle = useCallback(
    (personId: string) => {
      const node = layout.nodes.find((n) => n.id === personId);
      const collapsed = node && "collapsed" in node.data ? node.data.collapsed : false;
      setOverrides((prev) => new Map(prev).set(personId, collapsed));
    },
    [layout.nodes],
  );

  const ctx: CanvasContextValue = useMemo(
    () => ({ highlight, selectedId, edgeStyle: settings.edgeStyle, animations: settings.animations, toggle }),
    [highlight, selectedId, settings.edgeStyle, settings.animations, toggle],
  );

  // Fly to people requested from search, the profile drawer or the command palette.
  useEffect(() => {
    useUi.setState({ focus: null });
    return useUi.subscribe((state, prev) => {
      if (!state.focus || state.focus === prev.focus) return;
      const reveal = pathToReveal(index, state.focus.id);
      if (!reveal) return;
      if (branchId !== "all" && reveal.branch !== branchId) setBranchId("all");
      setOverrides((prevMap) => {
        const next = new Map(prevMap);
        reveal.openIds.forEach((id) => next.set(id, true));
        return next;
      });
      setSelectedId(state.focus.id);
      pending.current = state.focus.id;
      useUi.setState({ focus: null });
    });
  }, [index, branchId]);

  useEffect(() => {
    const id = pending.current;
    if (!id) return;
    const target = layout.nodes.find((n) => n.id === id) ?? layout.nodes.find((n) => n.id === pathToReveal(index, id)?.anchorId);
    if (!target) return;
    justFocused.current = true;
    // Keep `pending` until the camera has actually moved: re-renders may cancel this timer.
    const timer = window.setTimeout(() => {
      if (!flow.viewportInitialized) return;
      pending.current = null;
      flow.setCenter(target.position.x + (target.width ?? 0) / 2, target.position.y + (target.height ?? 0) / 2, {
        zoom: mode === "map" ? 1 : 1.05,
        duration: 900,
      });
      window.setTimeout(() => (justFocused.current = false), 1200);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [layout.nodes, flow, mode, index]);

  // Re-frame when the shape of the tree changes.
  const frame = useCallback(() => {
    if (pending.current || justFocused.current) return;
    if (mode === "map") {
      const firstRings = layout.nodes.filter((n) => (n.data as { depth: number }).depth <= 1);
      flow.fitView({ nodes: firstRings.map((n) => ({ id: n.id })), padding: 0.25, maxZoom: 0.95, duration: 600 });
      return;
    }
    // The tree is very wide: start at the founding couple, readable, with the next generation in view.
    const anchor = layout.nodes.find((n) => n.id === `u-${rootId}-0`) ?? layout.nodes.find((n) => n.id === rootId);
    if (!anchor) return;
    const vertical = orientation === "vertical";
    flow.setCenter(anchor.position.x + (vertical ? 0 : 340), anchor.position.y + (vertical ? 190 : 0), { zoom: window.innerWidth < 640 ? 0.5 : 0.72, duration: 700 });
  }, [flow, layout.nodes, mode, rootId, orientation]);
  const frameRef = useRef(frame);
  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);
  useEffect(() => {
    const t = window.setTimeout(() => frameRef.current(), 300);
    return () => window.clearTimeout(t);
  }, [rootId, orientation, mode]);

  const onNodeClick = useCallback(
    (_: unknown, node: Node) => {
      if (node.type === "union") return;
      setSelectedId(node.id);
      openPerson(node.id);
    },
    [openPerson],
  );

  const shownPeople = layout.nodes.filter((n) => n.type !== "union").length + (mode === "map" ? layout.nodes.reduce((s, n) => s + ((n.data as { spouseIds?: string[] }).spouseIds?.length ?? 0), 0) : 0);
  const selected = selectedId ? index.byId.get(selectedId) : undefined;

  return (
    <CanvasContext.Provider value={ctx}>
      <div className="relative h-full w-full">
        <ReactFlow
          nodes={layout.nodes}
          edges={layout.edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodeClick={onNodeClick}
          onPaneClick={() => setSelectedId(null)}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          minZoom={0.04}
          maxZoom={2.2}
          proOptions={{ hideAttribution: true }}
          zoomOnDoubleClick={false}
          onlyRenderVisibleElements={layout.nodes.length > 400}
        >
          <Background variant={BackgroundVariant.Dots} gap={22} size={1.6} color="var(--grid)" />

          {/* Toolbar */}
          <Panel position="top-left" className="!m-3 max-w-[calc(100%-1.5rem)]">
            <div className="glass scroll-thin flex items-center gap-2 overflow-x-auto rounded-2xl p-2 shadow-card">
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="h-11 shrink-0 rounded-xl border border-line bg-surface px-3 text-sm font-medium outline-none"
                aria-label="Branch"
              >
                <option value="all">Whole family</option>
                {index.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}&apos;s branch
                  </option>
                ))}
              </select>
              <Segmented
                layoutId={`${mode}-depth`}
                value={String(Math.min(depth, 5))}
                onChange={(v) => {
                  setDepth(Number(v));
                  setOverrides(new Map());
                }}
                options={[2, 3, 4, 5].map((n) => ({ value: String(n), label: n === 5 ? "All" : `${n}G`, title: `Show ${n} generations` }))}
                className="shrink-0"
              />
              {mode === "tree" && (
                <>
                  <Segmented
                    layoutId="orient"
                    value={orientation}
                    onChange={(v) => setSettings({ orientation: v })}
                    options={[
                      { value: "vertical", label: <ArrowDownFromLine size={16} />, title: "Top to bottom" },
                      { value: "horizontal", label: <ArrowRightFromLine size={16} />, title: "Left to right" },
                    ]}
                    className="shrink-0"
                  />
                  <Segmented
                    layoutId="edge"
                    value={settings.edgeStyle}
                    onChange={(v) => setSettings({ edgeStyle: v })}
                    options={[
                      { value: "curved", label: <Spline size={16} />, title: "Curved lines" },
                      { value: "step", label: <Waypoints size={16} />, title: "Flowchart lines" },
                    ]}
                    className="shrink-0"
                  />
                </>
              )}
              <button
                onClick={() => {
                  setDepth(6);
                  setOverrides(new Map());
                }}
                className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm hover:bg-surface-2"
                title="Expand everyone"
              >
                <ChevronsUpDown size={16} /> <span className="hidden xl:inline">Expand</span>
              </button>
              <button
                onClick={() => {
                  setDepth(2);
                  setOverrides(new Map());
                  setSelectedId(null);
                }}
                className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm hover:bg-surface-2"
                title="Collapse to the first two generations"
              >
                <ChevronsDownUp size={16} /> <span className="hidden xl:inline">Collapse</span>
              </button>
              <PersonPicker
                value={null}
                onChange={(id) => id && useUi.getState().focusPerson(id)}
                placeholder="Find & fly to…"
                className="w-56 shrink-0"
              />
            </div>
          </Panel>

          {/* Selected lineage banner */}
          <Panel position="top-center" className="!mt-[84px]">
            <AnimatePresence>
              {selected && (
                <motion.div
                  initial={{ y: -10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -10, opacity: 0 }}
                  className="glass flex items-center gap-2 rounded-full py-1 pl-1 pr-1 text-sm shadow-card"
                >
                  <Avatar person={selected} size={30} ring={false} />
                  <span className="font-medium">Lineage of {selected.name.split(" ")[0]}</span>
                  <button onClick={() => setSelectedId(null)} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface-2" aria-label="Clear highlight">
                    <X size={14} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </Panel>

          {/* Legend */}
          <Panel position="bottom-left" className="!mb-24 !ml-16 lg:!mb-3">
            <div className="glass overflow-hidden rounded-2xl text-xs shadow-card">
              <button onClick={() => setLegendOpen((o) => !o)} className="flex h-10 w-full items-center gap-2 px-3 font-medium">
                <Info size={14} /> Legend · {shownPeople} shown
              </button>
              <AnimatePresence initial={false}>
                {legendOpen && (
                  <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                    <div className="grid gap-1.5 px-3 pb-3">
                      <span className="flex items-center gap-2"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-male text-white"><Mars size={11} /></span> Male</span>
                      <span className="flex items-center gap-2"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-female text-white"><Venus size={11} /></span> Female</span>
                      <span className="flex items-center gap-2"><Heart size={14} className="text-gold" fill="currentColor" /> Married (dashed gold line)</span>
                      <span className="mt-1 font-semibold text-muted">Branches (line colour)</span>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                        {index.branches.map((b, i) => (
                          <button key={b.id} onClick={() => setBranchId(b.id)} className="flex items-center gap-1.5 truncate text-left hover:text-accent">
                            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: BRANCH_COLORS[i % BRANCH_COLORS.length] }} />
                            {b.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Panel>

          <Controls position="bottom-left" showInteractive={false} className="!mb-24 lg:!mb-3" />
          {settings.showMiniMap && (
            <MiniMap
              position="bottom-right"
              pannable
              zoomable
              className="!hidden md:!block"
              style={{ width: 190, height: 130 }}
              nodeBorderRadius={8}
              nodeColor={(n) =>
                n.type === "union"
                  ? "var(--gold)"
                  : n.type === "bubble"
                    ? branchColor(index, n.id)
                    : index.byId.get(n.id)?.gender === "male"
                      ? "var(--male)"
                      : "var(--female)"
              }
            />
          )}
        </ReactFlow>
        <div className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-bg/60 to-transparent lg:hidden")} />
      </div>
    </CanvasContext.Provider>
  );
}
