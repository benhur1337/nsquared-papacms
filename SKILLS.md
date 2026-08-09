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
3. **Choose the language and seed the database.** Every page row has a
   supported `locale` (`en`, `es`, `fr`, or `de`). Insert (or upsert) the row into the `pages` table
   with a one-off `tsx` script — see [Seeding the database](#seeding-the-database).
   Do **not** hand-write SQL; use `db`/`pagesTable` from this repo so
   `normalizePageDocument` and the schema types catch mistakes.
4. **Stop there.** Seeding only creates a database row. It does **not**
   create a Next.js route. Tell the user what slug you used and that two
   manual steps remain (see [What the agent does NOT do](#what-the-agent-does-not-do)):
   - Open `/admin/dashboard?locale=<locale>` (sign in first — the admin area is
     password-protected, see [Admin authentication](#admin-authentication)) —
     the seeded page already appears in the list (no need to use "+ New Page")
     and can be opened at `/admin/editor?slug=<slug>&locale=<locale>` for a human pass (copy
     edits, image swaps, spacing tweaks).
   - If the page needs to be publicly reachable at its slug, create the
     matching `app/[locale]/(site)/<slug>/page.tsx` route file yourself (template provided
     below) — this repo does not scaffold routes automatically.

## What the agent does NOT do

- Does not create/modify files under `app/[locale]/(site)/<slug>/` unless explicitly asked.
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
  width: number | `${number}%`;   // pixels, or a percentage of the container
  height: number | `${number}%`;
  objectFit: "contain" | "cover" | "fill";
  borderWidth, borderColor, borderRadius;
}
```

Defaults: `src "/next.svg"`, `alt ""`, `width 640`, `height 360`, `objectFit "cover"`.

`width`/`height` set the image's actual display size on the published page
(not just an aspect-ratio hint for `next/image`) — pick real intended display
sizes, not just the source image's native dimensions. When both are plain
pixel numbers, the rendered image never exceeds its container width either:
it scales down proportionally (aspect ratio preserved) on narrow screens or
tight layouts rather than overflowing. For a size that's intentionally
relative to its container (e.g. an image that should always fill half a
row), use a percentage string instead, e.g. `width: "50%"`.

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

### `gallery`

A carousel of images. No children — the slides are a flat `images` array on
the node itself, not sub-nodes.

```ts
props: {
  images: { id: string; src: string; alt: string }[];
  width: string;    // CSS length string, e.g. "100%"
  height: string;   // CSS length string, e.g. "24rem"
  objectFit: "contain" | "cover" | "fill";
  autoplay: boolean;
  interval: number; // seconds between auto-advances when autoplay is true
  showArrows: boolean;
  showDots: boolean;
  borderWidth, borderColor, borderRadius; // BorderProps
}
```

Defaults: `images []`, `width "100%"`, `height "24rem"`, `objectFit "cover"`,
`autoplay false`, `interval 5`, `showArrows true`, `showDots true`. Each
image's `id` convention is `` `gallery-image-${crypto.randomUUID()}` ``. An
empty `images` array renders a "No images yet" placeholder rather than
nothing. In the editor, the inspector's Images section lets a human upload
multiple files at once, pick from previously uploaded images, edit each
slide's alt text, reorder slides with up/down buttons, and remove slides.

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
- Slugs are locale-free pathnames starting with `/` (e.g. `/`, `/about`,
  `/pricing`), matching what's stored in `pages.slug`. The public locale
  prefix (`/en`, `/fr`, etc.) is routing state and is never stored in the
  slug. Reuse
  `normalizeSlug()` from `lib/slug.ts` if you want the exact same
  normalization the dashboard's "+ New Page" dialog uses.

## Localization and translations

PapaCMS stores each translation as a complete, independently editable
`PageDocument`. A page is uniquely identified by the composite key
`(slug, locale)`, so `/about` can have separate `en`, `es`, `fr`, and `de`
rows. Existing rows created before localization are migrated to `en`.

Supported languages and their dashboard/navbar labels live in
`i18n/routing.ts`:

| locale | language | public URL example |
|---|---|---|
| `en` | English (default) | `/en/about` |
| `es` | Español | `/es/about` |
| `fr` | Français | `/fr/about` |
| `de` | Deutsch | `/de/about` |

Translation workflow:

1. Choose a supported locale before authoring or translating the document.
2. Keep the slug locale-free and identical across translations. Use
   `{slug: "/about", locale: "fr"}`, never `{slug: "/fr/about"}`.
3. Seed with `locale` in both `.values(...)` and the composite conflict
   target `[pagesTable.slug, pagesTable.locale]` (full example below).
4. Review from `/admin/dashboard?locale=fr`. The dashboard language dropdown
   filters normal and dynamic pages, and new pages inherit the selected
   language. Editor links preserve it as `?locale=fr`.
5. Public routes live under the top-level `[locale]` segment. The navbar
   language dropdown uses `next-intl` to stay on the same locale-free pathname
   while replacing its prefix and remembering the choice.

`next-intl` owns locale negotiation, prefixed navigation, and the locale
cookie. PapaCMS owns translated content; do not create message-catalog keys
for page block copy. Internal `button` links and navbar links are localized by
the shared navigation wrapper. External links remain unchanged.

Navbar and footer documents are localized the same way as pages: seed
`/__navbar` and `/__footer` once per locale. If a locale-specific navbar has
not been seeded, the header uses built-in translated fallback labels; if a
locale-specific footer has not been seeded, it uses the plain fallback footer.

### Seeding this repository's existing translations

Changing the navbar language does not machine-translate an English page at
request time. The translated `PageDocument` rows must exist first. This
repository includes curated Spanish, French, and German copy for every
visitor-visible text block in the current English site:

```bash
# Report any English page titles or visible text missing from the translation table.
npm run seed:translations -- --dry-run

# Create missing es/fr/de rows while preserving translations already edited by a human.
npm run seed:translations
```

The source table is `scripts/page-translations.ts`; the idempotent database
writer is `scripts/seed-translations.ts`. It clones every English document,
translates page titles and visible block copy, gives cloned nodes locale-unique
IDs, keeps the same slug/layout/styles/media/links, and inserts one complete row
per target locale. To deliberately refresh all generated translations after
changing the source table, use:

```bash
npm run seed:translations -- --overwrite
```

`--overwrite` replaces existing Spanish, French, and German page documents, so
it also replaces any human edits made to those rows in the dashboard. New
English prose is not translated automatically: add reviewed copy for it to
`scripts/page-translations.ts`, confirm the dry run reports zero missing visible
values, then run the seed command.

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

## Navigation bar & footer (site chrome) — agent-managed only

**The navigation bar and footer cannot be edited from the admin dashboard.**
There is no Layout section in the admin panel, and the visual editor is not
the path for site chrome. The only chrome-related control a human has is the
dashboard's **Branding** section, which uploads a logo image shown in the
navigation bar (`settings.brandLogoUrl`) — nothing else about the navbar or
footer is admin-editable.

Therefore the navbar and footer **must be described to the agent during the
development process**: when building or restyling a site, get the nav links
and footer content from the user (or infer them from the site brief) and
apply them yourself as described below. If a user asks how to change the
navbar or footer, tell them to describe the change to the agent — besides
the logo upload, there is no direct way to edit them from the admin page.

Chrome content lives in the `pages` table under two reserved slugs (constants
in `src/site-chrome.ts`), with one row per locale. It is loaded by
`app/[locale]/(site)/layout.tsx` for the active locale and
rendered around every public page. The two documents are consumed
**differently**:

| Slug | How the live site uses it | Component |
|---|---|---|
| `/__navbar` (`NAVBAR_SLUG`) | **links only** — every `button` block (in document order) becomes one localized nav link (`text` → label, `href` → locale-free destination); all other blocks and all styling are ignored | `components/site-header.tsx` |
| `/__footer` (`FOOTER_SLUG`) | **rendered verbatim** for the active locale through `PageRenderer` inside the dark footer shell | `components/site-footer.tsx` |

To change chrome, seed the documents via script exactly like pages (upsert
on the reserved slug plus locale; see [Seeding the database](#seeding-the-database)).
For changes a document can't express (the header's shell: sticky positioning,
dark-mode colors, hamburger menu, wordmark; the footer's dark shell), edit
the components directly.

The header keeps its own theme-aware shell (sticky, backdrop blur, dark-mode
colors, active-link underline, mobile hamburger, theme toggle, and a wordmark
from the `NEXT_PUBLIC_SITE_NAME` env var) — that's why it only extracts link
data (`extractNavLinks` in `src/site-chrome.ts`) instead of rendering the
document. If no `/__navbar` row exists the header falls back to a hardcoded
link set; if the row exists but has no buttons, the nav renders empty (as
authored). A typical navbar document is a root `section` containing a `row`
with a `heading` brand stand-in and a `row` of `button` links.

The footer document renders as-is, so author it against the shell's dark
background (`#1a1815`): light text colors (`#ede9e2` headings, `#bdb6ab`
body, `#8a837a` muted), and buttons with `backgroundColor: "#1a1815"` to read
as plain links. A typical footer document is a root `section` with a `row` of
`column`s (brand blurb + link lists) and a copyright `paragraph`.

Behavior notes:

- Reserved slugs never appear in the dashboard's Pages list (`getAllPages`
  filters them) and are not routed publicly.
- Saving/seeding a chrome slug takes effect on every public page in that
  locale (the `savePageContent` action revalidates the locale layout; direct
  DB seeds are picked up on the next request in dev).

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
  const locale = "en";
  const content = normalizePageDocument(aboutPage);

  await db
    .insert(pagesTable)
    .values({ title: "About", slug: "/about", locale, content })
    .onConflictDoUpdate({
      target: [pagesTable.slug, pagesTable.locale],
      set: { title: "About", content, updatedAt: new Date() },
    });

  console.log(`Seeded ${locale}:/about`);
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
(`pages.slug` plus `pages.locale` is unique). Never target `pagesTable.slug`
alone: that would prevent the same path from having multiple translations.

`db` reads `DATABASE_URL` from the environment at import time, so
`import "dotenv/config"` must come first.

## Publishing a route (manual, human or agent on request)

Seeding never creates route files. Public routes live under the
`app/[locale]/(site)/` route tree (which wraps them in `next-intl` locale
routing and the site chrome layout). Route files pass their locale-free CMS
slug and the `[locale]` param to the shared helper. There are two ways to make
a slug publicly reachable:

1. **A static route file per slug** — copy this exact pattern into
   `app/[locale]/(site)/<slug>/page.tsx`:

```tsx
// app/[locale]/(site)/about/page.tsx
import { getPageForRoute, type LocaleRouteParams } from "@/lib/localized-page";
import { PageRenderer } from "@/components/page-renderer";
import { welcomePageDocument } from "@/src/page-document";

const slug = "/about";

export default async function Page({ params }: { params: LocaleRouteParams }) {
  const page = await getPageForRoute(params, slug);

  return <PageRenderer document={page?.content ?? welcomePageDocument} />;
}
```

2. **A dynamic route segment for a whole family of slugs** — see
   [Dynamic pages](#dynamic-pages) below. One `[param]` folder serves every
   page whose slug sits under its parent path, no per-slug files needed.

The static snippet is identical except for `slug`. `proxy.ts` negotiates a
supported locale and `lib/localized-page.ts` validates the route param before
querying the `(slug, locale)` row. Only do this step if the user actually asks
for the page to go live at a URL; otherwise leave it seeded-but-unrouted so a
human can review it in `/admin/editor?slug=<slug>&locale=<locale>` first.

## Dynamic pages

Dynamic pages are ordinary `pages` rows with `isDynamic: true`. They use the
same `PageDocument`, editor, and renderer as normal pages — the difference is
**routing and slug lifecycle**:

- They are served by a Next.js **Dynamic Segment**: a route folder wrapped in
  square brackets, e.g.
  `app/[locale]/(site)/portfolio/[project]/page.tsx`. Because that one file
  matches *any* value in its segment and builds the locale-free slug from the
  bracket param, every row in the active locale whose slug is
  `/portfolio/<anything>` goes live automatically — seeding a new dynamic
  page under an existing `[param]` folder needs **no route file at all**.
- Their slug is **editable after creation**, inline from the dashboard's
  **Dynamic Pages** section (normal pages' slugs are fixed once created).
  Renames take effect immediately since no route file names the slug.
- `updatePageSlug` in `lib/actions.ts` enforces this: it rejects non-dynamic
  pages, normalizes via `normalizeSlug`, and requires a **nested slug** (at
  least two segments, e.g. `/portfolio/my-project`) so the slug can sit under
  a `[param]` folder.
  `createPage(title, slug, { dynamic: true, locale: "fr" })` applies the same
  nesting rule and stores the selected language.

The dashboard's Pages section lists only non-dynamic pages
(`getAllPages` filters on the flag and selected locale); dynamic ones appear
in the Dynamic Pages section (`getDynamicPages` applies the same locale
filter), each row with an inline slug input + save/cancel, and a "+ New Dynamic
Page" dialog.

**Seeding a dynamic page** is identical to a normal page plus the flag —
include `isDynamic: true` in both the insert values and the conflict update:

```ts
await db
  .insert(pagesTable)
  .values({
    title: "Mon projet",
    slug: "/portfolio/my-project",
    locale: "fr",
    content,
    isDynamic: true,
  })
  .onConflictDoUpdate({
    target: [pagesTable.slug, pagesTable.locale],
    set: { title: "Mon projet", content, isDynamic: true, updatedAt: new Date() },
  });
```

**Creating a new dynamic route segment** (only when a new *family* of pages is
needed, e.g. `/blog/<post>`): add
`app/[locale]/(site)/blog/[post]/page.tsx` using the same params-based pattern
as `app/[locale]/(site)/portfolio/[project]/page.tsx` (validate `locale`, build
`/blog/${post}`, fetch that slug and locale, and call `notFound()` when no row
matches). After that, any number of translated dynamic pages can be seeded
under `/blog/…` with zero further route work.

Gotchas:

- A dynamic page's slug must sit **directly** under the dynamic segment's
  parent: `[param]` matches exactly one segment, so `/portfolio/a/b` is *not*
  served by `portfolio/[project]` (use a catch-all `[...param]` folder if you
  ever need depth).
- Seeding a dynamic page whose slug has no matching `[param]` folder leaves it
  publicly unreachable (still editable at
  `/admin/editor?slug=…&locale=<locale>`), exactly
  like an unrouted normal page.
- The existing dynamic segment in this repo is
  `app/[locale]/(site)/portfolio/[project]/page.tsx`; all translated
  `/portfolio/<project>` pages are dynamic pages.

Public routes like this are **not** behind auth — only `/admin/*` requires a
login. Seeded pages you don't route stay reachable to a signed-in human via
`/admin/editor?slug=<slug>&locale=<locale>`.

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
| `src/site-chrome.ts` | Reserved navbar/footer slugs, `extractNavLinks`, default chrome documents |
| `components/site-header.tsx` | Theme-aware sticky header; nav links come from the `/__navbar` document |
| `components/site-footer.tsx` | Dark footer shell; renders the `/__footer` document verbatim |
| `i18n/routing.ts` | Supported locales, labels, default locale, and `next-intl` routing config |
| `i18n/navigation.ts` | Locale-aware `Link`, pathname, and router wrappers |
| `i18n/request.ts` | Per-request `next-intl` locale config; page copy remains in PapaCMS |
| `app/[locale]/layout.tsx` | Validates the public locale and provides `next-intl` context |
| `app/[locale]/(site)/layout.tsx` | Loads locale-specific chrome + brand logo and wraps every public page |
| `src/db/schema.ts` | `pagesTable` (composite slug/locale uniqueness and `isDynamic`), forms tables |
| `src/index.ts` | Drizzle `db` client (Neon Postgres) |
| `lib/actions.ts` | Locale-aware page reads, saves, lists, creates, and dynamic slug updates |
| `lib/localized-page.ts` | Shared locale validation and static-route page/metadata lookup |
| `app/[locale]/(site)/portfolio/[project]/page.tsx` | Dynamic segment serving translated `/portfolio/<project>` pages |
| `components/dynamic-page-row.tsx` | Dashboard row with inline slug editing for dynamic pages |
| `components/dashboard-locale-switcher.tsx` | Dashboard language dropdown and page-list filter navigation |
| `lib/form-actions.ts` | Server actions: `getAllForms`, `getFormById`, `createForm`, `saveForm`, `submitForm` |
| `components/form-builder.tsx` | Visual form builder (`/admin/form-builder?id=`) |
| `components/cms-form.tsx` | Public form renderer + submission handling |
| `lib/slug.ts` | `normalizeSlug()` |
| `components/page-renderer.tsx` | Read-only renderer used by public routes |
| `components/admin-editor.tsx` | Visual drag-and-drop editor (`/admin/editor`) |
| `app/admin/dashboard/page.tsx` | Lists all pages, "+ New Page" dialog, log-out |
| `app/admin/editor/page.tsx` | Editor route, reads `?slug=` and `?locale=` |
| `app/admin/login/page.tsx` | Admin login form |
| `lib/auth.ts` | `login`/`logout` server actions |
| `lib/session.ts` | JWT session cookie: `createSession`/`verifySession` |
| `lib/media.ts` | `listMediaFiles()` — lists uploaded files for the editor picker |
| `scripts/apply-locale-migration.ts` | Idempotently upgrades existing pages to the composite locale key |
| `scripts/page-translations.ts` | Curated Spanish, French, and German copy for the current English site |
| `scripts/seed-translations.ts` | Audits or seeds complete translated `PageDocument` rows from English |
| `proxy.ts` | Composes `next-intl` public routing with locale-free `/admin/*` authentication |
