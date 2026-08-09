import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getPageContent } from "@/lib/actions";
import { isAppLocale, type AppLocale } from "@/i18n/routing";

export type LocaleRouteParams = Promise<{ locale: string }>;

export async function getPageForRoute(
  params: LocaleRouteParams,
  slug: string,
) {
  const locale = await getRouteLocale(params);
  setRequestLocale(locale);
  return getPageContent(slug, locale);
}

export async function getPageMetadataForRoute(
  params: LocaleRouteParams,
  slug: string,
  fallbackTitle?: string,
): Promise<Metadata> {
  const locale = await getRouteLocale(params);
  const page = await getPageContent(slug, locale);

  return page ? { title: page.title } : fallbackTitle ? { title: fallbackTitle } : {};
}

export async function getRouteLocale(
  params: LocaleRouteParams,
): Promise<AppLocale> {
  const { locale } = await params;

  if (!isAppLocale(locale)) {
    notFound();
  }

  return locale;
}
