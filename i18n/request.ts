import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "@/i18n/routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  // Page copy is stored as localized PageDocuments in PapaCMS. next-intl is
  // responsible for locale negotiation and navigation, so no message catalog
  // is needed for the CMS content itself.
  return {
    locale,
    messages: {},
  };
});
