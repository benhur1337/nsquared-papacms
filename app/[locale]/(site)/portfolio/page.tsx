import {
  getPageForRoute,
  getPageMetadataForRoute,
  type LocaleRouteParams,
} from "@/lib/localized-page";
import { PageRenderer } from "@/components/page-renderer";
import { welcomePageDocument } from "@/src/page-document";

const slug = "/portfolio";

export function generateMetadata({ params }: { params: LocaleRouteParams }) {
  return getPageMetadataForRoute(params, slug);
}

export default async function Page({ params }: { params: LocaleRouteParams }) {
  const page = await getPageForRoute(params, slug);
  return <PageRenderer document={page?.content ?? welcomePageDocument} />;
}
