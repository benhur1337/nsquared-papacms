import { getPageContent } from "@/lib/actions";
import { getSiteSettings } from "@/lib/settings-actions";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { extractNavLinks, FOOTER_SLUG, NAVBAR_SLUG } from "@/src/site-chrome";

// Public site chrome. The CMS content canvas stays paper-toned in both themes
// because block colors are fixed hex values authored against a light background;
// the header and footer respond to the dark/light switch around it.
//
// The header's nav links, the footer's content, and the brand logo are all
// CMS-driven: /__navbar and /__footer documents (dashboard → Layout) and the
// settings table (dashboard → Branding).
export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [navbar, footer, settings] = await Promise.all([
    getPageContent(NAVBAR_SLUG),
    getPageContent(FOOTER_SLUG),
    getSiteSettings(),
  ]);

  return (
    <div className="flex min-h-dvh flex-col bg-[#faf9f7] dark:bg-[#141210]">
      <SiteHeader
        links={navbar ? extractNavLinks(navbar.content) : undefined}
        logoUrl={settings?.brandLogoUrl ?? null}
      />
      <main className="cms-canvas flex-1 bg-[#faf9f7]">{children}</main>
      <SiteFooter document={footer?.content ?? null} />
    </div>
  );
}
