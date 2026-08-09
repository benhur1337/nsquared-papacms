import { pgTable, boolean, integer, jsonb, uniqueIndex, varchar, timestamp } from "drizzle-orm/pg-core";
import type { PageDocument } from "@/src/page-document";
import type { FormDocument, FormSubmissionData } from "@/src/form-document";

export const pagesTable = pgTable(
  "pages",
  {
    id: integer("id").primaryKey().notNull().generatedByDefaultAsIdentity(),
    title: varchar("title").notNull(),
    slug: varchar("slug").notNull(),
    locale: varchar("locale").notNull().default("en"),
    content: jsonb("content").notNull().$type<PageDocument>(),
    // Dynamic pages are served by a Next.js dynamic route segment (e.g.
    // app/[locale]/(site)/portfolio/[project]/page.tsx), so their slug is
    // freely editable from the dashboard without touching route files.
    isDynamic: boolean("is_dynamic").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("pages_slug_locale_unique").on(table.slug, table.locale),
  ],
);

export const formsTable = pgTable("forms", {
  id: integer("id").primaryKey().notNull().generatedByDefaultAsIdentity(),
  name: varchar("name").notNull(),
  content: jsonb("content").notNull().$type<FormDocument>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const formSubmissionsTable = pgTable("form_submissions", {
  id: integer("id").primaryKey().notNull().generatedByDefaultAsIdentity(),
  formId: integer("form_id")
    .notNull()
    .references(() => formsTable.id, { onDelete: "cascade" }),
  data: jsonb("data").notNull().$type<FormSubmissionData>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Single-row table: site-wide settings not tied to any one page's content.
export const settingsTable = pgTable("settings", {
  id: integer("id").primaryKey().notNull().generatedByDefaultAsIdentity(),
  brandLogoUrl: varchar("brand_logo_url"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
