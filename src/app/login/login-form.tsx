"use client";

import { Eye, EyeOff, LoaderCircle, LogIn } from "lucide-react";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

function safeNext() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export function LoginForm() {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const { error } = await authClient.signIn.username({
      username: String(form.get("username") ?? "").trim().toLowerCase(),
      password: String(form.get("password") ?? ""),
      rememberMe: true,
    });
    if (error) {
      setBusy(false);
      setError(error.status === 403 ? (error.message ?? "This account is blocked.") : "Wrong username or password.");
      return;
    }
    window.location.assign(safeNext());
  };

  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Username</span>
        <input
          name="username"
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          className="h-12 w-full rounded-xl border border-line bg-surface px-3 outline-none transition focus:border-accent"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Password</span>
        <span className="relative block">
          <input
            name="password"
            required
            type={show ? "text" : "password"}
            autoComplete="current-password"
            className="h-12 w-full rounded-xl border border-line bg-surface px-3 pr-12 outline-none transition focus:border-accent"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted hover:text-ink"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </span>
      </label>
      {error && (
        <p className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <button
        disabled={busy}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent font-medium text-white shadow-[0_6px_20px_-8px_var(--accent)] transition hover:bg-accent-2 active:scale-[0.98] disabled:opacity-60 dark:text-[#06231b]"
      >
        {busy ? <LoaderCircle size={18} className="animate-spin" /> : <LogIn size={18} />}
        Sign in
      </button>
    </form>
  );
}
