import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins/username";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export const auth = betterAuth({
  appName: "Snehamanumma",
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
  }),
  // Only the admin creates accounts (see src/app/admin/users/actions.ts).
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 6 },
  user: {
    additionalFields: {
      role: { type: "string", input: false, defaultValue: "member" },
      personId: { type: "string", input: false, required: false },
      banned: { type: "boolean", input: false, defaultValue: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  databaseHooks: {
    session: {
      create: {
        // Blocked users cannot sign in.
        before: async (s) => {
          const [u] = await db.select({ banned: schema.user.banned }).from(schema.user).where(eq(schema.user.id, s.userId));
          if (!u || u.banned) throw new APIError("FORBIDDEN", { message: "This account is blocked. Ask the family admin." });
        },
      },
    },
  },
  plugins: [username(), nextCookies()],
});
