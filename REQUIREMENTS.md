# Kanso (Kanban board): Product Requirements Document

**Author:** Richard Brown  
**Created:** 2026-04-30  
**Status:** Phases 1 to 4 done  
**Last updated:** 2026-12-06

---

## 1. Overview

A personal Kanban board web application for managing tasks and projects. Built incrementally using modern web tooling, guided by professional development practices.

---

## 2. Goals

- A fast, responsive board UI usable day-to-day for personal task management
- Persistent data (survives page refresh)
- Clean, minimal dark-mode-first design that doesn't get in the way
- Codebase that can grow without becoming a mess

---

## 3. Non-Goals (for now)

- Multi-user / team collaboration
- Real-time sync across devices
- Mobile app (web only, responsive is fine)
- Email notifications

---

## 4. Core Features

### Phase 1 — Foundation (MVP)

- [x] Create, rename, and delete **boards**
- [x] Create, rename, and delete **columns** (e.g. To Do / In Progress / Done)
- [x] Create, edit, and delete **cards** within columns
- [x] Drag-and-drop cards between columns
- [x] Data persisted in browser localStorage (replaced by Supabase in Phase 3)

### Phase 2 — Richer Cards

- [x] Card descriptions (markdown support)
- [x] Due dates on cards
- [x] Priority labels (Low / Medium / High / Critical)
- [x] Color-coded labels / tags
- [x] Checklists (subtasks), with progress such as 3/5 on the card ([#12](https://github.com/RickBr0wn/kanso/issues/12))

### Phase 3 — Persistence & Data

- [x] Backend API (replace localStorage)
- [x] Database storage (PostgreSQL via Supabase or similar)
- [x] User authentication (sign in with GitHub / Google)
- [x] Data scoped to logged-in user
- [x] Export and import boards as JSON, as a simple backup ([#15](https://github.com/RickBr0wn/kanso/issues/15))

### Phase 4 — Polish

- [x] Board-level search / filter by label or text
- [x] Card activity log (created, moved, edited) ([#45](https://github.com/RickBr0wn/kanso/issues/45))
- [x] Card limits per column, with a warning when a column is full or over ([#14](https://github.com/RickBr0wn/kanso/issues/14))
- [x] Archive and restore cards ([#11](https://github.com/RickBr0wn/kanso/issues/11))
- [x] Keyboard shortcuts
- [x] Light mode toggle (dark is the permanent default)
- [x] Public home page with Kanso branding, privacy policy and terms of use; the board moves to `/board`

---

## 5. User Stories

| As a user I want to…                     | So that…                             |
| ---------------------------------------- | ------------------------------------ |
| Create a new board                       | I can organize separate projects     |
| Add columns to a board                   | I can define my own workflow stages  |
| Add cards to a column                    | I can capture tasks                  |
| Drag a card to another column            | I can update a task's status quickly |
| Edit a card's title and description      | I can add detail to a task           |
| Delete a card or column I no longer need | The board stays clean                |
| Have my data persist across sessions     | I don't lose my work                 |

---

## 6. Data Model

The database tables and security rules are in `supabase/migrations/`. The app's types are in `lib/data.ts`.

```
Board
  id         string
  userId     string  (FK → auth user, owner)
  title      string
  createdAt  date

Column
  id         string
  boardId    string  (FK → Board)
  title      string
  order      number
  isDone     boolean (cards here are never flagged as overdue)
  cardLimit  number  (optional, most cards the column should hold)

Card
  id          string
  columnId    string  (FK → Column)
  title       string
  description string  (optional, markdown)
  dueDate     date    (optional)
  priority    'low' | 'medium' | 'high' | 'critical'  (optional)
  labels      colour[] (red, orange, yellow, green, blue, purple)
  checklist   { id, text, done }[]  (stored as JSON on the card)
  archivedAt  date    (optional, set when the card is archived)
  order       number
  createdAt   date
```

---

## 7. Tech Stack

| Layer                 | Choice               | Reason                                        |
| --------------------- | -------------------- | --------------------------------------------- |
| Framework             | Next.js (App Router) | Consistent with your existing portfolio setup |
| Language              | TypeScript           | Catches errors early, great DX                |
| Styling               | Tailwind CSS         | Fast to write, easy to maintain               |
| Drag & Drop           | `@dnd-kit/core`      | Modern, accessible, actively maintained       |
| State                 | Zustand              | Lightweight, simple API for local state       |
| Persistence (Phase 1) | localStorage         | No backend required to start (since replaced) |
| Persistence (Phase 3) | Supabase             | Hosted Postgres + auth with minimal setup     |
| Tests                 | Vitest               | Fast, works with TypeScript out of the box    |
| Hosting               | Vercel               | Deploys from GitHub, preview URL for each PR  |

---

## 8. Build Phases & Milestones

| Milestone | Deliverable                                              | Status |
| --------- | -------------------------------------------------------- | ------ |
| M1        | Project scaffolding: Next.js + Tailwind + TypeScript     | Done   |
| M2        | Static board layout: hardcoded columns and cards         | Done   |
| M3        | Dynamic state: add/edit/delete boards, columns, cards    | Done   |
| M4        | Drag-and-drop: cards reorder and move between columns    | Done   |
| M4.5      | Drag-and-drop: columns reorder within a board            | Done   |
| M5        | LocalStorage persistence: data survives refresh          | Done   |
| M6        | Richer cards: descriptions, due dates, labels            | Done   |
| M6.5      | Add card uses full modal (labels, priority, due date)    | Done   |
| M7        | Backend + auth: Supabase integration                     | Done   |
| M8        | Polish: search, keyboard shortcuts, light mode toggle    | Done   |
| M9        | Deployed to Vercel                                       | Done   |

Remaining work is tracked in the [GitHub issues](https://github.com/RickBr0wn/kanso/issues).

---

## 9. Definition of Done (per feature)

- Feature works as described in the user story
- No TypeScript errors
- No obvious accessibility issues (keyboard navigable, meaningful labels)
- Looks correct on desktop (1280px) and tablet (768px)

---

## 10. Open Questions

- [x] Should the app support multiple boards, or just one? **Multiple, shown as tabs above the board.**
- [x] What drag-and-drop behaviour is expected when reordering columns? **Drag a column by its handle to move it left or right. Cards keep their order inside it.**
- [x] Should cards have file attachments eventually? **No. Link to files from the card description instead. Storing files would mean hosting anything users upload, cleaning up files the database can't delete for you, and fitting them into backups, which is too much for a one-person board.**
- [x] How does the app know a card is finished, so it stops showing as overdue? **A column can be marked as done, and cards in it are never flagged as overdue ([#13](https://github.com/RickBr0wn/kanso/issues/13)).**
