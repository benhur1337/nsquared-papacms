import { headers } from "next/headers";
import { getPageContent } from "@/lib/actions";
import { PageRenderer } from "@/components/page-renderer";
import { welcomePageDocument } from "@/src/page-document";

// Title/description inherit the site-wide defaults from app/layout.tsx.

export default async function Page() {
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "/";
  const page = await getPageContent(pathname);

  return (
    <PageRenderer document={page?.content ?? welcomePageDocument} />
  );
}
