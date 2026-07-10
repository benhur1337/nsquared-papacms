"use server"

import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { normalizePageDocument, welcomePageDocument, type PageDocument } from "@/src/page-document";
import { normalizeSlug } from "@/lib/slug";
import { verifySession } from "@/lib/session";
import { pagesTable } from "@/src/db/schema";
import { db } from "@/src/index";

export async function getPageContent(slug: string) {
  const [page] = await db
    .select()
    .from(pagesTable)
    .where(eq(pagesTable.slug, slug))
    .limit(1);

  if (!page) {
    return null;
  }

  return {
    ...page,
    content: normalizePageDocument(page.content),
  };
}

export async function savePageContent(slug: string, content: PageDocument) {
  if (!(await verifySession())) {
    throw new Error("Unauthorized");
  }

  const normalizedContent = normalizePageDocument(content);
  const [page] = await db
    .select({ id: pagesTable.id })
    .from(pagesTable)
    .where(eq(pagesTable.slug, slug))
    .limit(1);

  if (page) {
    await db
      .update(pagesTable)
      .set({
        content: normalizedContent,
        updatedAt: new Date(),
      })
      .where(eq(pagesTable.id, page.id));
  } else {
    await db.insert(pagesTable).values({
      title: slug === "/" ? "Home" : slug,
      slug,
      content: normalizedContent,
    });
  }

  revalidatePath(slug);
  revalidatePath("/admin/dashboard");
}

export async function getAllPages() {
  return db
    .select({
      id: pagesTable.id,
      title: pagesTable.title,
      slug: pagesTable.slug,
      updatedAt: pagesTable.updatedAt,
    })
    .from(pagesTable)
    .orderBy(desc(pagesTable.updatedAt));
}

export async function createPage(
  title: string,
  slug: string,
): Promise<{ success: true; slug: string } | { success: false; error: string }> {
  if (!(await verifySession())) {
    return { success: false, error: "Unauthorized. Please log in again." };
  }

  const trimmedTitle = title.trim();
  const normalizedSlug = normalizeSlug(slug);

  if (!trimmedTitle) {
    return { success: false, error: "Title is required." };
  }

  try {
    await db.insert(pagesTable).values({
      title: trimmedTitle,
      slug: normalizedSlug,
      content: welcomePageDocument,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { success: false, error: `A page with slug "${normalizedSlug}" already exists.` };
    }

    throw error;
  }

  revalidatePath("/admin/dashboard");

  return { success: true, slug: normalizedSlug };
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === "23505";
}
