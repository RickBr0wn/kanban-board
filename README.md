# Kanso

A calm Kanban board for one person. Sign in with GitHub or Google, and your boards are saved to your account.

The public home page is at `/`, and the board itself at `/board`.

**Live site:** [kanso-rb26.vercel.app](https://kanso-rb26.vercel.app)

![The board in dark mode](docs/images/board-dark.png)

## Features

- **Boards, columns and cards:** create, rename and delete each of them, with a separate board per project.
- **Drag and drop:** reorder cards, move them between columns, and reorder columns.
- **Rich cards:** Markdown descriptions, due dates, priorities (Low, Medium, High, Critical), colour labels and checklists with progress shown on the card.
- **Archive:** hide finished cards from the board without deleting them, one at a time or a whole done column at once, then restore or delete them later.
- **Activity:** each card keeps a history of when it was created, moved between columns, edited, archived and restored, shown newest first in the card.
- **Card limits:** give a column a maximum number of cards. Its count turns amber when full and red when over.
- **Search and filter:** find cards by text, label or priority.
- **Keyboard shortcuts:** press `?` in the app to see them all.
- **Light and dark mode:** dark by default, and your choice is remembered.
- **Saved to your account:** data is stored in Supabase (PostgreSQL) and only you can see it.
- **Backup:** export one board or all of them as a JSON file, and import a file to bring them back as new boards.
- **Safe saving:** changes appear straight away. If a save fails, the change is undone and a message explains what went wrong.

| Light mode | Editing a card |
|---|---|
| ![The board in light mode](docs/images/board-light.png) | ![The card editor](docs/images/card-modal.png) |

## Tech stack

- **Framework:** [Next.js 16](https://nextjs.org) (App Router) with React 19
- **Language:** TypeScript
- **Styling:** Tailwind CSS 4
- **Drag and drop:** [dnd-kit](https://dndkit.com)
- **State:** [Zustand](https://zustand.docs.pmnd.rs)
- **Database and sign-in:** [Supabase](https://supabase.com) (PostgreSQL, Row Level Security, GitHub and Google OAuth)
- **Tests:** [Vitest](https://vitest.dev)

## Getting started

### Prerequisites

- Node.js 22 or later
- A free [Supabase](https://supabase.com) account

### 1. Install

```bash
git clone https://github.com/RickBr0wn/kanso.git
cd kanso
npm install
```

### 2. Set up the database

1. Create a Supabase project.
2. Open **SQL Editor** in the dashboard. Paste in each file from `supabase/migrations/` in filename order, and run it. This creates the tables and the security rules that keep each user's data private.

If you use the [Supabase CLI](https://supabase.com/docs/guides/cli), `supabase link` followed by `supabase db push` does step 2 for you.

When a new migration is added later, run it the same way before deploying. Every build checks first that the database has each column the app needs (`npm run check-schema` runs the same check on its own). If one is missing, the build stops and names it. The columns the app needs are listed in `lib/schema.ts`: when a migration adds a column, add it there too.

### 3. Set up sign-in

Sign-in settings are not stored in the database, so set them up by hand in the Supabase dashboard under **Authentication**:

1. **Providers:** enable GitHub and Google, and enter the client ID and secret for each. In GitHub and Google, the callback URL is your Supabase project's `https://<project-ref>.supabase.co/auth/v1/callback`, not your app's. Supabase's guides for [GitHub](https://supabase.com/docs/guides/auth/social-login/auth-github) and [Google](https://supabase.com/docs/guides/auth/social-login/auth-google) explain where to get them.
2. **URL Configuration:** set the Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to the Redirect URLs. When you deploy, add your live site's URL and its `/auth/callback` too.

### 4. Add your keys

```bash
cp sample.env .env.local
```

Fill in `.env.local` with your project's URL and publishable key. `sample.env` explains where to find both. `.env.local` is ignored by git, so your keys are never committed.

### 5. Run it

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in.

![The sign-in page](docs/images/login.png)

## Deploying

The live site runs on [Vercel](https://vercel.com), connected to this GitHub repo. Every push to `main` deploys to production, and every pull request gets its own preview URL.

To deploy your own copy:

1. Import the repo at [vercel.com/new](https://vercel.com/new). Vercel detects Next.js, so the default build settings work.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` as environment variables. Variables starting with `NEXT_PUBLIC_` are built into the code, so redeploy after changing them.
3. In Supabase under **Authentication > URL Configuration**, set the Site URL to your live address and add `https://<your-site>/auth/callback` to the Redirect URLs. Keep `http://localhost:3000/auth/callback` there too, or local sign-in stops working.

Sign-in does not work on preview URLs unless you also add them to the Redirect URLs.

## Scripts

```bash
npm run dev         # Start the development server
npm run build       # Build for production
npm start           # Run the production build
npm run lint        # Check the code with ESLint
npm test            # Run the tests once
npm run test:watch  # Re-run the tests whenever a file changes
```

## Keyboard shortcuts

| Key | Action |
|---|---|
| `N` | Add a card to the first column |
| `C` | Add a column |
| `B` | New board |
| `/` | Focus search |
| `?` | Show shortcuts |
| `Esc` | Close a dialog or form |

## Project structure

```
app/                  Pages and layouts (Next.js App Router)
  (site)/             Public pages: home, sign in, privacy and terms
  board/              The board (signed in only)
  auth/callback/      Finishes sign-in after GitHub or Google
  icon.svg            The ensō mark, used as the tab icon
components/           The board, columns, cards and dialogs
  site/               Header, footer and frame for the public pages
hooks/                Keyboard shortcuts and theme
lib/
  boardFilters.ts     Search and filter logic
  routes.ts           Which pages need sign-in, used by proxy.ts
  dropTarget.ts       Works out where a dragged item lands
  data.ts             Shared types (Board, Column, Card)
  supabase/           Supabase clients for the browser and server
store/                App state (Zustand): boards and toasts
supabase/migrations/  Database tables and security rules
proxy.ts              Runs before each request: refreshes the session, sends visitors to the right page
```

Tests sit next to the code they test, as `*.test.ts`.

## Roadmap

See [REQUIREMENTS.md](./REQUIREMENTS.md) for the full feature plan, and the [issues](https://github.com/RickBr0wn/kanso/issues) for what is being worked on.

## License

Personal project.
