"use server"

import { and, desc, eq, notInArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { normalizePageDocument, welcomePageDocument, type PageDocument } from "@/src/page-document";
import { FOOTER_SLUG, NAVBAR_SLUG } from "@/src/site-chrome";
import { normalizeSlug } from "@/lib/slug";
import { verifySession } from "@/lib/session";
import { defaultLocale, isAppLocale, type AppLocale } from "@/i18n/routing";
import { pagesTable } from "@/src/db/schema";
import { db } from "@/src/index";

export async function getPageContent(
  slug: string,
  locale: AppLocale = defaultLocale,
) {
  const [page] = await db
    .select()
    .from(pagesTable)
    .where(
      and(
        eq(pagesTable.slug, slug),
        eq(pagesTable.locale, locale),
      ),
    )
    .limit(1);

  if (!page) {
    return null;
  }

  return {
    ...page,
    content: normalizePageDocument(page.content),
  };
}

export async function savePageContent(
  slug: string,
  locale: AppLocale,
  content: PageDocument,
) {
  if (!(await verifySession())) {
    throw new Error("Unauthorized");
  }

  if (!isAppLocale(locale)) {
    throw new Error("Unsupported language");
  }

  const normalizedContent = normalizePageDocument(content);
  const [page] = await db
    .select({ id: pagesTable.id })
    .from(pagesTable)
    .where(
      and(
        eq(pagesTable.slug, slug),
        eq(pagesTable.locale, locale),
      ),
    )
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
      locale,
      content: normalizedContent,
    });
  }

  if (slug === NAVBAR_SLUG || slug === FOOTER_SLUG) {
    // Navbar/footer render in the root layout, so every public page changes
    revalidatePath(`/${locale}`, "layout");
  } else {
    revalidatePath(getLocalizedPath(slug, locale));
  }

  revalidatePath("/admin/dashboard");
}

export async function getAllPages(locale: AppLocale = defaultLocale) {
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
        eq(pagesTable.locale, locale),
      ),
    )
    .orderBy(desc(pagesTable.updatedAt));
}

export async function getDynamicPages(locale: AppLocale = defaultLocale) {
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
        eq(pagesTable.isDynamic, true),
        eq(pagesTable.locale, locale),
      ),
    )
    .orderBy(desc(pagesTable.updatedAt));
}

export async function createPage(
  title: string,
  slug: string,
  options?: { dynamic?: boolean; locale?: AppLocale },
): Promise<{ success: true; slug: string } | { success: false; error: string }> {
  if (!(await verifySession())) {
    return { success: false, error: "Unauthorized. Please log in again." };
  }

  const trimmedTitle = title.trim();
  const normalizedSlug = normalizeSlug(slug);
  const isDynamic = options?.dynamic === true;
  const locale = options?.locale ?? defaultLocale;

  if (!isAppLocale(locale)) {
    return { success: false, error: "Unsupported language." };
  }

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
      locale,
      content: welcomePageDocument,
      isDynamic,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        success: false,
        error: `A page with slug "${normalizedSlug}" already exists in this language.`,
      };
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
    .select({
      slug: pagesTable.slug,
      locale: pagesTable.locale,
      isDynamic: pagesTable.isDynamic,
    })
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
      return {
        success: false,
        error: `A page with slug "${normalizedSlug}" already exists in this language.`,
      };
    }

    throw error;
  }

  const locale = isAppLocale(page.locale) ? page.locale : defaultLocale;
  revalidatePath(getLocalizedPath(page.slug, locale));
  revalidatePath(getLocalizedPath(normalizedSlug, locale));
  revalidatePath("/admin/dashboard");

  return { success: true, slug: normalizedSlug };
}

// A dynamic page lives under a parent path whose route is a dynamic segment
// (app/[locale]/(site)/<parent>/[param]/page.tsx), so its locale-free slug
// must have at least two segments.
function isNestedSlug(slug: string): boolean {
  return slug.split("/").filter(Boolean).length >= 2;
}

function getLocalizedPath(slug: string, locale: AppLocale): string {
  return slug === "/" ? `/${locale}` : `/${locale}${slug}`;
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === "23505";
}
