"use client";

import { Handle, type NodeProps, Position } from "@xyflow/react";
import { Cake, ChevronDown, ChevronRight, ChevronUp, Heart } from "lucide-react";
import { createContext, memo, useContext } from "react";
import { ageLabel, formatDate, isFullDate, lifespan, nextBirthday } from "@/lib/dates";
import { BUBBLE, CARD_H, CARD_W, type BubbleFlowNode, type PersonFlowNode, type UnionFlowNode } from "@/lib/layout";
import type { EdgeStyle } from "@/lib/types";
import { useFamily } from "@/store/family-store";
import { Avatar } from "../person/avatar";
import { cn } from "../ui/primitives";

export interface CanvasContextValue {
  /** People on the highlighted lineage (empty = nothing selected). */
  highlight: Set<string>;
  selectedId: string | null;
  edgeStyle: EdgeStyle;
  animations: boolean;
  toggle: (personId: string) => void;
}

export const CanvasContext = createContext<CanvasContextValue>({
  highlight: new Set(),
  selectedId: null,
  edgeStyle: "curved",
  animations: true,
  toggle: () => {},
});

const delay = (depth: number, animations: boolean) => (animations ? { animationDelay: `${Math.min(depth, 6) * 110}ms` } : undefined);

function PersonNodeImpl({ data }: NodeProps<PersonFlowNode>) {
  const index = useFamily();
  const { highlight, selectedId, toggle, animations } = useContext(CanvasContext);
  const p = index.byId.get(data.personId);
  if (!p) return null;
  const vertical = data.orientation === "vertical";
  const dim = highlight.size > 0 && !highlight.has(p.id);
  const selected = selectedId === p.id;
  const bday = p.dod ? null : nextBirthday(p.dob);
  const soon = bday && bday.days <= 7;
  const male = p.gender === "male";

  return (
    <div className="anim-node" style={delay(data.depth, animations)}>
      <Handle type="target" id="in" position={vertical ? Position.Top : Position.Left} />
      <Handle type="source" id="out" position={vertical ? Position.Bottom : Position.Right} />
      <Handle type="target" id="prev" position={vertical ? Position.Left : Position.Top} />
      <Handle type="source" id="next" position={vertical ? Position.Right : Position.Bottom} />
      <div
        className={cn(
          "group relative flex items-center gap-3 overflow-hidden rounded-2xl border bg-surface px-3 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl",
          selected ? "pulse-ring border-transparent" : "border-line",
          dim && "opacity-35 saturate-50",
          p.dod && "bg-surface-2",
        )}
        style={{
          width: CARD_W,
          height: CARD_H,
          boxShadow: selected ? `0 0 0 3px ${data.color}, var(--shadow)` : "var(--shadow)",
          ["--ring" as string]: data.color,
        }}
      >
        {/* gender accent bar + branch tint */}
        <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: `var(--${male ? "male" : "female"})` }} />
        <span
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ background: `linear-gradient(120deg, ${data.color}, transparent 60%)` }}
        />
        <Avatar person={p} size={52} />
        <div className="relative min-w-0 flex-1">
          <div className="truncate text-[14px] font-semibold leading-tight" title={p.name}>
            {p.name}
          </div>
          <div className="mt-0.5 truncate text-xs text-muted">
            {p.dod ? `Late · ${lifespan(p.dob, p.dod)}` : isFullDate(p.dob) ? `${ageLabel(p.dob)} · ${formatDate(p.dob, false)}` : ageLabel(p.dob)}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
            <span className="rounded-md bg-surface-2 px-1.5 py-0.5 font-medium">G{index.generation.get(p.id) ?? "–"}</span>
            {p.occupation ? <span className="truncate">{p.occupation}</span> : !data.isBlood && <span className="truncate">{p.house}</span>}
            {soon && (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-gold-soft px-1.5 py-0.5 font-medium text-gold">
                <Cake size={11} /> {bday!.days === 0 ? "Today" : `${bday!.days}d`}
              </span>
            )}
          </div>
        </div>
      </div>
      {data.childCount > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggle(p.id);
          }}
          className={cn(
            "nodrag absolute z-10 flex h-7 items-center gap-1 rounded-full border border-line bg-surface px-2 text-[11px] font-semibold shadow-card transition hover:scale-110",
            vertical ? "-bottom-3.5 left-1/2 -translate-x-1/2" : "-right-3.5 top-1/2 -translate-y-1/2",
          )}
          style={{ color: data.color }}
          aria-label={data.collapsed ? `Show ${p.name}'s family` : `Hide ${p.name}'s family`}
          title={data.collapsed ? "Expand" : "Collapse"}
        >
          {data.collapsed ? (
            <>
              {vertical ? <ChevronDown size={13} /> : <ChevronRight size={13} />}+{data.hiddenCount}
            </>
          ) : vertical ? (
            <ChevronUp size={13} />
          ) : (
            <ChevronDown size={13} className="-rotate-90" />
          )}
        </button>
      )}
    </div>
  );
}

function UnionNodeImpl({ data }: NodeProps<UnionFlowNode>) {
  const { animations } = useContext(CanvasContext);
  const vertical = data.orientation === "vertical";
  return (
    <div className="anim-node" style={delay(data.depth, animations)}>
      <Handle type="target" id="prev" position={vertical ? Position.Left : Position.Top} />
      <Handle type="source" id="next" position={vertical ? Position.Right : Position.Bottom} />
      <Handle type="source" id="out" position={vertical ? Position.Bottom : Position.Right} />
      <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-gold bg-surface text-gold shadow-card">
        <Heart size={12} fill="currentColor" className="heart-beat" />
      </div>
    </div>
  );
}

function BubbleNodeImpl({ data }: NodeProps<BubbleFlowNode>) {
  const index = useFamily();
  const { highlight, selectedId, toggle, animations } = useContext(CanvasContext);
  const p = index.byId.get(data.personId);
  if (!p) return null;
  const spouse = data.spouseIds[0] ? index.byId.get(data.spouseIds[0]) : undefined;
  const dim = highlight.size > 0 && !highlight.has(p.id);
  const selected = selectedId === p.id || (spouse && selectedId === spouse.id);
  const size = data.depth === 0 ? 76 : 62;

  return (
    <div className="anim-node relative flex flex-col items-center" style={{ width: BUBBLE, height: BUBBLE, ...delay(data.depth, animations) }}>
      <Handle type="target" id="c" position={Position.Top} style={{ top: 4 + size / 2, left: "50%" }} />
      <Handle type="source" id="c" position={Position.Bottom} style={{ top: 4 + size / 2, left: "50%" }} />
      <div className={cn("relative mt-1 transition-all duration-300 hover:scale-110", dim && "opacity-30 saturate-50")}>
        <span
          className={cn("absolute -inset-1.5 rounded-full", selected && "pulse-ring")}
          style={{ border: `3px solid ${data.color}`, ["--ring" as string]: data.color }}
        />
        <Avatar person={p} size={size} ring={false} />
        {spouse && (
          <span className="absolute -bottom-1 -right-4">
            <Avatar person={spouse} size={size * 0.5} ring />
          </span>
        )}
      </div>
      <div className={cn("mt-2.5 w-[132px] text-center leading-tight", dim && "opacity-40")}>
        <div className="truncate rounded-md bg-surface/85 px-1 text-[12px] font-semibold backdrop-blur-sm">{p.name}</div>
        {data.depth <= 1 && spouse && <div className="truncate text-[10px] text-muted">& {spouse.name}</div>}
      </div>
      {data.childCount > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggle(p.id);
          }}
          className="nodrag absolute right-1 top-0 flex h-6 min-w-6 items-center justify-center rounded-full border border-line bg-surface px-1 text-[10px] font-bold shadow-card hover:scale-110"
          style={{ color: data.color }}
          title={data.collapsed ? "Expand" : "Collapse"}
          aria-label={data.collapsed ? `Show ${p.name}'s family` : `Hide ${p.name}'s family`}
        >
          {data.collapsed ? `+${data.hiddenCount}` : "−"}
        </button>
      )}
    </div>
  );
}

export const PersonNode = memo(PersonNodeImpl);
export const UnionNode = memo(UnionNodeImpl);
export const BubbleNode = memo(BubbleNodeImpl);

export const nodeTypes = { person: PersonNode, union: UnionNode, bubble: BubbleNode };
