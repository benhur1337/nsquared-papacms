"use client";

import { useEffect, useState } from "react";
import type { MouseEvent } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getGalleryContainerStyle } from "@/components/page-renderer-shared";
import type { GalleryNode } from "@/src/page-document";

export function GalleryCarousel({
  className,
  node,
  onClick,
}: {
  className?: string;
  node: GalleryNode;
  onClick?: (event: MouseEvent) => void;
}) {
  const { autoplay, images, interval, objectFit, showArrows, showDots } = node.props;
  const count = images.length;
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex((current) => (count === 0 ? 0 : current % count));
  }, [count]);

  useEffect(() => {
    if (!autoplay || count <= 1) {
      return;
    }

    const id = setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, Math.max(interval, 1) * 1000);

    return () => clearInterval(id);
  }, [autoplay, count, interval]);

  const containerStyle = getGalleryContainerStyle(node);

  if (count === 0) {
    return (
      <div
        className={`flex items-center justify-center border border-dashed border-zinc-300 bg-zinc-50 text-sm text-zinc-400 ${className ?? ""}`}
        onClick={onClick}
        style={containerStyle}
      >
        No images yet
      </div>
    );
  }

  return (
    <div className={className} onClick={onClick} style={containerStyle}>
      {images.map((image, position) => (
        <Image
          alt={image.alt}
          className="absolute inset-0"
          fill
          key={image.id}
          priority={position === 0}
          sizes="100vw"
          src={image.src}
          style={{
            objectFit,
            opacity: position === index ? 1 : 0,
            transition: "opacity 500ms ease",
          }}
          unoptimized
        />
      ))}
      {showArrows && count > 1 ? (
        <>
          <button
            aria-label="Previous image"
            className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-zinc-700 shadow-sm transition-colors hover:bg-white"
            onClick={(event) => {
              event.stopPropagation();
              setIndex((current) => (current - 1 + count) % count);
            }}
            type="button"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            aria-label="Next image"
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-zinc-700 shadow-sm transition-colors hover:bg-white"
            onClick={(event) => {
              event.stopPropagation();
              setIndex((current) => (current + 1) % count);
            }}
            type="button"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      ) : null}
      {showDots && count > 1 ? (
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
          {images.map((image, position) => (
            <button
              aria-label={`Go to image ${position + 1}`}
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                position === index ? "bg-white" : "bg-white/50"
              }`}
              key={image.id}
              onClick={(event) => {
                event.stopPropagation();
                setIndex(position);
              }}
              type="button"
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
