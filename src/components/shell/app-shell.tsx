"use client";

import {
  Cake,
  CircleAlert,
  CircleCheck,
  KeyRound,
  LoaderCircle,
  LogOut,
  ShieldCheck,
  Wallet,
  GitFork,
  HeartHandshake,
  History,
  House,
  Menu,
  Moon,
  Network,
  Orbit,
  Search,
  Settings,
  Sun,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { type ReactNode, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { canEditTree, canManageUsers, ROLE_LABEL, type Role } from "@/lib/roles";
import { useFamily, useFamilyStore } from "@/store/family-store";
import { useUi } from "@/store/ui-store";
import { PersonDrawer } from "../person/person-drawer";
import { PersonForm } from "../person/person-form";
import { cn } from "../ui/primitives";
import { BrowserOnly } from "./browser-only";
import { CommandPalette } from "./command-palette";
import { useViewer } from "./session";

type NavItem = { href: string; label: string; icon: typeof House; need?: (role: Role) => boolean };

export const NAV: NavItem[] = [
  { href: "/", label: "Home", icon: House },
  { href: "/fund", label: "Family fund", icon: Wallet },
  { href: "/tree", label: "Family tree", icon: Network },
  { href: "/map", label: "Family map", icon: Orbit },
  { href: "/members", label: "Members", icon: Users },
  { href: "/branches", label: "Branches", icon: GitFork },
  { href: "/birthdays", label: "Birthdays", icon: Cake },
  { href: "/relations", label: "Relations", icon: HeartHandshake },
  { href: "/timeline", label: "Timeline", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/admin/users", label: "Logins", icon: ShieldCheck, need: canManageUsers },
];

export function navFor(role: Role) {
  return NAV.filter((n) => !n.need || n.need(role));
}

const MOBILE_NAV = ["/", "/tree", "/members", "/fund"];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function ThemeToggle({ className }: { className?: string }) {
  return (
    <BrowserOnly fallback={<div className={cn("skeleton h-11 w-11 rounded-xl", className)} />}>
      <ThemeToggleButton className={className} />
    </BrowserOnly>
  );
}

function ThemeToggleButton({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  return (
    <button
      onClick={() => setTheme(dark ? "light" : "dark")}
      className={cn("relative flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink transition hover:bg-surface-2", className)}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Light theme" : "Dark theme"}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={dark ? "moon" : "sun"}
          initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {dark ? <Moon size={18} /> : <Sun size={18} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

function Brand() {
  return (
    <BrowserOnly fallback={<div className="skeleton h-11 w-44 rounded-xl" />}>
      <BrandContent />
    </BrowserOnly>
  );
}

function BrandContent() {
  const familyName = useFamilyStore((s) => s.familyName);
  const index = useFamily();
  return (
    <Link href="/" className="flex items-center gap-3">
      <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-[#0b5c47] text-white shadow-[0_8px_24px_-10px_var(--accent)]">
        <svg viewBox="0 0 32 32" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="16" cy="7" r="3" />
          <circle cx="8" cy="23" r="3" />
          <circle cx="24" cy="23" r="3" />
          <path d="M16 10v5M16 15c-5 0-8 2-8 5M16 15c5 0 8 2 8 5" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="block font-display text-lg font-semibold">{familyName}</span>
        <span className="block text-xs text-muted">
          {index.people.length} member{index.people.length === 1 ? "" : "s"} · {index.maxGeneration} generation{index.maxGeneration === 1 ? "" : "s"}
        </span>
      </span>
    </Link>
  );
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <BrowserOnly fallback={<SideNavLinks items={NAV.filter((n) => !n.need)} onNavigate={onNavigate} />}>
      <RoleNav onNavigate={onNavigate} />
    </BrowserOnly>
  );
}

function RoleNav({ onNavigate }: { onNavigate?: () => void }) {
  const viewer = useViewer();
  return <SideNavLinks items={navFor(viewer.role)} onNavigate={onNavigate} />;
}

function SideNavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
              active ? "text-accent" : "text-muted hover:bg-surface-2 hover:text-ink",
            )}
          >
            {active && (
              <motion.span
                layoutId="nav-active"
                className="absolute inset-0 -z-10 rounded-xl bg-accent-soft"
                transition={{ type: "spring", stiffness: 450, damping: 36 }}
              />
            )}
            <Icon size={18} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const setPaletteOpen = useUi((s) => s.setPaletteOpen);
  const openForm = useUi((s) => s.openForm);
  const [menuOpen, setMenuOpen] = useState(false);
  const fullBleed = pathname.startsWith("/tree") || pathname.startsWith("/map");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
      }
      if (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPaletteOpen]);

  return (
    <div className={"flex h-dvh overflow-hidden"}>
      {/* Desktop sidebar */}
      <aside className="glass hidden w-64 shrink-0 flex-col border-y-0 border-l-0 p-4 lg:flex">
        <div className="mb-7 px-1 pt-1">
          <Brand />
        </div>
        <SideNav />
        <div className="mt-auto">
          <BrowserOnly fallback={<div className="skeleton h-[68px] rounded-2xl" />}>
            <UserCard />
          </BrowserOnly>
        </div>
      </aside>

      {/* Mobile slide-over menu */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/40 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-surface p-4 shadow-2xl lg:hidden"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
            >
              <div className="mb-6 flex items-center justify-between">
                <Brand />
                <button onClick={() => setMenuOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-xl" aria-label="Close menu">
                  <X size={20} />
                </button>
              </div>
              <div className="scroll-thin -mx-1 min-h-0 flex-1 overflow-y-auto px-1">
                <SideNav onNavigate={() => setMenuOpen(false)} />
              </div>
              <div className="pt-3">
                <BrowserOnly>
                  <UserCard />
                </BrowserOnly>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="glass z-30 flex h-16 shrink-0 items-center gap-2 border-x-0 border-t-0 px-3 sm:px-5">
          <button
            onClick={() => setMenuOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-ink hover:bg-surface-2 lg:hidden"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <button
            onClick={() => setPaletteOpen(true)}
            className="group flex h-11 min-w-0 flex-1 items-center gap-3 rounded-xl border border-line bg-surface px-3 text-left text-sm text-muted transition hover:border-accent/40 sm:max-w-md"
          >
            <Search size={18} className="shrink-0 group-hover:text-accent" />
            <span className="truncate">Search name, house, place…</span>
            <kbd className="ml-auto hidden rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] sm:block">⌘K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-2">
            <BrowserOnly>
              <SaveIndicator />
              <AddMemberButton onClick={() => openForm({ mode: "add" })} />
            </BrowserOnly>
            <ThemeToggle />
          </div>
        </header>

        <main className={cn("relative min-h-0 flex-1", fullBleed ? "overflow-hidden" : "scroll-thin overflow-y-auto")}>
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className={cn(fullBleed ? "h-full" : "mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12")}
          >
            {children}
          </motion.div>
        </main>

        {/* Mobile bottom navigation */}
        <nav className="fixed inset-x-3 bottom-3 border border-line bg-surface/95 backdrop-blur-xl z-30 flex h-16 items-center justify-around rounded-2xl px-1 shadow-card lg:hidden">
          {NAV.filter((n) => MOBILE_NAV.includes(n.href)).map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn("flex h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium", active ? "text-accent" : "text-muted")}
              >
                <Icon size={20} />
                {item.label === "Family tree" ? "Tree" : item.label === "Family fund" ? "Fund" : item.label}
              </Link>
            );
          })}
          <button
            onClick={() => setMenuOpen(true)}
            className="flex h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium text-muted"
          >
            <Menu size={20} />
            More
          </button>
        </nav>
      </div>

      <BrowserOnly>
        <PersonDrawer />
        <PersonForm />
        <CommandPalette />
      </BrowserOnly>
    </div>
  );
}

function AddMemberButton({ onClick }: { onClick: () => void }) {
  const viewer = useViewer();
  if (!canEditTree(viewer.role)) return null;
  return (
    <button
      onClick={onClick}
      className="flex h-11 items-center gap-2 rounded-xl bg-accent px-3 text-sm font-medium text-white shadow-[0_6px_20px_-8px_var(--accent)] transition hover:bg-accent-2 active:scale-95 dark:text-[#06231b] sm:px-4"
    >
      <UserPlus size={18} />
      <span className="hidden sm:inline">Add member</span>
    </button>
  );
}

function SaveIndicator() {
  const save = useUi((s) => s.save);
  const setSave = useUi((s) => s.setSave);
  useEffect(() => {
    if (save.state !== "saved") return;
    const t = setTimeout(() => setSave({ state: "idle" }), 2000);
    return () => clearTimeout(t);
  }, [save, setSave]);
  if (save.state === "idle") return null;
  const map = {
    saving: { icon: <LoaderCircle size={16} className="animate-spin" />, text: "Saving…", cls: "text-muted" },
    saved: { icon: <CircleCheck size={16} />, text: "Saved", cls: "text-accent" },
    error: { icon: <CircleAlert size={16} />, text: save.message ?? "Not saved", cls: "text-danger" },
  } as const;
  const m = map[save.state];
  return (
    <button
      onClick={() => save.state === "error" && setSave({ state: "idle" })}
      className={cn("flex h-11 max-w-[14rem] items-center gap-1.5 rounded-xl px-2 text-sm font-medium", m.cls)}
      role="status"
      title={save.state === "error" ? `${m.text} (click to dismiss)` : m.text}
    >
      {m.icon}
      <span className="hidden truncate sm:inline">{m.text}</span>
    </button>
  );
}

function UserCard() {
  const viewer = useViewer();
  const index = useFamily();
  const person = viewer.personId ? index.byId.get(viewer.personId) : undefined;
  const [busy, setBusy] = useState(false);
  return (
    <div className="rounded-2xl border border-line bg-surface-2 p-3">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent">
          {(person?.name ?? viewer.name).slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-sm font-medium">{person?.name ?? viewer.name}</span>
          <span className="block truncate text-xs text-muted">
            @{viewer.username} · {ROLE_LABEL[viewer.role]}
          </span>
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link
          href="/account"
          className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-surface text-xs font-medium hover:bg-surface-2"
        >
          <KeyRound size={14} /> Password
        </Link>
        <button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await authClient.signOut();
            // A full page load drops the family data held in memory.
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.assign("/login");
          }}
          className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-surface text-xs font-medium hover:bg-surface-2 disabled:opacity-60"
        >
          <LogOut size={14} /> Sign out
        </button>
      </div>
    </div>
  );
}
