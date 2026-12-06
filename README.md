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
- **Data**: saved in the browser; export / import JSON; reset to the demo family.
- Light & dark themes, Ctrl/⌘ K search, phone-friendly layout.

The data in the app is **demo data**: a seeded, generated family of about 250 people.

## Run locally
```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Project layout
```
src/app/            routes: /, /tree, /map, /members, /branches, /birthdays, /relations, /timeline, /settings
src/lib/            types, demo data, family index, relationships, tree & radial layouts, dates, colours
src/store/          zustand stores (family data persisted to localStorage, UI state)
src/components/     shell, person (avatar, drawer, form), tree (nodes, edges, explorer), views, ui
docs/PLAN.md        plan, theme and module breakdown
```
