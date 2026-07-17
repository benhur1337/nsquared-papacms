"use server"

import { and, desc, eq, notInArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { normalizePageDocument, welcomePageDocument, type PageDocument } from "@/src/page-document";
import { FOOTER_SLUG, NAVBAR_SLUG } from "@/src/site-chrome";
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
      title: slug === "/"
        ? "Home"
        : slug === NAVBAR_SLUG
          ? "Navigation bar"
          : slug === FOOTER_SLUG
            ? "Footer"
            : slug,
      slug,
      content: normalizedContent,
    });
  }

  if (slug === NAVBAR_SLUG || slug === FOOTER_SLUG) {
    // Navbar/footer render in the root layout, so every public page changes
    revalidatePath("/", "layout");
  } else {
    revalidatePath(slug);
  }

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
    .where(
      and(
        notInArray(pagesTable.slug, [NAVBAR_SLUG, FOOTER_SLUG]),
        eq(pagesTable.isDynamic, false),
      ),
    )
    .orderBy(desc(pagesTable.updatedAt));
}

export async function getDynamicPages() {
  return db
    .select({
      id: pagesTable.id,
      title: pagesTable.title,
      slug: pagesTable.slug,
      updatedAt: pagesTable.updatedAt,
    })
    .from(pagesTable)
    .where(eq(pagesTable.isDynamic, true))
    .orderBy(desc(pagesTable.updatedAt));
}

export async function createPage(
  title: string,
  slug: string,
  options?: { dynamic?: boolean },
): Promise<{ success: true; slug: string } | { success: false; error: string }> {
  if (!(await verifySession())) {
    return { success: false, error: "Unauthorized. Please log in again." };
  }

  const trimmedTitle = title.trim();
  const normalizedSlug = normalizeSlug(slug);
  const isDynamic = options?.dynamic === true;

  if (!trimmedTitle) {
    return { success: false, error: "Title is required." };
  }

  if (isDynamic && !isNestedSlug(normalizedSlug)) {
    return {
      success: false,
      error: "Dynamic pages need a nested slug (e.g. /portfolio/my-project) so a [param] route segment can serve them.",
    };
  }

  try {
    await db.insert(pagesTable).values({
      title: trimmedTitle,
      slug: normalizedSlug,
      content: welcomePageDocument,
      isDynamic,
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

export async function updatePageSlug(
  id: number,
  slug: string,
): Promise<{ success: true; slug: string } | { success: false; error: string }> {
  if (!(await verifySession())) {
    return { success: false, error: "Unauthorized. Please log in again." };
  }

  const normalizedSlug = normalizeSlug(slug);

  const [page] = await db
    .select({ slug: pagesTable.slug, isDynamic: pagesTable.isDynamic })
    .from(pagesTable)
    .where(eq(pagesTable.id, id))
    .limit(1);

  if (!page) {
    return { success: false, error: "Page not found." };
  }

  if (!page.isDynamic) {
    return { success: false, error: "Only dynamic pages can have their slug edited." };
  }

  if (!isNestedSlug(normalizedSlug)) {
    return {
      success: false,
      error: "Dynamic pages need a nested slug (e.g. /portfolio/my-project) so a [param] route segment can serve them.",
    };
  }

  if (normalizedSlug === page.slug) {
    return { success: true, slug: normalizedSlug };
  }

  try {
    await db
      .update(pagesTable)
      .set({ slug: normalizedSlug, updatedAt: new Date() })
      .where(eq(pagesTable.id, id));
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { success: false, error: `A page with slug "${normalizedSlug}" already exists.` };
    }

    throw error;
  }

  revalidatePath(page.slug);
  revalidatePath(normalizedSlug);
  revalidatePath("/admin/dashboard");

  return { success: true, slug: normalizedSlug };
}

// A dynamic page lives under a parent path whose route is a dynamic segment
// (app/<parent>/[param]/page.tsx), so its slug must have at least two segments.
function isNestedSlug(slug: string): boolean {
  return slug.split("/").filter(Boolean).length >= 2;
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === "23505";
}
