# Phase 2 — Database, login and family fund

## Goals

1. Only family members can open the app. Each person has their own login, and nobody can sign up on their own.
2. The family tree lives in a database (Neon Postgres), not in each browser.
3. A family fund that supports:
   - **weekly**, **monthly** and **one-time / other** collections;
   - payments received against them;
   - money spent: how much, to whom, and for what.
4. One admin controls everything. Every member can see the totals and their own payments.

## Stack

| Piece    | Choice                                                                                   |
| -------- | ---------------------------------------------------------------------------------------- |
| Database | Neon Postgres (free tier). Local Postgres works the same for development.                |
| ORM      | Drizzle ORM + `pg` (node-postgres) and `drizzle-kit` migrations in `drizzle/`.            |
| Auth     | Better Auth: username + password (`username` plugin), sign-up disabled, 30-day sessions. |
| Hosting  | Vercel (free tier). Env vars: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`.   |

## Roles

| Role        | Tree         | Fund                                                           | Users  |
| ----------- | ------------ | -------------------------------------------------------------- | ------ |
| `admin`     | view + edit  | everything                                                     | manage |
| `treasurer` | view         | collections, record and verify payments, record expenses       | —      |
| `editor`    | view + edit  | totals + own payments                                          | —      |
| `member`    | view         | totals, spending list, own payments, "I paid" claims           | —      |

A user account is linked to a person in the tree (`user.personId`). That link is how "my payments" works.

## Privacy

- `src/proxy.ts` sends every request without a session cookie to `/login`. This is a fast, optimistic check.
- Every server read and server action checks the session again in `src/lib/dal.ts`, so the proxy is not the only guard.
- The family list is no longer bundled into the JavaScript. It is served from the database only to signed-in users.
- The site is marked `noindex`, so search engines do not list it.
- Expenses can be marked **private**, for example medical help or a scholarship. Members then see the amount and purpose but not the beneficiary's name.

## Data model (`src/db/schema.ts`)

- **Better Auth tables:** `user` (plus `username`, `displayUsername`, `role`, `personId`, `banned`), `session`, `account`, `verification`.
- **`person`:** one row per tree member. Same shape as `Person` in `src/lib/types.ts`.
- **`family_setting`:** key/value pairs, such as the family name.
- **`collection`:** `name`, `kind` (`weekly` / `monthly` / `one_time`), `amountPaise`, `startDate`, `endDate`, `status` (`active` / `closed`), `description`.
  - `amountPaise` is the expected amount per period, or the total for a one-time collection. When it is null, giving is voluntary.
- **`collection_member`:** who is expected to pay into a collection.
- **`payment`:** `collectionId`, `personId`, `amountPaise`, `period`, `paidOn`, `method` (cash / UPI / bank), `reference` (UTR), `note`, `status`, `recordedBy`, `verifiedBy`.
  - `period` is a key such as `2026-W50`, `2026-12` or `once`.
  - `status` is one of `pending`, `verified` or `rejected`.
- **`expense`:** `collectionId` (optional), `amountPaise`, `spentOn`, `category`, `beneficiaryPersonId`, `payeeName`, `purpose`, `method`, `reference`, `private`, `recordedBy`.
- **`audit_log`:** who did what, and when.

Money is always integer **paise**. It is shown as ₹ in the Indian number format (₹1,23,456).

Totals count **verified** payments only.

- Balance = verified payments − expenses, overall and per collection.
- Each collection's dues = expected amount × the periods that have started so far.

## Screens

| Route                | Who                  | What                                                                                       |
| -------------------- | -------------------- | ------------------------------------------------------------------------------------------ |
| `/login`             | everyone             | username + password                                                                        |
| `/fund`              | members              | collected / spent / balance; collection cards; recent spending; my dues; "I paid" claim     |
| `/fund/[id]`         | members (filtered)   | one collection: totals, member × period grid (admin), payments, expenses                   |
| `/fund/transactions` | admin / treasurer    | full ledger with filters and CSV export; verify or reject pending claims                   |
| `/account`           | everyone             | change my password                                                                         |
| `/admin/users`       | admin                | create logins, link them to a person, set role, reset password, block or unblock           |

## Setup

```bash
cp .env.example .env.local        # fill DATABASE_URL (Neon) and BETTER_AUTH_SECRET
npm run db:migrate                # create tables
npm run db:seed                   # load the family from src/lib/family-data.ts
npm run user:create -- --username admin --name "Admin" --role admin --password '...'
```

`npm run db:seed -- --demo` adds sample collections, payments and expenses for trying things out.
