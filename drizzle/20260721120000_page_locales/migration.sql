ALTER TABLE "pages" ADD COLUMN IF NOT EXISTS "locale" varchar DEFAULT 'en';

UPDATE "pages"
SET "locale" = 'en'
WHERE "locale" IS NULL;

ALTER TABLE "pages" ALTER COLUMN "locale" SET DEFAULT 'en';
ALTER TABLE "pages" ALTER COLUMN "locale" SET NOT NULL;

ALTER TABLE "pages" DROP CONSTRAINT IF EXISTS "pages_slug_key";
ALTER TABLE "pages" DROP CONSTRAINT IF EXISTS "pages_slug_unique";
DROP INDEX IF EXISTS "pages_slug_unique";

CREATE UNIQUE INDEX IF NOT EXISTS "pages_slug_locale_unique"
ON "pages" ("slug", "locale");
