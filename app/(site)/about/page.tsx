import type { Metadata } from "next";
import { headers } from "next/headers";
import { getPageContent } from "@/lib/actions";
import { PageRenderer } from "@/components/page-renderer";
import { welcomePageDocument } from "@/src/page-document";

export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "/";
  const page = await getPageContent(pathname);

  return page ? { title: page.title } : {};
}

export default async function Page() {
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "/";
  const page = await getPageContent(pathname);

  return (
    <PageRenderer document={page?.content ?? welcomePageDocument} />
  );
}
