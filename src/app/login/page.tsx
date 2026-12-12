import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-accent to-[#0b5c47] text-white shadow-[0_12px_32px_-12px_var(--accent)]">
            <svg viewBox="0 0 32 32" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <circle cx="16" cy="7" r="3" />
              <circle cx="8" cy="23" r="3" />
              <circle cx="24" cy="23" r="3" />
              <path d="M16 10v5M16 15c-5 0-8 2-8 5M16 15c5 0 8 2 8 5" />
            </svg>
          </span>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Snehamanumma</h1>
          <p className="mt-1 text-muted">Family only. Sign in to continue.</p>
        </div>
        <LoginForm />
        <p className="mt-6 text-center text-sm text-muted">No login yet? Ask the family admin to make one for you.</p>
      </div>
    </main>
  );
}
