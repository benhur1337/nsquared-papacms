# PapaCMS — Agent Skills

PapaCMS is an **agent-first** headless CMS. Pages are stored as JSON documents
(a tree of typed "blocks") in Postgres and rendered by a shared renderer. A
human can visually edit that JSON afterward at `/admin`, but the expected
workflow is that **an agent designs the page and writes the JSON directly**,
then seeds it into the database with a script. Do not try to build pages by
driving the visual editor's UI — write the JSON and insert it.

## The end-to-end workflow

1. **Design the page.** Decide on the block layout (sections, rows, columns,
   text, media, buttons) the same way you'd sketch a component tree.
2. **Write it as a `PageDocument`.** Follow the schema below exactly — see
   [Schema reference](#schema-reference) and the [worked example](#worked-example).
3. **Seed the database.** Insert (or upsert) the row into the `pages` table
   with a one-off `tsx` script — see [Seeding the database](#seeding-the-database).
   Do **not** hand-write SQL; use `db`/`pagesTable` from this repo so
   `normalizePageDocument` and the schema types catch mistakes.
4. **Stop there.** Seeding only creates a database row. It does **not**
   create a Next.js route. Tell the user what slug you used and that two
   manual steps remain (see [What the agent does NOT do](#what-the-agent-does-not-do)):
   - Open `/admin/dashboard` (sign in first — the admin area is
     password-protected, see [Admin authentication](#admin-authentication)) —
     the seeded page already appears in the list (no need to use "+ New Page")
     and can be opened at `/admin/editor?slug=<slug>` for a human pass (copy
     edits, image swaps, spacing tweaks).
   - If the page needs to be publicly reachable at its slug, create the
     matching `app/<slug>/page.tsx` route file yourself (template provided
     below) — this repo does not scaffold routes automatically.

## What the agent does NOT do

- Does not create/modify files under `app/<slug>/` unless explicitly asked.
  Seeding content and wiring up a public route are separate steps.
- Does not use the `/admin/dashboard` "+ New Page" dialog — that's a
  human-facing convenience that only writes `{ title, slug, content:
  welcomePageDocument }`. Writing the full JSON directly is more precise.
- Does not need to touch UploadThing to design a page. Use a placeholder
  `src` (or an existing public URL) for images/videos; a human can swap it
  for a real upload later via the editor. Each Image, Video, and Button block
  has, next to its Source/Href field, an upload button (with a live progress
  bar) and a "pick from previously uploaded files" browser that lists media
  already in UploadThing storage.

## Schema reference

Types live in `src/page-document.ts`. A `PageDocument` is:

```ts
type PageDocument = {
  version: 1; // always 1
  root: SectionNode; // exactly one root, always type "section"
};
```

Every node has a unique `id: string` (convention: `` `${type}-${crypto.randomUUID()}` ``,
matching `createNode()` in `components/admin-editor.tsx`) and a `type`.

### Container-family nodes (`section`, `container`, `row`, `column`)

These four all render as `flex` boxes and can hold `children: PageNode[]`.
`section` and `container` are `flex-col` with a `width`/`height`; `row` is
`flex-row`, `column` is `flex-col` — both use `alignItems`/`justifyContent`
instead of width/height.

| type | extra props | notes |
|---|---|---|
| `section` | `name, width, height` | root node only, one per document |
| `container` | `name, width, height` | generic nestable box |
| `row` | `name, alignItems, justifyContent` | children side by side |
| `column` | `name, alignItems, justifyContent` | children stacked |

All four also get `BorderProps` (`borderWidth, borderColor, borderRadius`)
and `SpacingProps` (`padding, margin, gap`) — all CSS length **strings**
(e.g. `"1rem"`, `"100%"`, `"auto"`), except colors which are 6-digit hex
strings (`"#111111"`).

`row` also gets a `.cms-row` class (defined in `app/globals.css`) that
switches it to `flex-direction: column` below 768px, so a row of children
you laid out side by side automatically stacks on mobile — no extra props
or a separate mobile layout needed.

- `alignItems`: `"start" | "center" | "end" | "stretch"`
- `justifyContent`: `"start" | "center" | "end" | "between" | "around"`
- Defaults if a field is odd/missing (silently applied by `normalizePageDocument`):
  `borderWidth/borderRadius: "0rem"`, `borderColor: "#000000"`,
  `padding/margin: "0rem"`, `gap: "0rem"` for section/container,
  `gap: "1rem"` for row/column, `alignItems: "stretch"`, `justifyContent: "start"`.

### Text nodes (`heading`, `paragraph`)

```ts
props: {
  text: string;
  fontSize: string;    // e.g. "2rem"
  fontWeight: string;  // e.g. "700"
  textAlign: "left" | "center" | "right";
  color: string;        // "#rrggbb"
  borderWidth, borderColor, borderRadius; // BorderProps
}
```

No children. `heading` renders as an editable `<h1>`, `paragraph` as an
editable `<p>`. Defaults: heading `fontSize "2rem"`/`fontWeight "700"`,
paragraph `fontSize "1rem"`/`fontWeight "400"`, both `textAlign "left"`,
`color "#111111"`.

### `image`

```ts
props: {
  src: string;
  alt: string;
  width: number;   // pixels, NOT a string — unlike every other size field
  height: number;  // pixels
  objectFit: "contain" | "cover" | "fill";
  borderWidth, borderColor, borderRadius;
}
```

Defaults: `src "/next.svg"`, `alt ""`, `width 640`, `height 360`, `objectFit "cover"`.

`width`/`height` are rendered as literal pixel dimensions on the published
page (not just an aspect-ratio hint for `next/image`) — the values you pick
directly set how large the image displays. Pick real intended display sizes,
not just the source image's native dimensions.

### `video`

```ts
props: {
  src: string;
  width: string;   // CSS length string here, unlike image
  height: string;
  controls: boolean;
  autoplay: boolean;
  loop: boolean;
  muted: boolean;
  borderWidth, borderColor, borderRadius;
}
```

Defaults: `src ""`, `width "40rem"`, `height "22.5rem"`, `controls true`,
`autoplay/loop/muted false`.

### `button`

```ts
props: {
  text: string;
  href: string;
  fontSize, fontWeight, textAlign, color; // TypographyProps
  backgroundColor: string;
  hoverColor: string;
  hoverBackgroundColor: string;
  borderWidth, borderColor, borderRadius;
}
```

Renders as a styled `<a>`. Defaults: `href "#"`, `fontSize "1rem"`,
`fontWeight "600"`, `color "#ffffff"`, `backgroundColor "#111111"`,
`hoverColor "#ffffff"`, `hoverBackgroundColor "#333333"`.

### `form`

```ts
props: {
  formId: number | null; // id of a row in the `forms` table
}
```

No children, no style props. Renders the referenced form (fields + submit
button) on the published page; in the editor canvas it shows as a placeholder
card. `formId: null` (or a dangling id) renders nothing publicly. Create the
form first (see [Forms](#forms)) and reference its id here.

### Important gotchas

- **Failures are silent.** If `root` doesn't structurally match `SectionNode`
  (per `isPageNode` in `src/page-document.ts`), `normalizePageDocument`
  throws nothing — it just discards your whole document and returns the
  generic welcome page. Double-check your JSON against the schema instead of
  relying on an error to catch mistakes.
- Colors that aren't valid `#rrggbb` hex are silently reset to the type's
  default color, not rejected.
- Don't reuse `id`s across nodes, including across different pages you seed
  in the same session.
- Slugs are full pathnames starting with `/` (e.g. `/`, `/about`,
  `/pricing`), matching what's stored in `pages.slug`. Reuse
  `normalizeSlug()` from `lib/slug.ts` if you want the exact same
  normalization the dashboard's "+ New Page" dialog uses.

## Worked example

```ts
import type { PageDocument } from "@/src/page-document";

const aboutPage: PageDocument = {
  version: 1,
  root: {
    id: "root-section",
    type: "section",
    props: {
      name: "Main",
      width: "100%",
      height: "auto",
      borderWidth: "0rem",
      borderColor: "#000000",
      borderRadius: "0rem",
      padding: "2rem",
      margin: "0rem",
      gap: "1.5rem",
    },
    children: [
      {
        id: "about-heading",
        type: "heading",
        props: {
          text: "About us",
          fontSize: "2.5rem",
          fontWeight: "700",
          textAlign: "left",
          color: "#111111",
          borderWidth: "0rem",
          borderColor: "#000000",
          borderRadius: "0rem",
        },
      },
      {
        id: "about-paragraph",
        type: "paragraph",
        props: {
          text: "We build things.",
          fontSize: "1rem",
          fontWeight: "400",
          textAlign: "left",
          color: "#374151",
          borderWidth: "0rem",
          borderColor: "#000000",
          borderRadius: "0rem",
        },
      },
      {
        id: "about-row",
        type: "row",
        props: {
          name: "Row",
          alignItems: "center",
          justifyContent: "between",
          borderWidth: "0rem",
          borderColor: "#000000",
          borderRadius: "0rem",
          padding: "0rem",
          margin: "0rem",
          gap: "1rem",
        },
        children: [
          {
            id: "about-image",
            type: "image",
            props: {
              src: "/next.svg",
              alt: "Team photo",
              width: 640,
              height: 360,
              objectFit: "cover",
              borderWidth: "0rem",
              borderColor: "#000000",
              borderRadius: "0.5rem",
            },
          },
          {
            id: "about-button",
            type: "button",
            props: {
              text: "Contact us",
              href: "/contact",
              fontSize: "1rem",
              fontWeight: "600",
              textAlign: "center",
              color: "#ffffff",
              backgroundColor: "#111111",
              hoverColor: "#ffffff",
              hoverBackgroundColor: "#333333",
              borderWidth: "0rem",
              borderColor: "#000000",
              borderRadius: "0.5rem",
            },
          },
        ],
      },
    ],
  },
};
```

## Navigation bar & footer (site chrome)

The navbar and footer use the **same `PageDocument` paradigm as pages**: they
are rows in the `pages` table under two reserved slugs (constants in
`src/site-chrome.ts`):

| Slug | Rendered as | Component |
|---|---|---|
| `/__navbar` (`NAVBAR_SLUG`) | sticky `<header>` at the top of every public page | `components/site-navbar.tsx` |
| `/__footer` (`FOOTER_SLUG`) | `<footer>` at the bottom of every public page | `components/site-footer.tsx` |

`app/layout.tsx` renders `<SiteNavbar />` above and `<SiteFooter />` below
`{children}` on every non-`/admin` route (it checks the `x-pathname` header).
Both components load their document with `getPageContent(<slug>)` and render
it through the shared `PageRenderer` — if no row exists for the slug, they
render nothing, so chrome is strictly opt-in.

**When creating a website, seed the navbar/footer as part of the process** —
seed them exactly like pages (upsert on the reserved slug; see
[Seeding the database](#seeding-the-database)). Sensible starting documents
(`defaultNavbarDocument` / `defaultFooterDocument` in `src/site-chrome.ts`)
can be imported and customized instead of writing one from scratch. A typical
navbar document is a root `section` containing a `row`
(`justifyContent: "between"`, `alignItems: "center"`) with a `heading` brand
on the left and a `row` of `button` links on the right; use white/transparent
`backgroundColor` on buttons for a link-like look.

Behavior notes:

- The navbar **sticks to the top by default** (`sticky top-0 z-50`, white
  background, bottom border) — this styling lives in `site-navbar.tsx`, not
  in the document.
- Reserved slugs never appear in the dashboard's Pages list (`getAllPages`
  filters them) and are not meant to be routed publicly. Humans edit them
  from the dashboard's **Layout** section, which opens the same visual editor
  (`/admin/editor?slug=/__navbar`); on first open the editor starts from the
  default navbar/footer document instead of the welcome page.
- Saving a chrome slug revalidates the whole layout, so changes appear on
  every public page immediately.

## Forms

Forms live in their own `forms` table (id, name, content jsonb, timestamps)
as a `FormDocument` (types in `src/form-document.ts`):

```ts
type FormDocument = {
  version: 1;
  fields: FormField[];
  settings: { submitLabel: string; successMessage: string };
};

type FormField = {
  id: string; // convention: `field-${crypto.randomUUID()}`
  type: "text" | "email" | "textarea" | "select" | "checkbox";
  props: {
    label: string;
    placeholder: string; // ignored for checkbox
    required: boolean;
    options: string[];   // select only; [] otherwise
  };
};
```

Seed forms the same way as pages — insert into `formsTable` with
`normalizeFormDocument()` from `@/src/form-document`, then reference the row's
id from a page's `form` node. A human can edit the form later at
`/admin/form-builder?id=<id>` (linked from the dashboard's Forms section,
which also has a "+ New Form" dialog).

Visitor submissions are validated server-side (`submitForm` in
`lib/form-actions.ts` — required fields, email format) and stored in the
`form_submissions` table keyed by field label. Submitting requires no auth;
creating/saving forms does.

## Seeding the database

Write a one-off script under `scripts/` and run it with `tsx` from the
**project root** (so the `@/` path alias resolves):

```ts
// scripts/seed-about.ts
import "dotenv/config";
import { db } from "@/src/index";
import { pagesTable } from "@/src/db/schema";
import { normalizePageDocument } from "@/src/page-document";
// ...import or inline your PageDocument, e.g. `aboutPage` from the example above

async function main() {
  const content = normalizePageDocument(aboutPage);

  await db
    .insert(pagesTable)
    .values({ title: "About", slug: "/about", content })
    .onConflictDoUpdate({
      target: pagesTable.slug,
      set: { title: "About", content, updatedAt: new Date() },
    });

  console.log("Seeded /about");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
```

```bash
npx tsx scripts/seed-about.ts
```

Always run `normalizePageDocument()` on your document before inserting —
it fills in any defaults you left out and guarantees the shape matches what
the renderer/editor expect. Use `.onConflictDoUpdate` (as above) rather than
plain `.insert()` so the script is safe to re-run while iterating on content
(`pages.slug` is unique).

`db` reads `DATABASE_URL` from the environment at import time, so
`import "dotenv/config"` must come first.

## Publishing a route (manual, human or agent on request)

Seeding never creates route files. `app/page.tsx` (the only existing public
route) reads the incoming pathname via a `x-pathname` header set by
`proxy.ts` (Next.js 16 renamed Middleware to Proxy) and looks up
`pages.slug === pathname`. To make another slug publicly reachable, copy this
exact pattern into `app/<slug>/page.tsx`:

```tsx
// app/about/page.tsx
import { headers } from "next/headers";
import { getPageContent } from "@/lib/actions";
import { PageRenderer } from "@/components/page-renderer";
import { welcomePageDocument } from "@/src/page-document";

export default async function Page() {
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "/";
  const page = await getPageContent(pathname);

  return <PageRenderer document={page?.content ?? welcomePageDocument} />;
}
```

This snippet is identical for every slug — `proxy.ts` already handles
routing the right pathname to it. Only do this step if the user actually
asks for the page to go live at a URL; otherwise leave it seeded-but-unrouted
so a human can review it in `/admin/editor` first.

Public routes like this are **not** behind auth — only `/admin/*` requires a
login. Seeded pages you don't route stay reachable to a signed-in human via
`/admin/editor?slug=<slug>`.

## Admin authentication

The `/admin` area (dashboard and editor) is gated behind a single shared
admin login, configured with `PAPACMS_USERNAME` / `PAPACMS_PASSWORD` in
`.env`. `proxy.ts` redirects unauthenticated `/admin/*` requests to
`/admin/login`, and each admin page plus the mutating server actions
(`savePageContent`, `createPage`) and the UploadThing endpoints re-verify the
session server-side via `verifySession()` from `lib/session.ts`. Sessions are
signed JWTs stored in an HttpOnly cookie (see `lib/auth.ts` and
`lib/session.ts`).

This matters for seeding: inserting a row with `db`/`pagesTable` writes
straight to Postgres and bypasses auth entirely — you never need credentials
to seed. You only hit the login when a human opens `/admin` in a browser.

## Reference: key files

| File | Purpose |
|---|---|
| `src/page-document.ts` | `PageDocument`/`PageNode` types, defaults, `normalizePageDocument` |
| `src/form-document.ts` | `FormDocument`/`FormField` types, `normalizeFormDocument` |
| `src/site-chrome.ts` | Reserved navbar/footer slugs + default chrome documents |
| `components/site-navbar.tsx` | Sticky navbar rendered in `app/layout.tsx` on public pages |
| `components/site-footer.tsx` | Footer rendered in `app/layout.tsx` on public pages |
| `src/db/schema.ts` | `pagesTable`, `formsTable`, `formSubmissionsTable` |
| `src/index.ts` | Drizzle `db` client (Neon Postgres) |
| `lib/actions.ts` | Server actions: `getPageContent`, `savePageContent`, `getAllPages`, `createPage` |
| `lib/form-actions.ts` | Server actions: `getAllForms`, `getFormById`, `createForm`, `saveForm`, `submitForm` |
| `components/form-builder.tsx` | Visual form builder (`/admin/form-builder?id=`) |
| `components/cms-form.tsx` | Public form renderer + submission handling |
| `lib/slug.ts` | `normalizeSlug()` |
| `components/page-renderer.tsx` | Read-only renderer used by public routes |
| `components/admin-editor.tsx` | Visual drag-and-drop editor (`/admin/editor`) |
| `app/admin/dashboard/page.tsx` | Lists all pages, "+ New Page" dialog, log-out |
| `app/admin/editor/page.tsx` | Editor route, reads `?slug=` |
| `app/admin/login/page.tsx` | Admin login form |
| `lib/auth.ts` | `login`/`logout` server actions |
| `lib/session.ts` | JWT session cookie: `createSession`/`verifySession` |
| `lib/media.ts` | `listMediaFiles()` — lists uploaded files for the editor picker |
| `proxy.ts` | Sets `x-pathname`; redirects unauthenticated `/admin/*` to login |
