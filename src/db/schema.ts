import { pgTable, integer, jsonb, varchar, timestamp } from "drizzle-orm/pg-core";
import type { PageDocument } from "@/src/page-document";
import type { FormDocument, FormSubmissionData } from "@/src/form-document";

export const pagesTable = pgTable("pages", {
  id: integer("id").primaryKey().notNull().generatedByDefaultAsIdentity(),
  title: varchar("title").notNull(),
  slug: varchar("slug").notNull().unique(),
  content: jsonb("content").notNull().$type<PageDocument>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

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
