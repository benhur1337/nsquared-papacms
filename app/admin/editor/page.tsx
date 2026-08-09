import { redirect } from "next/navigation";
import { getPageContent } from "@/lib/actions";
import { getAllForms } from "@/lib/form-actions";
import { verifySession } from "@/lib/session";
import { welcomePageDocument, type PageDocument } from "@/src/page-document";
import {
  defaultFooterDocument,
  defaultNavbarDocument,
  FOOTER_SLUG,
  NAVBAR_SLUG,
} from "@/src/site-chrome";
import { AdminEditor } from "@/components/admin-editor";
import { getAppLocale } from "@/i18n/routing";

export default async function EditorPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string; locale?: string }>;
}) {
  const session = await verifySession();

  if (!session) {
    redirect("/admin/login");
  }

  const { slug: rawSlug, locale: requestedLocale } = await searchParams;
  const slug = rawSlug || "/";
  const locale = getAppLocale(requestedLocale);
  const [page, forms] = await Promise.all([
    getPageContent(slug, locale),
    getAllForms(),
  ]);

  return (
    <AdminEditor
      forms={forms.map((form) => ({ id: form.id, name: form.name }))}
      initialDocument={page?.content ?? fallbackDocument(slug)}
      locale={locale}
      slug={slug}
    />
  );
}

function fallbackDocument(slug: string): PageDocument {
  if (slug === NAVBAR_SLUG) {
    return defaultNavbarDocument;
  }

  if (slug === FOOTER_SLUG) {
    return defaultFooterDocument;
  }

  return welcomePageDocument;
}
