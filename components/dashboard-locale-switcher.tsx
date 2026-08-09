"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Languages } from "lucide-react";
import {
  localeLabels,
  locales,
  type AppLocale,
} from "@/i18n/routing";

export function DashboardLocaleSwitcher({ locale }: { locale: AppLocale }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <label className="flex items-center gap-2 text-sm font-medium text-zinc-600">
      <Languages aria-hidden className="h-4 w-4 text-zinc-400" />
      <span>Language</span>
      <select
        aria-label="Filter pages by language"
        className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10 disabled:cursor-wait disabled:text-zinc-400"
        disabled={isPending}
        onChange={(event) => {
          const nextLocale = event.target.value as AppLocale;
          startTransition(() => {
            router.replace(`/admin/dashboard?locale=${nextLocale}`);
          });
        }}
        value={locale}
      >
        {locales.map((candidate) => (
          <option key={candidate} value={candidate}>
            {localeLabels[candidate]}
          </option>
        ))}
      </select>
    </label>
  );
}
