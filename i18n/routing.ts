import { defineRouting } from "next-intl/routing";

export const locales = ["en", "es", "fr", "de", "th", "ar"] as const;
export type AppLocale = (typeof locales)[number];

export const defaultLocale: AppLocale = "en";

export const localeLabels: Record<AppLocale, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  th: "ไทย",
  ar: "العربية",
};

// Locales written right-to-left; everything else renders ltr.
const rtlLocales: readonly AppLocale[] = ["ar"];

export function getLocaleDir(locale: AppLocale): "ltr" | "rtl" {
  return rtlLocales.includes(locale) ? "rtl" : "ltr";
}

export function isAppLocale(value: string | undefined): value is AppLocale {
  return locales.some((locale) => locale === value);
}

export function getAppLocale(value: string | undefined): AppLocale {
  return isAppLocale(value) ? value : defaultLocale;
}

export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "always",
});
