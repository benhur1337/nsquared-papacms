import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getPageContent } from "@/lib/actions";
import { PageRenderer } from "@/components/page-renderer";

export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "/portfolio";
  const page = await getPageContent(pathname);

  if (!page) {
    return { title: "Portfolio" };
  }

  return { title: page.title };
}

export default async function Page() {
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "/portfolio";
  const page = await getPageContent(pathname);

  if (!page) {
    notFound();
  }

  return <PageRenderer document={page.content} />;
}
