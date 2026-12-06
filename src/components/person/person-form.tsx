"use client";

import { Camera, Mars, Trash2, Venus, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type FormEvent, type ReactNode, useRef, useState } from "react";
import { compareDates, isFullDate, UNKNOWN_DATE, yearOf } from "@/lib/dates";
import type { Gender, Person } from "@/lib/types";
import { useFamily, useFamilyStore } from "@/store/family-store";
import { type FormState, useUi } from "@/store/ui-store";
import { Button, cn } from "../ui/primitives";
import { Avatar } from "./avatar";
import { DesignationInput } from "./designation-input";
import { PersonPicker } from "./person-picker";

/** Shrink an uploaded photo to a small square JPEG so it fits in localStorage. */
async function resizePhoto(file: File, size = 256): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const side = Math.min(img.width, img.height);
    ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function PersonForm() {
  const form = useUi((s) => s.form);
  const close = useUi((s) => s.closeForm);
  return (
    <AnimatePresence>
      {form && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="scroll-thin max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-line bg-surface shadow-2xl sm:rounded-3xl"
          >
            <FormBody key={JSON.stringify(form)} form={form} onClose={close} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}

const input = "h-12 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition focus:border-accent";

function FormBody({ form, onClose }: { form: FormState; onClose: () => void }) {
  const index = useFamily();
  const addPerson = useFamilyStore((s) => s.addPerson);
  const updatePerson = useFamilyStore((s) => s.updatePerson);
  const openPerson = useUi((s) => s.openPerson);
  const fileRef = useRef<HTMLInputElement>(null);

  const editing = form.mode === "edit" ? index.byId.get(form.personId) : undefined;
  const preset = form.mode === "add" ? form.preset : undefined;
  const spouseOf = preset?.spouseOf ? index.byId.get(preset.spouseOf) : undefined;

  const [draft, setDraft] = useState<Omit<Person, "id">>(() =>
    editing
      ? { ...editing }
      : {
          name: "",
          gender: preset?.gender ?? "male",
          dob: "",
          dod: null,
          photo: null,
          house: spouseOf ? "" : (preset?.fatherId && index.byId.get(preset.fatherId)?.house) || "",
          occupation: "",
          location: "",
          phone: "",
          bio: "",
          fatherId: preset?.fatherId ?? null,
          motherId: preset?.motherId ?? null,
          spouseIds: spouseOf ? [spouseOf.id] : [],
        },
  );
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const title = editing
    ? `Edit ${editing.name}`
    : spouseOf
      ? `Add ${spouseOf.gender === "male" ? "wife" : "husband"} of ${spouseOf.name}`
      : preset?.fatherId || preset?.motherId
        ? "Add a child"
        : "Add a family member";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return setError("Please enter a name.");
    if (draft.dob && !/^\d{4}(-\d{2}-\d{2})?$/.test(draft.dob)) return setError("Please choose a date of birth, or type just the year.");
    if (yearOf(draft.dob) && yearOf(draft.dod) && compareDates(draft.dod!, draft.dob) < 0) return setError("Date of passing can't be before the date of birth.");
    const clean = {
      ...draft,
      name: draft.name.trim(),
      dod: draft.dod || null,
      house: draft.house?.trim() || undefined,
      occupation: draft.occupation?.trim() || undefined,
      location: draft.location?.trim() || undefined,
      phone: draft.phone?.trim() || undefined,
      bio: draft.bio?.trim() || undefined,
    };
    if (editing) {
      updatePerson(editing.id, clean);
      onClose();
      openPerson(editing.id);
    } else {
      const id = addPerson(clean);
      onClose();
      openPerson(id);
    }
  };

  const spouseId = draft.spouseIds[0] ?? null;

  return (
    <form onSubmit={submit}>
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface/95 px-5 py-4 backdrop-blur">
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        <button type="button" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-surface-2" aria-label="Close">
          <X size={18} />
        </button>
      </div>

      <div className="grid gap-4 p-5 sm:grid-cols-2">
        {/* Photo + gender */}
        <div className="flex items-center gap-4 sm:col-span-2">
          <Avatar person={{ id: editing?.id ?? "new", name: draft.name || "?", gender: draft.gender, photo: draft.photo, dod: draft.dod }} size={84} />
          <div className="flex flex-col gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) set("photo", await resizePhoto(file));
                e.target.value = "";
              }}
            />
            <div className="flex gap-2">
              <Button type="button" size="sm" onClick={() => fileRef.current?.click()}>
                <Camera size={16} /> {draft.photo ? "Change photo" : "Upload photo"}
              </Button>
              {draft.photo && (
                <Button type="button" size="sm" variant="ghost" onClick={() => set("photo", null)} aria-label="Remove photo">
                  <Trash2 size={16} />
                </Button>
              )}
            </div>
            <div className="flex gap-2" role="radiogroup" aria-label="Gender">
              {(["male", "female"] as Gender[]).map((g) => (
                <button
                  type="button"
                  key={g}
                  role="radio"
                  aria-checked={draft.gender === g}
                  onClick={() => set("gender", g)}
                  className={cn(
                    "flex h-10 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition",
                    draft.gender === g
                      ? g === "male"
                        ? "border-male bg-male-soft text-male"
                        : "border-female bg-female-soft text-female"
                      : "border-line text-muted",
                  )}
                >
                  {g === "male" ? <Mars size={15} /> : <Venus size={15} />}
                  {g === "male" ? "Male" : "Female"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <Field label="Full name *" className="sm:col-span-2">
          <input className={input} value={draft.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Fathima Hana" autoFocus />
        </Field>
        <Field label="Date of birth">
          <div className="flex gap-2">
            <input
              type="date"
              className={input}
              value={isFullDate(draft.dob) ? draft.dob : ""}
              onChange={(e) => set("dob", e.target.value)}
              aria-label="Date of birth"
            />
            <input
              inputMode="numeric"
              maxLength={4}
              className={cn(input, "w-24 shrink-0")}
              value={isFullDate(draft.dob) ? "" : draft.dob}
              onChange={(e) => set("dob", e.target.value.replace(/\D/g, ""))}
              placeholder="Year"
              aria-label="Birth year, if the exact date isn't known"
              title="Only know the year? Type it here."
            />
          </div>
        </Field>
        <Field label="Passed away">
          <div className="flex gap-2">
            <label className={cn(input, "flex w-auto shrink-0 cursor-pointer items-center gap-2")}>
              <input
                type="checkbox"
                checked={!!draft.dod}
                onChange={(e) => set("dod", e.target.checked ? UNKNOWN_DATE : null)}
                className="accent-[var(--accent)]"
              />
              Late
            </label>
            {draft.dod && (
              <input
                type="date"
                className={input}
                value={isFullDate(draft.dod) ? draft.dod : ""}
                onChange={(e) => set("dod", e.target.value || UNKNOWN_DATE)}
                aria-label="Date of passing (leave empty if not known)"
                title="Leave empty if the date isn't known"
              />
            )}
          </div>
        </Field>
        <Field label="House name">
          <input className={input} value={draft.house ?? ""} onChange={(e) => set("house", e.target.value)} placeholder="e.g. Puthiyaveettil" />
        </Field>
        <Field label="Lives in">
          <input className={input} value={draft.location ?? ""} onChange={(e) => set("location", e.target.value)} placeholder="e.g. Kozhikode" />
        </Field>
        <Field label="Designation">
          <DesignationInput className={input} value={draft.occupation ?? ""} onChange={(v) => set("occupation", v)} />
        </Field>
        <Field label="Phone">
          <input className={input} value={draft.phone ?? ""} onChange={(e) => set("phone", e.target.value)} placeholder="+91 …" inputMode="tel" />
        </Field>

        <PersonPicker label="Father" value={draft.fatherId} onChange={(id) => set("fatherId", id)} gender="male" exclude={editing ? [editing.id] : []} placeholder="Choose father" />
        <PersonPicker label="Mother" value={draft.motherId} onChange={(id) => set("motherId", id)} gender="female" exclude={editing ? [editing.id] : []} placeholder="Choose mother" />
        <PersonPicker
          className="sm:col-span-2"
          label={draft.gender === "male" ? "Wife" : "Husband"}
          value={spouseId}
          onChange={(id) => set("spouseIds", id ? [id, ...draft.spouseIds.slice(1).filter((x) => x !== id)] : draft.spouseIds.slice(1))}
          gender={draft.gender === "male" ? "female" : "male"}
          exclude={editing ? [editing.id] : []}
          placeholder={`Choose ${draft.gender === "male" ? "wife" : "husband"} (optional)`}
        />

        <Field label="Short note about them" className="sm:col-span-2">
          <textarea
            className={cn(input, "h-24 resize-none py-3")}
            value={draft.bio ?? ""}
            onChange={(e) => set("bio", e.target.value)}
            placeholder="A line or two — what they love, a memory…"
          />
        </Field>
      </div>

      <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-line bg-surface/95 px-5 py-4 backdrop-blur">
        <span className="text-sm text-danger" role="alert">{error}</span>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">{editing ? "Save changes" : "Add to family"}</Button>
        </div>
      </div>
    </form>
  );
}
