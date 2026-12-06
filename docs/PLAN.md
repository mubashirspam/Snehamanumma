# Snehamanumma — Family Tree Web App · Plan

A private, animated family-tree app for one large family: from Uppa & Ummamma down through
five generations (12 children in the first generation, their spouses, grandchildren, and so on).

## Goals
- Every member: name, photo (or generated avatar), date of birth, upcoming birthday,
  short profile, spouse, father / mother, house name, place, occupation.
- Explore the family in several ways: flowchart tree, radial map, list, branches,
  birthdays, timeline and a relationship finder.
- Neat, animated UI with light & dark themes, works on phone and desktop.

## Stack
Next.js 16 (App Router, Cache Components) · React 19.3 · TypeScript · Tailwind CSS v4 ·
`@xyflow/react` (pan / zoom canvas) · `motion` (animation) · `zustand` (state + localStorage) ·
`cmdk` (Ctrl/⌘ K search) · `next-themes` · `lucide-react` · `canvas-confetti`.

## Theme
| Token | Use |
|---|---|
| Emerald + gold accent | brand, primary actions, marriage links |
| Blue `#257de0` / `#338ced` | male (rings, borders, badges) — always with a ♂ icon |
| Pink `#db2777` / `#ec4899` | female — always with a ♀ icon |
| 12 branch hues | each of the 12 children's branch; colours lineage lines and branch cards |
| Fraunces (display) · Geist (UI) · Noto Sans Malayalam | type |

Gender and status never rely on colour alone (icon + text).

## Modules
| # | Module | Path | What it does |
|---|---|---|---|
| 1 | Data model | `src/lib/types.ts` | `Person` with parents, spouses, dates, profile fields |
| 2 | Demo data | `src/lib/demo-data.ts` | Seeded, deterministic 5-generation family (12 children) |
| 3 | Family index | `src/lib/family.ts` | children, generation, branch, ancestors, descendants, siblings |
| 4 | Dates | `src/lib/dates.ts` | age, next birthday, countdown |
| 5 | Relationships | `src/lib/relationship.ts` | English + Malayalam relation names, path between two people |
| 6 | Layouts | `src/lib/layout.ts` | tidy tree (vertical / horizontal) and radial layout |
| 7 | Store | `src/store/*` | people (persisted), UI state (drawer, palette, form) |
| 8 | Shell | `src/components/shell` | sidebar, top bar, mobile nav, theme, command palette |
| 9 | Person | `src/components/person` | avatar, profile drawer, add / edit form with photo upload |
| 10 | Tree | `src/components/tree` | React Flow nodes, animated edges, toolbar, minimap |
| 11 | Views | `src/components/views` | Home, Tree, Map, List, Branches, Birthdays, Relations, Timeline, Settings |

## Features
- **Tree (flowchart)**: vertical / horizontal, curved / step lines, collapse & expand,
  "show N generations", branch filter, search-and-fly-to, lineage highlight with animated
  flowing lines, minimap, zoom controls, fit view.
- **Map (radial)**: whole family in concentric generation rings, pan / zoom.
- **List**: grid / table / by-generation, search, filter by generation, gender, branch,
  living / late, sort by name, age, upcoming birthday.
- **Branches**: 12 branch cards with stats and an expandable outline of each branch.
- **Birthdays**: today (with confetti), upcoming countdown, month calendar.
- **Relationship finder**: pick two people → relation name (English + Malayalam) and the chain.
- **Timeline**: births and passings by decade.
- **Profile drawer**: details, family links, lineage, next birthday, actions.
- **Editing**: add child / spouse / member, edit, delete, photo upload (resized, stored locally).
- **Data**: export / import JSON, reset demo data. Everything is saved in the browser.

## Later (needs a backend)
Shared online database and login so every family member sees the same data,
photo storage, notifications for birthdays.
