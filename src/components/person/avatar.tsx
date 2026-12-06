"use client";

import { Mars, Venus } from "lucide-react";
import { initials } from "@/lib/family";
import type { Person } from "@/lib/types";
import { cn } from "../ui/primitives";

const MALE_GRADIENTS = [
  ["#3b82f6", "#1e40af"], ["#0ea5e9", "#1d4ed8"], ["#6366f1", "#1e3a8a"], ["#2563eb", "#0f766e"],
];
const FEMALE_GRADIENTS = [
  ["#ec4899", "#9d174d"], ["#f472b6", "#be185d"], ["#e879f9", "#a21caf"], ["#fb7185", "#be123c"],
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function Avatar({
  person,
  size = 44,
  ring = true,
  className,
}: {
  person: Pick<Person, "id" | "name" | "gender" | "photo" | "dod">;
  size?: number;
  ring?: boolean;
  className?: string;
}) {
  const male = person.gender === "male";
  const grads = male ? MALE_GRADIENTS : FEMALE_GRADIENTS;
  const [a, b] = grads[hash(person.id) % grads.length];
  return (
    <span
      className={cn("relative inline-flex shrink-0 select-none items-center justify-center rounded-full", className)}
      style={{
        width: size,
        height: size,
        boxShadow: ring ? `0 0 0 2px var(--surface), 0 0 0 ${size > 60 ? 4 : 3.5}px var(--${male ? "male" : "female"})` : undefined,
      }}
    >
      {person.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={person.photo}
          alt={person.name}
          className={cn("h-full w-full rounded-full object-cover", person.dod && "grayscale")}
        />
      ) : (
        <span
          className={cn("flex h-full w-full items-center justify-center rounded-full font-semibold text-white", person.dod && "grayscale-[0.7]")}
          style={{ background: `linear-gradient(135deg, ${a}, ${b})`, fontSize: size * 0.36 }}
          aria-label={person.name}
        >
          {initials(person.name)}
        </span>
      )}
      {size >= 36 && (
        <span
          className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full border-2 border-surface text-white"
          style={{ width: size * 0.36, height: size * 0.36, background: `var(--${male ? "male" : "female"})` }}
          title={male ? "Male" : "Female"}
        >
          {male ? <Mars size={size * 0.2} strokeWidth={3} /> : <Venus size={size * 0.2} strokeWidth={3} />}
        </span>
      )}
    </span>
  );
}

export function GenderTag({ gender }: { gender: Person["gender"] }) {
  const male = gender === "male";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        male ? "bg-male-soft text-male" : "bg-female-soft text-female",
      )}
    >
      {male ? <Mars size={12} /> : <Venus size={12} />}
      {male ? "Male" : "Female"}
    </span>
  );
}

export function PersonChip({ person, onClick, sub }: { person: Person; onClick?: () => void; sub?: string }) {
  return (
    <button
      onClick={onClick}
      className="group flex min-h-12 w-full items-center gap-3 rounded-xl border border-line bg-surface px-2.5 py-2 text-left transition hover:-translate-y-0.5 hover:shadow-card"
    >
      <Avatar person={person} size={36} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium group-hover:text-accent">{person.name}</span>
        {sub && <span className="block truncate text-xs text-muted">{sub}</span>}
      </span>
    </button>
  );
}
