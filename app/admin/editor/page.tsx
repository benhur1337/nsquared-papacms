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

export default async function EditorPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  const session = await verifySession();

  if (!session) {
    redirect("/admin/login");
  }

  const { slug: rawSlug } = await searchParams;
  const slug = rawSlug || "/";
  const [page, forms] = await Promise.all([getPageContent(slug), getAllForms()]);

  return (
    <AdminEditor
      forms={forms.map((form) => ({ id: form.id, name: form.name }))}
      initialDocument={page?.content ?? fallbackDocument(slug)}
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
