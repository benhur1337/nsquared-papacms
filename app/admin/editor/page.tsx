import { redirect } from "next/navigation";
import { getPageContent } from "@/lib/actions";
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
  const page = await getPageContent(slug);

  return (
    <AdminEditor
      initialDocument={page?.content ?? welcomePageDocument}
      slug={slug}
    />
  );
}
