import { pgTable, integer, jsonb, varchar, timestamp } from "drizzle-orm/pg-core";
import type { PageDocument } from "@/src/page-document";

export const pagesTable = pgTable("pages", {
  id: integer("id").primaryKey().notNull().generatedByDefaultAsIdentity(),
  title: varchar("title").notNull(),
  slug: varchar("slug").notNull().unique(),
  content: jsonb("content").notNull().$type<PageDocument>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
