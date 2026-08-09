// Adds locale-aware page storage to an existing PapaCMS database (idempotent).
//
//   npx tsx scripts/apply-locale-migration.ts

import "dotenv/config";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL!);

async function main() {
  await sql`
    ALTER TABLE "pages"
    ADD COLUMN IF NOT EXISTS "locale" varchar DEFAULT 'en'
  `;
  await sql`UPDATE "pages" SET "locale" = 'en' WHERE "locale" IS NULL`;
  await sql`ALTER TABLE "pages" ALTER COLUMN "locale" SET DEFAULT 'en'`;
  await sql`ALTER TABLE "pages" ALTER COLUMN "locale" SET NOT NULL`;
  await sql`ALTER TABLE "pages" DROP CONSTRAINT IF EXISTS "pages_slug_key"`;
  await sql`ALTER TABLE "pages" DROP CONSTRAINT IF EXISTS "pages_slug_unique"`;
  await sql`DROP INDEX IF EXISTS "pages_slug_unique"`;
  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "pages_slug_locale_unique"
    ON "pages" ("slug", "locale")
  `;

  console.log("Page locale schema applied. Existing pages use English (en).");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
