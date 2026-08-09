"use client";

import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import {
  localeLabels,
  locales,
  type AppLocale,
} from "@/i18n/routing";
import type { NavLink } from "@/src/site-chrome";

// Wordmark text; set NEXT_PUBLIC_SITE_NAME in .env to brand it per site.
const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "PapaCMS";

// Fallback for a site whose /__navbar document hasn't been seeded yet.
const defaultNavLinks: Record<AppLocale, NavLink[]> = {
  en: [
    { href: "/about", label: "About" },
    { href: "/portfolio", label: "Portfolio" },
    { href: "/services", label: "Services" },
    { href: "/shop", label: "Shop" },
    { href: "/contact", label: "Contact" },
  ],
  es: [
    { href: "/about", label: "Nosotros" },
    { href: "/portfolio", label: "Portafolio" },
    { href: "/services", label: "Servicios" },
    { href: "/shop", label: "Tienda" },
    { href: "/contact", label: "Contacto" },
  ],
  fr: [
    { href: "/about", label: "À propos" },
    { href: "/portfolio", label: "Portfolio" },
    { href: "/services", label: "Services" },
    { href: "/shop", label: "Boutique" },
    { href: "/contact", label: "Contact" },
  ],
  de: [
    { href: "/about", label: "Über uns" },
    { href: "/portfolio", label: "Portfolio" },
    { href: "/services", label: "Leistungen" },
    { href: "/shop", label: "Shop" },
    { href: "/contact", label: "Kontakt" },
  ],
  th: [
    { href: "/about", label: "เกี่ยวกับเรา" },
    { href: "/portfolio", label: "ผลงาน" },
    { href: "/services", label: "บริการ" },
    { href: "/shop", label: "ร้านค้า" },
    { href: "/contact", label: "ติดต่อเรา" },
  ],
  ar: [
    { href: "/about", label: "من نحن" },
    { href: "/portfolio", label: "أعمالنا" },
    { href: "/services", label: "خدماتنا" },
    { href: "/shop", label: "المتجر" },
    { href: "/contact", label: "اتصل بنا" },
  ],
};

const languageMenuLabels: Record<AppLocale, string> = {
  en: "Language",
  es: "Idioma",
  fr: "Langue",
  de: "Sprache",
  th: "ภาษา",
  ar: "اللغة",
};

const idleLinkClass = "text-[#4a453e] hover:text-[#1a1815] dark:text-[#bdb6ab] dark:hover:text-[#ede9e2]";
const activeLinkClass = "text-[#1a1815] underline underline-offset-8 dark:text-[#ede9e2]";

function toggleTheme() {
  const isDark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem("theme", isDark ? "dark" : "light");
  } catch {
    // Private browsing — theme still toggles for this page view.
  }
}

export function SiteHeader({
  links,
  locale,
  logoUrl = null,
}: {
  // undefined = no navbar document seeded yet (use defaults); [] = document
  // exists but has no button blocks (render no links, as authored).
  links?: NavLink[];
  locale: AppLocale;
  logoUrl?: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLocalePending, startLocaleTransition] = useTransition();
  const navLinks = links ?? defaultNavLinks[locale];

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  function switchLocale(nextLocale: AppLocale) {
    const query = searchParams.toString();
    const href = query ? `${pathname}?${query}` : pathname;

    startLocaleTransition(() => {
      router.replace(href, { locale: nextLocale });
      setMenuOpen(false);
    });
  }

  return (
    <header className="sticky top-0 z-50 border-b border-b-[#e4dfd6] bg-[#faf9f7]/90 backdrop-blur-md dark:border-b-[#2a2622] dark:bg-[#141210]/90">
      <div className="relative mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
        <Link
          className="flex items-center gap-2.5 text-[#1a1815] dark:text-[#ede9e2]"
          href="/"
          onClick={() => setMenuOpen(false)}
        >
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- remote UploadThing URL
            <img
              alt="Brand logo"
              className="h-8 w-8 shrink-0 rounded-md object-contain"
              src={logoUrl}
            />
          ) : null}
          <span className="flex items-baseline gap-2">
            <span className="text-xl font-extrabold tracking-tight">
              {siteName}
              <span aria-hidden className="ml-1 inline-block h-1.5 w-1.5 bg-current" />
            </span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
          {navLinks.map((link) => (
            <Link
              className={`text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current ${
                isActive(link.href) ? activeLinkClass : idleLinkClass
              }`}
              href={link.href}
              key={link.href}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <label className="relative hidden md:block">
            <span className="sr-only">Site language</span>
            <select
              aria-label="Site language"
              className={`cursor-pointer appearance-none rounded border border-[#d7d1c7] bg-transparent py-1.5 pl-2.5 pr-7 text-xs font-semibold uppercase transition-colors focus-visible:outline-2 focus-visible:outline-current disabled:cursor-wait dark:border-[#3a3530] ${idleLinkClass}`}
              disabled={isLocalePending}
              onChange={(event) => switchLocale(event.target.value as AppLocale)}
              value={locale}
            >
              {locales.map((candidate) => (
                <option key={candidate} value={candidate}>
                  {localeLabels[candidate]}
                </option>
              ))}
            </select>
            <span
              aria-hidden
              className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-[#4a453e] dark:text-[#bdb6ab]"
            >
              ▼
            </span>
          </label>

          <button
            aria-label="Switch between dark and light theme"
            className={`rounded p-2 transition-colors focus-visible:outline-2 focus-visible:outline-current ${idleLinkClass}`}
            onClick={toggleTheme}
            type="button"
          >
            <Sun aria-hidden className="hidden h-5 w-5 dark:block" />
            <Moon aria-hidden className="h-5 w-5 dark:hidden" />
          </button>

          <button
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className={`rounded p-2 transition-colors focus-visible:outline-2 focus-visible:outline-current md:hidden ${idleLinkClass}`}
            onClick={() => setMenuOpen((open) => !open)}
            type="button"
          >
            {menuOpen ? (
              <X aria-hidden className="h-5 w-5" />
            ) : (
              <Menu aria-hidden className="h-5 w-5" />
            )}
          </button>
        </div>

        {menuOpen ? (
          <nav
            aria-label="Main menu"
            className="absolute inset-x-0 top-full flex flex-col border-b border-b-[#e4dfd6] bg-[#faf9f7] px-6 py-3 md:hidden dark:border-b-[#2a2622] dark:bg-[#141210]"
          >
            {navLinks.map((link) => (
              <Link
                className={`border-b border-b-[#efece5] py-3 text-sm font-medium last:border-b-0 dark:border-b-[#2a2622] ${
                  isActive(link.href)
                    ? "text-[#1a1815] dark:text-[#ede9e2]"
                    : idleLinkClass
                }`}
                href={link.href}
                key={link.href}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-1 flex items-center justify-between gap-4 border-t border-t-[#e4dfd6] py-3 dark:border-t-[#2a2622]">
              <span className="text-sm font-medium text-[#4a453e] dark:text-[#bdb6ab]">
                {languageMenuLabels[locale]}
              </span>
              <label className="relative min-w-36">
                <span className="sr-only">Site language</span>
                <select
                  aria-label="Site language"
                  className={`w-full cursor-pointer appearance-none rounded border border-[#d7d1c7] bg-transparent py-2 pl-3 pr-8 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-current disabled:cursor-wait dark:border-[#3a3530] ${idleLinkClass}`}
                  disabled={isLocalePending}
                  onChange={(event) =>
                    switchLocale(event.target.value as AppLocale)
                  }
                  value={locale}
                >
                  {locales.map((candidate) => (
                    <option key={candidate} value={candidate}>
                      {localeLabels[candidate]}
                    </option>
                  ))}
                </select>
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[9px] text-[#4a453e] dark:text-[#bdb6ab]"
                >
                  ▼
                </span>
              </label>
            </div>
          </nav>
        ) : null}
      </div>
    </header>
  );
}
