ALTER TABLE "pages" ADD COLUMN IF NOT EXISTS "slug" varchar;

UPDATE "pages"
SET "slug" = '/'
WHERE "id" = (
  SELECT "id"
  FROM "pages"
  ORDER BY "id"
  LIMIT 1
) AND "slug" IS NULL;

UPDATE "pages"
SET "slug" = '/page-' || "id"
WHERE "slug" IS NULL;

ALTER TABLE "pages" ALTER COLUMN "slug" SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "pages_slug_unique" ON "pages" ("slug");

ALTER TABLE "pages"
ALTER COLUMN "content" TYPE jsonb
USING '{
  "version": 1,
  "root": {
    "id": "root-section",
    "type": "section",
    "props": {
      "variant": "centeredFullscreen"
    },
    "children": [
      {
        "id": "welcome-heading",
        "type": "heading",
        "props": {
          "text": "Welcome to PapaCMS",
          "variant": "heroTitle"
        }
      }
    ]
  }
}'::jsonb;

INSERT INTO "pages" ("title", "slug", "content")
VALUES (
  'Home',
  '/',
  '{
    "version": 1,
    "root": {
      "id": "root-section",
      "type": "section",
      "props": {
        "variant": "centeredFullscreen"
      },
      "children": [
        {
          "id": "welcome-heading",
          "type": "heading",
          "props": {
            "text": "Welcome to PapaCMS",
            "variant": "heroTitle"
          }
        }
      ]
    }
  }'::jsonb
)
ON CONFLICT ("slug") DO UPDATE
SET
  "title" = EXCLUDED."title",
  "content" = EXCLUDED."content",
  "updated_at" = now();
