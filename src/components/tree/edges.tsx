"use client";

import { type EdgeProps, getBezierPath, getSmoothStepPath, getStraightPath } from "@xyflow/react";
import { memo, useContext } from "react";
import type { FamilyFlowEdge } from "@/lib/layout";
import { CanvasContext } from "./nodes";

/** Curve that leaves the parent and enters the child along the radial direction. */
function radialPath(sx: number, sy: number, tx: number, ty: number) {
  const rs = Math.hypot(sx, sy);
  const rt = Math.hypot(tx, ty);
  const k = (rt - rs) * 0.5;
  const as = rs < 1 ? Math.atan2(ty, tx) : Math.atan2(sy, sx);
  const at = Math.atan2(ty, tx);
  const c1x = sx + Math.cos(as) * k;
  const c1y = sy + Math.sin(as) * k;
  const c2x = tx - Math.cos(at) * k;
  const c2y = ty - Math.sin(at) * k;
  return `M ${sx},${sy} C ${c1x},${c1y} ${c2x},${c2y} ${tx},${ty}`;
}

function FamilyEdgeImpl(props: EdgeProps<FamilyFlowEdge>) {
  const { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data } = props;
  const { highlight, edgeStyle, animations } = useContext(CanvasContext);
  if (!data) return null;

  let path: string;
  if (data.kind === "marriage") {
    [path] = getStraightPath({ sourceX, sourceY, targetX, targetY });
  } else if (data.kind === "radial") {
    path = radialPath(sourceX, sourceY, targetX, targetY);
  } else if (edgeStyle === "step") {
    [path] = getSmoothStepPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, borderRadius: 18 });
  } else {
    [path] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, curvature: 0.35 });
  }

  const on = highlight.size > 0 && highlight.has(data.from) && highlight.has(data.to);
  const dim = highlight.size > 0 && !on;
  const delay = animations ? `${Math.min(data.depth, 6) * 110 + 120}ms` : undefined;

  if (data.kind === "marriage") {
    return (
      <path
        d={path}
        fill="none"
        stroke={data.color}
        strokeWidth={on ? 3 : 2}
        strokeDasharray="5 4"
        strokeOpacity={dim ? 0.25 : 0.9}
        className="transition-[stroke-opacity] duration-300"
      />
    );
  }

  return (
    <g>
      {on && <path d={path} fill="none" stroke={data.color} strokeWidth={10} strokeOpacity={0.18} strokeLinecap="round" />}
      <path
        d={path}
        fill="none"
        stroke={data.color}
        strokeWidth={on ? 3.2 : 2}
        strokeOpacity={dim ? 0.16 : 0.8}
        strokeLinecap="round"
        pathLength={1}
        className="edge-draw transition-[stroke-opacity] duration-300"
        style={{ animationDelay: delay }}
      />
      {on && (
        <>
          <path d={path} fill="none" stroke="white" strokeOpacity={0.85} strokeWidth={1.6} strokeLinecap="round" className="edge-flow" />
          <circle r={4.5} fill={data.color} stroke="white" strokeWidth={1.5}>
            <animateMotion dur="2.2s" repeatCount="indefinite" path={path} />
          </circle>
        </>
      )}
    </g>
  );
}

export const FamilyEdge = memo(FamilyEdgeImpl);
export const edgeTypes = { family: FamilyEdge };
