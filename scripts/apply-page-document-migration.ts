import "dotenv/config";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL!);

const welcomeDocument = {
  version: 1,
  root: {
    id: "root-section",
    type: "section",
    props: {
      variant: "centeredFullscreen",
    },
    children: [
      {
        id: "welcome-heading",
        type: "heading",
        props: {
          text: "Welcome to PapaCMS",
          variant: "heroTitle",
        },
      },
    ],
  },
};
const welcomeDocumentJson = JSON.stringify(welcomeDocument);
const welcomeDocumentSqlLiteral = welcomeDocumentJson.replaceAll("'", "''");

async function main() {
  await sql`ALTER TABLE "pages" ADD COLUMN IF NOT EXISTS "slug" varchar`;
  await sql`
    UPDATE "pages"
    SET "slug" = '/'
    WHERE "id" = (
      SELECT "id"
      FROM "pages"
      ORDER BY "id"
      LIMIT 1
    ) AND "slug" IS NULL
  `;
  await sql`
    UPDATE "pages"
    SET "slug" = '/page-' || "id"
    WHERE "slug" IS NULL
  `;
  await sql`ALTER TABLE "pages" ALTER COLUMN "slug" SET NOT NULL`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS "pages_slug_unique" ON "pages" ("slug")`;
  await sql.query(`
    ALTER TABLE "pages"
    ALTER COLUMN "content" TYPE jsonb
    USING '${welcomeDocumentSqlLiteral}'::jsonb
  `);
  await sql.query(
    `
      INSERT INTO "pages" ("title", "slug", "content")
      VALUES ('Home', '/', $1::jsonb)
      ON CONFLICT ("slug") DO UPDATE
      SET
        "title" = EXCLUDED."title",
        "content" = EXCLUDED."content",
        "updated_at" = now()
    `,
    [welcomeDocumentJson],
  );

  console.log("Page document schema applied.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
