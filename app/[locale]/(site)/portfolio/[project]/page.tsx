import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getPageContent } from "@/lib/actions";
import { getPageMetadataForRoute, getRouteLocale } from "@/lib/localized-page";
import { PageRenderer } from "@/components/page-renderer";

type Props = {
  params: Promise<{ locale: string; project: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { project } = await params;
  return getPageMetadataForRoute(params, `/portfolio/${project}`, "Portfolio");
}

export default async function Page({ params }: Props) {
  const { project } = await params;
  const locale = await getRouteLocale(params);
  setRequestLocale(locale);
  const page = await getPageContent(`/portfolio/${project}`, locale);

  if (!page) {
    notFound();
  }

  return <PageRenderer document={page.content} />;
}
