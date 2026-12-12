import { sql } from "drizzle-orm";
import { boolean, index, integer, jsonb, pgTable, primaryKey, serial, text, timestamp } from "drizzle-orm/pg-core";

/* ───────────── Better Auth ───────────── */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  username: text("username").unique(),
  displayUsername: text("display_username"),
  /** admin | treasurer | editor | member */
  role: text("role").notNull().default("member"),
  /** The tree person this login belongs to. */
  personId: text("person_id"),
  banned: boolean("banned").notNull().default(false),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/* ───────────── Family tree ───────────── */

export const person = pgTable("person", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  gender: text("gender").notNull(),
  dob: text("dob").notNull().default(""),
  dod: text("dod"),
  photo: text("photo"),
  house: text("house"),
  occupation: text("occupation"),
  location: text("location"),
  phone: text("phone"),
  bio: text("bio"),
  fatherId: text("father_id"),
  motherId: text("mother_id"),
  spouseIds: jsonb("spouse_ids").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const familySetting = pgTable("family_setting", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

/* ───────────── Family fund ───────────── */

export const collection = pgTable("collection", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  /** weekly | monthly | one_time */
  kind: text("kind").notNull(),
  /** Expected per period (weekly/monthly) or in total (one_time). Null = voluntary. */
  amountPaise: integer("amount_paise"),
  startDate: text("start_date").notNull(),
  endDate: text("end_date"),
  description: text("description"),
  /** active | closed */
  status: text("status").notNull().default("active"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const collectionMember = pgTable(
  "collection_member",
  {
    collectionId: integer("collection_id")
      .notNull()
      .references(() => collection.id, { onDelete: "cascade" }),
    personId: text("person_id").notNull(),
  },
  (t) => [primaryKey({ columns: [t.collectionId, t.personId] })],
);

export const payment = pgTable(
  "payment",
  {
    id: serial("id").primaryKey(),
    collectionId: integer("collection_id")
      .notNull()
      .references(() => collection.id, { onDelete: "cascade" }),
    personId: text("person_id").notNull(),
    amountPaise: integer("amount_paise").notNull(),
    /** 2026-W50 | 2026-12 | once */
    period: text("period").notNull(),
    paidOn: text("paid_on").notNull(),
    /** cash | upi | bank | other */
    method: text("method").notNull().default("cash"),
    reference: text("reference"),
    note: text("note"),
    /** pending | verified | rejected */
    status: text("status").notNull().default("verified"),
    recordedBy: text("recorded_by"),
    verifiedBy: text("verified_by"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("payment_collection_idx").on(t.collectionId), index("payment_person_idx").on(t.personId)],
);

export const expense = pgTable(
  "expense",
  {
    id: serial("id").primaryKey(),
    collectionId: integer("collection_id").references(() => collection.id, { onDelete: "set null" }),
    amountPaise: integer("amount_paise").notNull(),
    spentOn: text("spent_on").notNull(),
    /** scholarship | medical | marriage | education | event | charity | other */
    category: text("category").notNull().default("other"),
    beneficiaryPersonId: text("beneficiary_person_id"),
    payeeName: text("payee_name"),
    purpose: text("purpose").notNull(),
    method: text("method").notNull().default("cash"),
    reference: text("reference"),
    /** Hide the beneficiary's name from members. */
    private: boolean("private").notNull().default(false),
    recordedBy: text("recorded_by"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("expense_collection_idx").on(t.collectionId)],
);

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  action: text("action").notNull(),
  detail: text("detail"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** People in a fund collection who aren't in the family tree yet. Ids start with "g-". */
export const guest = pgTable("guest", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
