import { PageRenderer } from "@/components/page-renderer";
import type { AppLocale } from "@/i18n/routing";
import type { PageDocument } from "@/src/page-document";

const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "PapaCMS";
const rightsReserved: Record<AppLocale, string> = {
  en: "All rights reserved.",
  es: "Todos los derechos reservados.",
  fr: "Tous droits réservés.",
  de: "Alle Rechte vorbehalten.",
  th: "สงวนลิขสิทธิ์",
  ar: "جميع الحقوق محفوظة.",
};

export function SiteFooter({
  document = null,
  locale,
}: {
  // The /__footer PageDocument, seeded by an agent (see SKILLS.md). The dark
  // shell (background, border, width) stays here; the document provides
  // everything inside it. Falls back to a plain copyright line until the
  // document is seeded.
  document?: PageDocument | null;
  locale: AppLocale;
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
          © {new Date().getFullYear()} {siteName}. {rightsReserved[locale]}
        </p>
      </div>
    </footer>
  );
}
