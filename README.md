# Snehamanumma · Family Tree

An animated web app for our big family: five generations, from Uppa & Ummamma down to the
newest little ones. Built with Next.js 16, React 19, TypeScript and Tailwind CSS v4.

## Features
- **Family tree (flowchart)**: pan and zoom in every direction, top-to-bottom or left-to-right,
  curved or flowchart lines, collapse / expand any family, "show N generations", branch filter,
  search and fly to anyone, animated lineage highlight, mini map.
- **Family map**: radial view with the founding couple in the centre and each generation on a ring.
- **Members**: cards, table or by-generation; search; filter by generation, gender, branch,
  living / late, by birth / married in; sort by name, age or next birthday.
- **Branches**: the 12 children's families with stats and an expandable outline.
- **Birthdays**: today (with confetti), upcoming countdowns, month calendar, whole year.
- **Relationship finder**: pick two people to get the relation in English and Malayalam
  (ഉപ്പ, ഉമ്മാമ, ഇക്കാക്ക, എളാപ്പ, മാമ…) plus the chain that connects them.
- **Timeline**: births and passings decade by decade.
- **Profiles**: photo, date of birth, age, next birthday, house, place, job, phone, note,
  parents, spouse, children, siblings and lineage.
- **Editing**: add / edit / delete members, add a child or spouse, upload photos.
- **Family fund**: weekly, monthly and one-time collections; payments in (cash / UPI / bank, with UTR); money spent, to whom and for what; who-has-paid grid; full ledger with CSV export.
- **People not in the tree yet** can still be in a collection; link them to the tree later (Logins page).
- **Private logins**: each member has their own username and password (made by the admin). Nobody can sign up, and the whole site is behind the login.
- **Roles**: admin (everything), treasurer (fund), tree editor, member (sees the tree, the totals and their own payments).
- Light & dark themes, Ctrl/⌘ K search, phone-friendly layout.

## Setup (Neon + Vercel)

1. Create a free project at neon.tech and copy the **pooled** connection string.
2. `cp .env.example .env.local` and fill in `DATABASE_URL`, `BETTER_AUTH_SECRET` (`openssl rand -base64 32`) and `BETTER_AUTH_URL`.
3. Create the tables, load the family and make the first admin:
   ```bash
   npm install
   npm run db:migrate
   npm run db:seed                 # people from src/lib/family-data.ts  (add -- --demo for sample fund data)
   npm run user:create -- --username admin --name "Your Name" --role admin --password 'choose-one'
   npm run fund:sahara             # the ₹10 Sahara Bharat weekly fund with its 25 people
   ```
4. On Vercel, add the same three variables (with `BETTER_AUTH_URL` set to the live URL) and deploy.
5. Sign in as admin → **Logins** → make a login for each family member and send it on WhatsApp.

See `docs/FUND-PLAN.md` for the data model and rules.

## Run locally
```bash
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Project layout
```
src/app/(app)/      signed-in routes: /, /tree, /map, /members, …, /fund, /fund/[id], /fund/transactions, /admin/users, /account
src/app/login/      the sign-in page
src/proxy.ts        sends signed-out visitors to /login
src/db/             Drizzle schema and connection (Neon / Postgres)
src/lib/            types, family index, relationships, layouts, dates, colours, auth, fund rules (lib/fund)
src/lib/server/     server-only data access: family, fund queries, logins, audit log
src/store/          zustand stores (family loaded from the server; view settings in localStorage)
src/components/     shell, person, tree, fund, views, ui
scripts/            migrate, seed, create-user, Excel template
drizzle/            SQL migrations
docs/               PLAN.md, FUND-PLAN.md
```
