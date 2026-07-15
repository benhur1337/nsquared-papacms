import { getPageContent } from "@/lib/actions";
import { PageRenderer } from "@/components/page-renderer";
import { FOOTER_SLUG } from "@/src/site-chrome";

export async function SiteFooter() {
  const footer = await getPageContent(FOOTER_SLUG);

  if (!footer) {
    return null;
  }

  return (
    <footer className="mt-auto border-t border-zinc-200 bg-white">
      <PageRenderer document={footer.content} />
    </footer>
  );
}
