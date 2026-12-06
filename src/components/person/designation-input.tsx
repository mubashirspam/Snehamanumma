"use client";

import { Check, ChevronDown, Plus } from "lucide-react";
import { type KeyboardEvent, useId, useMemo, useRef, useState } from "react";
import { designationOptions } from "@/lib/designations";
import { useFamily } from "@/store/family-store";
import { cn } from "../ui/primitives";

/** Pick a designation from the list, or type a new one. */
export function DesignationInput({ value, onChange, className }: { value: string; onChange: (value: string) => void; className?: string }) {
  const index = useFamily();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const options = useMemo(() => designationOptions(index.people), [index.people]);
  const query = value.trim().toLowerCase();
  const exact = options.some((o) => o.label.toLowerCase() === query);
  const matches = query && !exact ? options.filter((o) => o.label.toLowerCase().includes(query)) : options;
  // Typed text that isn't in the list becomes the first choice, so Enter keeps it.
  const items = [...(query && !exact ? [{ label: value.trim(), count: -1 }] : []), ...matches];

  const choose = (label: string) => {
    onChange(label);
    setOpen(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % Math.max(items.length, 1));
    } else if (e.key === "Enter" && open && items[active]) {
      e.preventDefault();
      choose(items[active].label);
    } else if (e.key === "Escape" && open) {
      e.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <input
        ref={inputRef}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && items[active] ? `${listId}-${active}` : undefined}
        className={cn(className, "pr-10")}
        value={value}
        placeholder="Pick or type, e.g. Teacher"
        onChange={(e) => {
          onChange(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label="Show designations"
        onMouseDown={(e) => {
          e.preventDefault();
          setOpen((o) => !o);
          inputRef.current?.focus();
        }}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-ink"
      >
        <ChevronDown size={16} className={cn("transition-transform", open && "rotate-180")} />
      </button>
      {open && items.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="scroll-thin absolute inset-x-0 top-full z-50 mt-1 max-h-60 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-2xl"
        >
          {items.map((o, i) => {
            const selected = o.label.toLowerCase() === query;
            return (
              <li
                key={`${o.count < 0 ? "new" : "opt"}-${o.label}`}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={selected}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(o.label);
                }}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm",
                  i === active ? "bg-accent-soft text-accent" : "text-ink",
                )}
              >
                {o.count < 0 ? <Plus size={14} /> : selected ? <Check size={14} /> : <span className="w-3.5" />}
                <span className="flex-1 truncate">{o.count < 0 ? `Add “${o.label}”` : o.label}</span>
                {o.count > 0 && <span className="text-xs text-muted">{o.count}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
