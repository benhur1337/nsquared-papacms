"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { Check, Route, X } from "lucide-react";
import { updatePageSlug } from "@/lib/actions";
import type { AppLocale } from "@/i18n/routing";

export function DynamicPageRow({
  id,
  locale,
  title,
  slug,
  updatedAtLabel,
}: {
  id: number;
  locale: AppLocale;
  title: string;
  slug: string;
  updatedAtLabel: string;
}) {
  const [value, setValue] = useState(slug);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const isEdited = value !== slug;

  function reset() {
    setValue(slug);
    setError(null);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!isEdited || isPending) {
      return;
    }

    setError(null);

    startTransition(async () => {
      const result = await updatePageSlug(id, value);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setValue(result.slug);
      router.refresh();
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      reset();
      event.currentTarget.blur();
    }
  }

  return (
    <li className="flex items-center gap-3 px-5 py-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
        <Route className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <Link
          className="block truncate text-sm font-medium text-zinc-900 hover:underline"
          href={`/admin/editor?slug=${encodeURIComponent(slug)}&locale=${locale}`}
        >
          {title}
        </Link>
        <form className="mt-0.5 flex items-center gap-1.5" onSubmit={handleSubmit}>
          <input
            aria-label={`Slug for ${title}`}
            className="w-full max-w-xs rounded-md border border-transparent bg-transparent px-1 py-0.5 font-mono text-xs text-zinc-500 outline-none transition-colors hover:border-zinc-200 focus:border-zinc-950 focus:bg-white focus:text-zinc-900 focus:ring-2 focus:ring-zinc-950/10"
            disabled={isPending}
            onChange={(event) => {
              setValue(event.target.value);
              setError(null);
            }}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            value={value}
          />
          {isEdited ? (
            <>
              <button
                aria-label="Save slug"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-zinc-950 text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
                disabled={isPending}
                type="submit"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                aria-label="Cancel slug edit"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600"
                disabled={isPending}
                onClick={reset}
                type="button"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          ) : null}
        </form>
        {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
      </div>
      <p className="shrink-0 text-xs text-zinc-400">{updatedAtLabel}</p>
    </li>
  );
}
