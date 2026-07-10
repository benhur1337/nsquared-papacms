---
name: verify
description: How to build, run, and drive PapaCMS (this repo) to verify changes at runtime.
---

# Verifying PapaCMS changes

## Launch

- `npm run dev` — but Next 16 refuses a second dev instance for the same project dir, even on another port. If port 3000 is already listening (check `lsof -i :3000 -sTCP:LISTEN`), that IS this project's dev server and it hot-reloads your changes — drive it directly instead of starting a new one.
- Dev server log: `.next/dev/logs/next-development.log` (JSON lines; server errors and warnings land here, not in your terminal).

## Surfaces

- Public pages: `/`, `/about`, plus CMS pages by slug.
- Admin: `/admin` (redirects), `/admin/dashboard`, `/admin/editor?slug=...`, `/admin/login`.
- Auth: session JWT in `session` cookie (see `lib/session.ts`); admin credentials in `.env` (`PAPACMS_USERNAME` / `PAPACMS_PASSWORD`). Never echo the values.
- Upload API: `POST /api/uploadthing?actionType=upload&slug=imageUploader` — good for probing auth without a real file.

## Driving server actions with curl/python (no browser)

Server-action form POSTs are replayable, with two gotchas:

1. **`Origin: http://localhost:3000` header is required** — without it Next's CSRF check silently ignores the action and returns 200 ("Missing `origin` header" warning in the dev log).
2. The SSR'd HTML contains hidden inputs carrying the action reference. Extract every `<input type="hidden" name="..." value="...">` inside the target `<form>` and include them in a multipart POST to the page's own URL. Client-component forms (useActionState) use `$ACTION_REF_n` + `$ACTION_n:0/1` + `$ACTION_KEY`; server-component forms use a single `$ACTION_ID_<hash>`.

Success responses are `303` with a `location` header; returned action state (e.g. validation errors) comes back as a 200 whose body contains the re-rendered flight payload — grep it for the expected message.
