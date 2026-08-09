import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { getAppLocale, getLocaleDir } from "@/i18n/routing";
import "./globals.css";

// Per-site branding comes from the environment so this file stays generic:
// set NEXT_PUBLIC_SITE_NAME / NEXT_PUBLIC_SITE_DESCRIPTION in .env.
const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "PapaCMS";
const siteDescription = process.env.NEXT_PUBLIC_SITE_DESCRIPTION;

export const metadata: Metadata = {
  title: {
    default: siteName,
    template: `%s | ${siteName}`,
  },
  ...(siteDescription ? { description: siteDescription } : {}),
};

// Applies the saved (or system) theme before first paint to avoid a flash.
const themeInitScript = `(function(){try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark")}}catch(e){}})();`;

// Localized site chrome lives in app/[locale]/(site)/layout.tsx, so admin
// routes stay locale- and chrome-free without any pathname check here.
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Admin routes sit outside /[locale], so getLocale() falls back to the
  // default locale there — which is what the English-only admin UI wants.
  const locale = getAppLocale(await getLocale());

  return (
    <html
      lang={locale}
      dir={getLocaleDir(locale)}
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {children}
      </body>
    </html>
  );
}
