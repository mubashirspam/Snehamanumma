"use client";

import { Check, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/primitives";
import { authClient } from "@/lib/auth-client";

const input = "h-12 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition focus:border-accent";

export function ChangePassword() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form
      className="card space-y-4 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        const next = String(f.get("next"));
        if (next !== String(f.get("again"))) return setMsg({ ok: false, text: "The new passwords don't match." });
        setBusy(true);
        const { error } = await authClient.changePassword({ currentPassword: String(f.get("current")), newPassword: next, revokeOtherSessions: true });
        setBusy(false);
        if (error) return setMsg({ ok: false, text: error.code === "INVALID_PASSWORD" ? "Your current password is wrong." : (error.message ?? "Could not change the password.") });
        form.reset();
        setMsg({ ok: true, text: "Password changed." });
      }}
    >
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Current password</span>
        <input name="current" type="password" required autoComplete="current-password" className={input} />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">New password</span>
        <input name="next" type="password" required minLength={6} autoComplete="new-password" className={input} />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">New password again</span>
        <input name="again" type="password" required minLength={6} autoComplete="new-password" className={input} />
      </label>
      {msg && <p className={msg.ok ? "text-sm text-accent" : "text-sm text-danger"} role="status">{msg.text}</p>}
      <Button variant="primary" className="w-full" disabled={busy}>
        {busy ? <LoaderCircle size={18} className="animate-spin" /> : <Check size={18} />} Save
      </Button>
    </form>
  );
}
