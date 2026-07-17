"use client";

import { useState, useTransition } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { UploadInput } from "@/components/upload-input";
import { updateBrandLogo } from "@/lib/settings-actions";

export function BrandLogoForm({ initialLogoUrl }: { initialLogoUrl: string | null }) {
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleChange(url: string) {
    setLogoUrl(url);
    startTransition(async () => {
      const result = await updateBrandLogo(url);
      setError(result.success ? null : result.error);
    });
  }

  return (
    <div className="flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-5">
      <BrandLogo className="h-14 w-14" url={logoUrl || null} />
      <div className="min-w-0 flex-1">
        <UploadInput
          accept="image/*"
          endpoint="imageUploader"
          label="Brand logo"
          onChange={handleChange}
          value={logoUrl}
        />
        <p className="mt-1.5 text-xs text-zinc-400">
          {isPending
            ? "Saving…"
            : "Shown on the navigation bar of every public page. Leave empty to show a placeholder."}
        </p>
        {error ? <p className="mt-1.5 text-xs text-red-600">{error}</p> : null}
      </div>
    </div>
  );
}
