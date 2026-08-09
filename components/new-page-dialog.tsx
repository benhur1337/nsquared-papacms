"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { FormEvent, KeyboardEvent, MouseEvent } from "react";
import { Plus, X } from "lucide-react";
import { createPage } from "@/lib/actions";
import { normalizeSlug } from "@/lib/slug";
import type { AppLocale } from "@/i18n/routing";

export function NewPageDialog({
  dynamic = false,
  locale,
}: {
  dynamic?: boolean;
  locale: AppLocale;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function close() {
    setOpen(false);
    setTitle("");
    setSlug("");
    setSlugTouched(false);
    setError(null);
  }

  function handleTitleChange(value: string) {
    setTitle(value);

    if (!slugTouched) {
      setSlug(normalizeSlug(value));
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await createPage(title, slug || title, { dynamic, locale });

      if (!result.success) {
        setError(result.error);
        return;
      }

      const createdSlug = result.slug;
      close();
      router.push(`/admin/editor?slug=${encodeURIComponent(createdSlug)}&locale=${locale}`);
    });
  }

  function handleBackdropKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      close();
    }
  }

  function stopPropagation(event: MouseEvent) {
    event.stopPropagation();
  }

  return (
    <>
      <button
        className="flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-800"
        onClick={() => setOpen(true)}
        type="button"
      >
        <Plus className="h-4 w-4" />
        {dynamic ? "New Dynamic Page" : "New Page"}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4"
          onClick={close}
          onKeyDown={handleBackdropKeyDown}
        >
          <div
            aria-labelledby="new-page-dialog-title"
            aria-modal="true"
            className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-5 shadow-xl"
            onClick={stopPropagation}
            role="dialog"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-tight" id="new-page-dialog-title">
                {dynamic ? "New dynamic page" : "New page"}
              </h2>
              <button
                aria-label="Close"
                className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
                onClick={close}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-zinc-600">Title</span>
                <input
                  autoFocus
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
                  onChange={(event) => handleTitleChange(event.target.value)}
                  required
                  value={title}
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-zinc-600">Slug</span>
                <input
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(event.target.value);
                  }}
                  placeholder={dynamic ? "/portfolio/my-project" : "/about"}
                  value={slug}
                />
              </label>

              {error ? <p className="text-sm text-red-600">{error}</p> : null}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
                  onClick={close}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="rounded-lg bg-zinc-950 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
                  disabled={isPending || !title.trim()}
                  type="submit"
                >
                  {isPending ? "Creating…" : "Create page"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
