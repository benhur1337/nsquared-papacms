import { notFound } from "next/navigation";
import { getPageContent } from "@/lib/actions";
import { getSiteSettings } from "@/lib/settings-actions";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { isAppLocale } from "@/i18n/routing";
import { extractNavLinks, FOOTER_SLUG, NAVBAR_SLUG } from "@/src/site-chrome";

// Public site chrome is localized with the same (slug, locale) model as pages.
export default async function SiteLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!isAppLocale(locale)) {
    notFound();
  }

  const [navbar, footer, settings] = await Promise.all([
    getPageContent(NAVBAR_SLUG, locale),
    getPageContent(FOOTER_SLUG, locale),
    getSiteSettings(),
  ]);

  return (
    <div className="flex min-h-dvh flex-col bg-[#faf9f7] dark:bg-[#141210]">
      <SiteHeader
        links={navbar ? extractNavLinks(navbar.content) : undefined}
        locale={locale}
        logoUrl={settings?.brandLogoUrl ?? null}
      />
      <main className="cms-canvas flex-1 bg-[#faf9f7]">{children}</main>
      <SiteFooter document={footer?.content ?? null} locale={locale} />
    </div>
  );
}
