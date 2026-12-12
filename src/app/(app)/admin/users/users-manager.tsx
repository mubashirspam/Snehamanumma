"use client";

import { Ban, Check, Copy, KeyRound, LoaderCircle, Plus, RefreshCw, Trash2, UserCheck } from "lucide-react";
import { useActionState, useEffect, useState, useTransition } from "react";
import { Avatar } from "@/components/person/avatar";
import { PersonPicker } from "@/components/person/person-picker";
import { Button, cn } from "@/components/ui/primitives";
import { ROLE_HINT, ROLE_LABEL, ROLES, type Role } from "@/lib/roles";
import { useFamily } from "@/store/family-store";
import { deleteGuest, linkGuest, renameGuest } from "../../fund/actions";
import type { GuestView } from "@/lib/server/fund";
import { createUserAction, deleteUserAction, resetPasswordAction, updateUserAction } from "./actions";

export interface UserRow {
  id: string;
  name: string;
  username: string;
  role: Role;
  personId: string | null;
  banned: boolean;
  lastSeen: string | null;
  me: boolean;
}

const input = "h-12 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition focus:border-accent";

/** Easy to read out on the phone: two words and a number. */
function makePassword() {
  const words = ["mango", "river", "jasmine", "coconut", "monsoon", "peacock", "lotus", "banyan", "pepper", "cardamom", "tamarind", "lantern", "harbour", "sunrise", "village", "garden"];
  const r = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  return `${words[r(words.length)]}-${words[r(words.length)]}-${100 + r(900)}`;
}

function suggestUsername(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9 ]/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join(".")
    .slice(0, 30);
}

function loginMessage(name: string, username: string, password: string) {
  return `Assalamu alaikum ${name},\nYour login for our family site (Snehamanumma):\n${window.location.origin}\nUsername: ${username}\nPassword: ${password}\nPlease keep it private.`;
}

function CopyButton({ text, label = "Copy login message" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      size="sm"
      variant="soft"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? <Check size={15} /> : <Copy size={15} />} {done ? "Copied" : label}
    </Button>
  );
}

function CreateForm({ guests }: { guests: GuestView[] }) {
  const index = useFamily();
  const [state, action, pending] = useActionState(createUserAction, null);
  const [personId, setPersonId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState(makePassword);
  const [role, setRole] = useState<Role>("member");
  const [created, setCreated] = useState<{ name: string; username: string; password: string } | null>(null);

  useEffect(() => {
    if (!state?.ok) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the result of the server action once
    setCreated({ name, username, password });
    setPersonId(null);
    setName("");
    setUsername("");
    setPassword(makePassword());
    setRole("member");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <div className="card p-5">
      <h2 className="mb-4 font-display text-xl font-semibold">New login</h2>
      <form action={action} className="space-y-4">
        <div>
          <span className="mb-1 block text-xs font-medium text-muted">Person in the family tree</span>
          <PersonPicker
            value={personId}
            onChange={(id) => {
              setPersonId(id);
              const p = id ? index.byId.get(id) : undefined;
              if (p) {
                setName(p.name);
                setUsername(suggestUsername(p.name));
              }
            }}
            placeholder="Choose who this login is for"
          />
          {guests.length > 0 && (
            <select
              aria-label="Or someone not in the tree yet"
              value={personId?.startsWith("g-") ? personId : ""}
              onChange={(e) => {
                const g = guests.find((x) => x.id === e.target.value);
                setPersonId(g?.id ?? null);
                if (g) {
                  setName(g.name);
                  setUsername(suggestUsername(g.name));
                }
              }}
              className={cn(input, "mt-2 h-11")}
            >
              <option value="">…or someone not in the tree yet</option>
              {guests.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          )}
          <input type="hidden" name="personId" value={personId ?? ""} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">Name</span>
            <input name="name" required value={name} onChange={(e) => setName(e.target.value)} className={input} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">Username</span>
            <input name="username" required value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} autoCapitalize="none" spellCheck={false} className={input} />
          </label>
        </div>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Password</span>
          <span className="flex gap-2">
            <input name="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className={cn(input, "font-mono")} />
            <Button type="button" size="icon" onClick={() => setPassword(makePassword())} aria-label="New password" title="New password">
              <RefreshCw size={16} />
            </Button>
          </span>
        </label>
        <div>
          <span className="mb-1 block text-xs font-medium text-muted">Role</span>
          <input type="hidden" name="role" value={role} />
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={role === r}
                onClick={() => setRole(r)}
                className={cn("rounded-xl border p-3 text-left text-sm transition", role === r ? "border-accent bg-accent-soft" : "border-line hover:bg-surface-2")}
              >
                <span className="flex items-center gap-1.5 font-medium">{role === r && <Check size={15} className="text-accent" />} {ROLE_LABEL[r]}</span>
                <span className="block text-xs text-muted">{ROLE_HINT[r]}</span>
              </button>
            ))}
          </div>
        </div>
        {state?.error && <p className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{state.error}</p>}
        <Button variant="primary" className="w-full" disabled={pending}>
          {pending ? <LoaderCircle size={18} className="animate-spin" /> : <Plus size={18} />} Create login
        </Button>
      </form>
      {created && (
        <div className="mt-4 rounded-xl border border-accent/40 bg-accent-soft p-4 text-sm" role="status">
          <p className="font-medium">Login ready for {created.name}.</p>
          <p className="mt-1 font-mono text-xs">
            {created.username} / {created.password}
          </p>
          <p className="mt-1 text-xs text-muted">Send it to them on WhatsApp. The password isn’t shown again.</p>
          <div className="mt-3">
            <CopyButton text={loginMessage(created.name, created.username, created.password)} />
          </div>
        </div>
      )}
    </div>
  );
}

function UserCardRow({ u, guests }: { u: UserRow; guests: GuestView[] }) {
  const index = useFamily();
  const person = u.personId ? index.byId.get(u.personId) : undefined;
  const guest = u.personId ? guests.find((g) => g.id === u.personId) : undefined;
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [linking, setLinking] = useState(false);
  const [newPassword, setNewPassword] = useState<string | null>(null);
  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      setError(null);
      try {
        await fn();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    });

  return (
    <div className={cn("p-4", u.banned && "opacity-60")}>
      <div className="flex flex-wrap items-center gap-3">
        {person ? <Avatar person={person} size={40} /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 font-semibold">{u.name.slice(0, 1)}</span>}
        <div className="min-w-0 flex-1">
          <div className="font-medium">
            {u.name} {u.me && <span className="text-xs font-normal text-muted">(you)</span>}
            {u.banned && (
              <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-danger/10 px-2 py-0.5 text-xs text-danger">
                <Ban size={12} /> Blocked
              </span>
            )}
          </div>
          <div className="text-xs text-muted">
            @{u.username} · {person ? `Linked to ${person.name}` : guest ? `Linked to ${guest.name} (not in the tree yet)` : "Not linked to the tree"}
            {u.lastSeen && <> · active {u.lastSeen.slice(0, 10)}</>}
          </div>
        </div>
        <select
          aria-label={`Role for ${u.name}`}
          value={u.role}
          disabled={pending}
          onChange={(e) => run(() => updateUserAction(u.id, { role: e.target.value }))}
          className="h-11 rounded-xl border border-line bg-surface px-3 text-sm"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>{ROLE_LABEL[r]}</option>
          ))}
        </select>
        {pending && <LoaderCircle size={16} className="animate-spin text-muted" />}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setLinking((v) => !v)}>
          <UserCheck size={15} /> {person ? "Change person" : "Link to tree"}
        </Button>
        <Button
          size="sm"
          onClick={() => {
            const pw = makePassword();
            if (!window.confirm(`Give ${u.name} a new password? They will be signed out everywhere.`)) return;
            run(async () => {
              await resetPasswordAction(u.id, pw);
              setNewPassword(pw);
            });
          }}
        >
          <KeyRound size={15} /> New password
        </Button>
        {!u.me && (
          <Button size="sm" onClick={() => run(() => updateUserAction(u.id, { banned: !u.banned }))}>
            <Ban size={15} /> {u.banned ? "Unblock" : "Block"}
          </Button>
        )}
        {!u.me && (
          <Button
            size="sm"
            variant="danger"
            onClick={() => {
              if (window.confirm(`Delete the login for ${u.name}? Their payments stay in the records.`)) run(() => deleteUserAction(u.id));
            }}
          >
            <Trash2 size={15} /> Delete
          </Button>
        )}
      </div>
      {linking && (
        <div className="mt-3 max-w-md">
          <PersonPicker
            value={u.personId}
            onChange={(id) => {
              setLinking(false);
              run(() => updateUserAction(u.id, { personId: id }));
            }}
            placeholder="Choose the person"
          />
        </div>
      )}
      {newPassword && (
        <div className="mt-3 rounded-xl border border-accent/40 bg-accent-soft p-3 text-sm" role="status">
          New password: <span className="font-mono">{newPassword}</span>
          <div className="mt-2">
            <CopyButton text={loginMessage(u.name, u.username, newPassword)} />
          </div>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}

export function UsersManager({ users, guests }: { users: UserRow[]; guests: GuestView[] }) {
  return (
    <>
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <CreateForm guests={guests} />
      <div>
        <h2 className="mb-3 font-display text-xl font-semibold">
          {users.length} login{users.length === 1 ? "" : "s"}
        </h2>
        <div className="card divide-y divide-line">
          {users.map((u) => (
            <UserCardRow key={u.id} u={u} guests={guests} />
          ))}
        </div>
      </div>
    </div>
    {guests.length > 0 && <GuestList guests={guests} />}
    </>
  );
}

function GuestRow({ g }: { g: GuestView }) {
  const [pending, start] = useTransition();
  const [linking, setLinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      setError(null);
      try {
        await fn();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    });
  return (
    <div className="p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-line font-semibold text-muted">{g.name.slice(0, 1)}</span>
        <div className="min-w-0 flex-1">
          <div className="font-medium">{g.name}</div>
          <div className="text-xs text-muted">
            In {g.collections} collection{g.collections === 1 ? "" : "s"} · {g.payments} payment{g.payments === 1 ? "" : "s"}
          </div>
        </div>
        {pending && <LoaderCircle size={16} className="animate-spin text-muted" />}
        <Button size="sm" onClick={() => setLinking((v) => !v)}>
          <UserCheck size={15} /> Link to tree
        </Button>
        <Button
          size="sm"
          onClick={() => {
            const name = window.prompt("Name", g.name);
            if (name && name.trim() !== g.name) run(() => renameGuest(g.id, name));
          }}
        >
          Rename
        </Button>
        {g.payments === 0 && (
          <Button size="sm" variant="danger" onClick={() => window.confirm(`Remove ${g.name}?`) && run(() => deleteGuest(g.id))}>
            <Trash2 size={15} />
          </Button>
        )}
      </div>
      {linking && (
        <div className="mt-3 max-w-md">
          <p className="mb-1 text-xs text-muted">Who is {g.name} in the family tree? Their payments and login move to that person.</p>
          <PersonPicker
            value={null}
            onChange={(id) => {
              if (!id) return;
              setLinking(false);
              run(() => linkGuest(g.id, id));
            }}
            placeholder="Choose the person"
          />
        </div>
      )}
      {error && <p className="mt-2 text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}

function GuestList({ guests }: { guests: GuestView[] }) {
  return (
    <div className="mt-10">
      <h2 className="font-display text-xl font-semibold">Not in the family tree yet · {guests.length}</h2>
      <p className="mb-3 text-sm text-muted">These people pay into the fund, but they aren’t in the tree yet. After you add them to the tree, use “Link to tree” here.</p>
      <div className="card divide-y divide-line">
        {guests.map((g) => (
          <GuestRow key={g.id} g={g} />
        ))}
      </div>
    </div>
  );
}
