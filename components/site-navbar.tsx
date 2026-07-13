import { getPageContent } from "@/lib/actions";
import { PageRenderer } from "@/components/page-renderer";
import { NAVBAR_SLUG } from "@/src/site-chrome";

export async function SiteNavbar() {
  const navbar = await getPageContent(NAVBAR_SLUG);

  if (!navbar) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white">
      <PageRenderer document={navbar.content} />
    </header>
  );
}
