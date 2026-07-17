import { PageRenderer } from "@/components/page-renderer";
import type { PageDocument } from "@/src/page-document";

const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "PapaCMS";

export function SiteFooter({
  document = null,
}: {
  // The /__footer PageDocument, seeded by an agent (see SKILLS.md). The dark
  // shell (background, border, width) stays here; the document provides
  // everything inside it. Falls back to a plain copyright line until the
  // document is seeded.
  document?: PageDocument | null;
}) {
  if (document) {
    return (
      <footer className="border-t border-t-[#2a2622] bg-[#1a1815] text-[#ede9e2]">
        <div className="mx-auto w-full max-w-6xl">
          <PageRenderer document={document} />
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-t-[#2a2622] bg-[#1a1815] text-[#ede9e2]">
      <div className="mx-auto w-full max-w-6xl px-6 py-10">
        <p className="text-sm text-[#8a837a]">
          © {new Date().getFullYear()} {siteName}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
