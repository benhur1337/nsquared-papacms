import { getPageForRoute, type LocaleRouteParams } from "@/lib/localized-page";
import { PageRenderer } from "@/components/page-renderer";
import { welcomePageDocument } from "@/src/page-document";

export default async function Page({ params }: { params: LocaleRouteParams }) {
  const page = await getPageForRoute(params, "/");

  return <PageRenderer document={page?.content ?? welcomePageDocument} />;
}
