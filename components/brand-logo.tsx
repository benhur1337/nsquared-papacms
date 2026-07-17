import { ImageIcon } from "lucide-react";

export function BrandLogo({
  className = "h-9 w-9",
  url,
}: {
  className?: string;
  url: string | null;
}) {
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote UploadThing URL
      <img
        alt="Brand logo"
        className={`${className} shrink-0 rounded-md object-contain`}
        src={url}
      />
    );
  }

  return (
    <span
      className={`${className} flex shrink-0 items-center justify-center rounded-md border border-dashed border-zinc-300 bg-zinc-50 text-zinc-300`}
    >
      <ImageIcon className="h-1/2 w-1/2" />
    </span>
  );
}
