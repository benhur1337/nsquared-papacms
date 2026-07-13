import { redirect } from "next/navigation";
import { getPageContent } from "@/lib/actions";
import { getAllForms } from "@/lib/form-actions";
import { verifySession } from "@/lib/session";
import { welcomePageDocument } from "@/src/page-document";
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
      initialDocument={page?.content ?? welcomePageDocument}
      slug={slug}
    />
  );
}
