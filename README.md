# Papa CMS

Light-weight, **agent-first** CMS — build your front end with your agent and
edit it in the admin panel.

Pages are stored as JSON documents (a tree of typed "blocks") in Postgres and
rendered by a shared renderer. You build pages either by editing that JSON
directly (the intended workflow — an agent designs the page and seeds it into
the database) or visually in the password-protected admin editor at `/admin`.

- **Framework:** Next.js 16 (App Router)
- **Internationalization:** next-intl with locale-prefixed public routes
- **Database:** Neon Postgres via Drizzle ORM
- **Uploads:** UploadThing (images, video, documents)
- **Styling:** Tailwind CSS v4

## Prerequisites

- **Node.js 20+** (developed on Node 24)
- A **Postgres database** — a free [Neon](https://neon.tech) project works out
  of the box
- An **[UploadThing](https://uploadthing.com) app** (only needed if you want
  media uploads)

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/benhur1337/papa-cms.git
cd papa-cms
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root with the following keys:

```bash
# Postgres connection string (e.g. from your Neon dashboard)
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"

# UploadThing app token (from the UploadThing dashboard). Optional —
# only needed for media uploads.
UPLOADTHING_TOKEN="..."

# Admin login for the /admin area. Choose any username/password.
PAPACMS_USERNAME="admin"
PAPACMS_PASSWORD="choose-a-strong-password"

# Secret used to sign session cookies. Generate one with:
#   openssl rand -base64 32
SESSION_SECRET="..."
```

### 3. Set up the database

Apply the Drizzle migrations to create the `pages` table:

```bash
npx drizzle-kit migrate
```

When upgrading an existing PapaCMS database, apply the idempotent locale
migration. Existing pages are preserved as English:

```bash
npm run db:migrate:locales
```

Seed the included Spanish, French, and German versions of the existing English
site pages. Existing translated rows are preserved:

```bash
npm run seed:translations
```

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to be redirected to the
default English site at `/en`, and
[http://localhost:3000/admin](http://localhost:3000/admin) to sign in to the
editor with the `PAPACMS_USERNAME` / `PAPACMS_PASSWORD` you set above.

## Building pages

There are two ways to create and edit pages:

- **Seed JSON directly (recommended).** Design a page as a `PageDocument` and
  insert it into the database with a short `tsx` script. This is the primary
  workflow and is documented in detail — including the full block schema, a
  worked example, and how to publish a page at a public URL — in
  [`SKILLS.md`](./SKILLS.md).
- **Visual editor.** Sign in at `/admin`, create a page with **+ New Page**,
  choose a language from the dashboard dropdown, and edit it with the
  drag-and-drop editor at `/admin/editor`. Image, Video,
  and Button blocks support uploading media (with a progress bar) or picking
  from previously uploaded files.

> **Note:** Seeding a page creates a database row but not a Next.js route.
> Making a page publicly reachable at its slug is a separate, manual step —
> see the "Publishing a route" section of [`SKILLS.md`](./SKILLS.md).

## Project structure

| Path | Purpose |
|---|---|
| `app/` | Next.js App Router routes (public pages + `/admin`) |
| `app/[locale]/` | Locale-prefixed public routes and localized site chrome |
| `components/` | Renderers and the admin editor UI |
| `i18n/` | Supported languages plus next-intl routing/navigation config |
| `lib/` | Server actions, auth/session, slug + media helpers |
| `src/page-document.ts` | `PageDocument` / `PageNode` schema and defaults |
| `src/db/schema.ts` | Drizzle schema for the `pages` table |
| `drizzle/` | Generated SQL migrations |
| `proxy.ts` | Localizes public routes and guards locale-free `/admin` routes |
| `SKILLS.md` | Full guide to authoring page content as JSON |

## Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run db:migrate:locales` | Add locale-aware page storage to an existing database |
| `npm run seed:translations` | Create missing Spanish, French, and German page documents from the curated copy |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |

## Deploy

Deploy on any platform that supports Next.js. On
[Vercel](https://vercel.com/new), import the repo and add the same environment
variables from your `.env` (`DATABASE_URL`, `UPLOADTHING_TOKEN`,
`PAPACMS_USERNAME`, `PAPACMS_PASSWORD`, `SESSION_SECRET`) in the project
settings before deploying.

---

# Start Vibin!
