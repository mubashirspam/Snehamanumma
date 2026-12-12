"use client";

import { Download, FileSpreadsheet, Monitor, Moon, RotateCcw, Sun, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { type ReactNode, useRef, useState } from "react";
import { importFamilySheets } from "@/lib/import-sheet";
import type { Person } from "@/lib/types";
import { saveFamilyName } from "@/app/actions/family";
import { canEditTree, canManageUsers } from "@/lib/roles";
import { useFamily, useFamilyStore } from "@/store/family-store";
import { useViewer } from "../shell/session";
import { Button, PageHeader, Segmented } from "../ui/primitives";

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-4 first:border-t-0">
      <div>
        <div className="font-medium">{title}</div>
        {hint && <div className="text-sm text-muted">{hint}</div>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-8 w-14 rounded-full transition ${on ? "bg-accent" : "bg-line"}`}
    >
      <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "left-7" : "left-1"}`} />
      <span className="sr-only">{on ? "On" : "Off"}</span>
    </button>
  );
}

function isPersonList(value: unknown): value is Person[] {
  return (
    Array.isArray(value) &&
    value.every((p) => p && typeof p.id === "string" && typeof p.name === "string" && (p.gender === "male" || p.gender === "female") && typeof p.dob === "string")
  );
}

export function SettingsView() {
  const { theme, setTheme } = useTheme();
  const index = useFamily();
  const familyName = useFamilyStore((s) => s.familyName);
  const setFamilyName = useFamilyStore((s) => s.setFamilyName);
  const settings = useFamilyStore((s) => s.settings);
  const setSettings = useFamilyStore((s) => s.setSettings);
  const replaceAll = useFamilyStore((s) => s.replaceAll);
  const router = useRouter();
  const viewer = useViewer();
  const canEdit = canEditTree(viewer.role);
  const isAdmin = canManageUsers(viewer.role);
  const fileRef = useRef<HTMLInputElement>(null);
  const sheetRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [report, setReport] = useState<{ title: string; errors: string[]; warnings: string[] } | null>(null);

  const importSheets = async (files: File[]) => {
    setMessage(null);
    const { people, errors, warnings } = await importFamilySheets(files);
    if (errors.length) {
      setReport({ title: `Nothing was imported — fix ${errors.length === 1 ? "this problem" : `these ${errors.length} problems`} in the sheet and try again.`, errors, warnings });
      return;
    }
    if (!window.confirm(`Replace the whole family with ${people.length} people from ${files.length === 1 ? files[0].name : `${files.length} files`}?`)) {
      setReport(null);
      return;
    }
    replaceAll(people);
    setReport(warnings.length ? { title: `Imported ${people.length} members, with ${warnings.length} note${warnings.length === 1 ? "" : "s"}:`, errors: [], warnings } : null);
    if (!warnings.length) setMessage(`Imported ${people.length} members from the sheet.`);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ familyName, people: index.people, exportedAt: new Date().toISOString() }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${familyName.toLowerCase().replace(/\s+/g, "-")}-family.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage(`Exported ${index.people.length} members.`);
  };

  const importJson = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      const people = Array.isArray(data) ? data : data.people;
      if (!isPersonList(people)) throw new Error("bad");
      replaceAll(
        people.map((p) => ({ ...p, spouseIds: Array.isArray(p.spouseIds) ? p.spouseIds : [] })),
        typeof data.familyName === "string" ? data.familyName : undefined,
      );
      setMessage(`Imported ${people.length} members.`);
    } catch {
      setMessage("That file doesn't look like a family export.");
    }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader eyebrow="Preferences" title="Settings" subtitle="The family is saved on the server. View preferences are saved in this browser." />

      <section className="card mb-5 px-5 py-1">
        <Row title="Family name" hint="Shown in the sidebar and on the home page.">
          <input
            value={familyName}
            onChange={(e) => setFamilyName(e.target.value)}
            onBlur={(e) => {
              if (!canEdit) return;
              saveFamilyName(e.target.value).then(
                () => setMessage("Family name saved."),
                (err: Error) => setMessage(err.message),
              );
            }}
            readOnly={!canEdit}
            className="h-11 w-56 rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-accent"
          />
        </Row>
        <Row title="Theme">
          <Segmented
            layoutId="theme"
            value={(theme as "light" | "dark" | "system") ?? "system"}
            onChange={setTheme}
            options={[
              { value: "light", label: <><Sun size={15} /> Light</> },
              { value: "dark", label: <><Moon size={15} /> Dark</> },
              { value: "system", label: <><Monitor size={15} /> Auto</> },
            ]}
          />
        </Row>
        <Row title="Animations" hint="Drawing lines, pop-in cards and transitions.">
          <Toggle label="Animations" on={settings.animations} onChange={(v) => setSettings({ animations: v })} />
        </Row>
      </section>

      <section className="card mb-5 px-5 py-1">
        <Row title="Tree direction">
          <Segmented
            layoutId="set-orient"
            value={settings.orientation}
            onChange={(v) => setSettings({ orientation: v })}
            options={[
              { value: "vertical", label: "Top → bottom" },
              { value: "horizontal", label: "Left → right" },
            ]}
          />
        </Row>
        <Row title="Line style">
          <Segmented
            layoutId="set-edge"
            value={settings.edgeStyle}
            onChange={(v) => setSettings({ edgeStyle: v })}
            options={[
              { value: "curved", label: "Curved" },
              { value: "step", label: "Flowchart" },
            ]}
          />
        </Row>
        <Row title="Generations shown at start" hint="How deep the tree opens by default.">
          <Segmented
            layoutId="set-depth"
            value={String(settings.defaultDepth)}
            onChange={(v) => setSettings({ defaultDepth: Number(v) })}
            options={[2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }))}
          />
        </Row>
        <Row title="Mini map" hint="Small overview in the corner of the tree and map.">
          <Toggle label="Mini map" on={settings.showMiniMap} onChange={(v) => setSettings({ showMiniMap: v })} />
        </Row>
      </section>

      <section className="card mb-5 px-5 py-1">
        <Row title="Family details form" hint="An Excel sheet for each branch to fill in — one row per person.">
          <a
            href="/snehamanumma-family-template.xlsx"
            download
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-medium text-ink transition hover:bg-surface-2"
          >
            <FileSpreadsheet size={16} /> Download form
          </a>
        </Row>
        {isAdmin && <Row title="Load filled forms" hint="Pick one or more filled sheets. They are merged and replace the current family.">
          <input
            ref={sheetRef}
            type="file"
            multiple
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (files.length) importSheets(files);
              e.target.value = "";
            }}
          />
          <Button onClick={() => sheetRef.current?.click()}><Upload size={16} /> Import sheets</Button>
        </Row>}
        {report && (
          <div className="mb-4 rounded-xl border border-line bg-surface-2 p-4 text-sm" role="status">
            <p className="mb-2 font-medium">{report.title}</p>
            <ul className="scroll-thin max-h-64 list-disc space-y-1 overflow-y-auto pl-5">
              {report.errors.map((e, i) => <li key={`e${i}`} className="text-red-600 dark:text-red-400">{e}</li>)}
              {report.warnings.map((w, i) => <li key={`w${i}`} className="text-muted">{w}</li>)}
            </ul>
          </div>
        )}
      </section>

      <section className="card px-5 py-1">
        <Row title="Back up the family" hint="Download everyone as a JSON file.">
          <Button onClick={exportJson}><Download size={16} /> Export</Button>
        </Row>
        {isAdmin && <Row title="Restore from a file" hint="Replaces the current family with the file's contents.">
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f && window.confirm("Replace the whole family with this file?")) importJson(f);
              e.target.value = "";
            }}
          />
          <Button onClick={() => fileRef.current?.click()}><Upload size={16} /> Import</Button>
        </Row>}
        <Row title="Reload the family" hint="Fetch the latest family from the server, including changes made by others.">
          <Button
            onClick={() => {
              router.refresh();
              setMessage("Family reloaded.");
            }}
          >
            <RotateCcw size={16} /> Reload
          </Button>
        </Row>
        {message && <p className="pb-4 text-sm text-accent" role="status">{message}</p>}
      </section>
    </div>
  );
}
