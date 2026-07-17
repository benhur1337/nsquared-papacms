"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  LoaderCircle,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useUploadThing } from "@/lib/uploadthing";
import { listMediaFiles, type MediaFile } from "@/lib/media";
import type { GalleryImage } from "@/src/page-document";

export function GalleryImagesInput({
  images,
  onChange,
}: {
  images: GalleryImage[];
  onChange: (images: GalleryImage[]) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const { startUpload, isUploading } = useUploadThing("galleryImageUploader", {
    onUploadProgress: setProgress,
    onClientUploadComplete: (files) => {
      const urls = files
        .map((file) => file.serverData?.url)
        .filter((url): url is string => Boolean(url));

      if (urls.length > 0) {
        addImages(urls);
      }

      setError(null);
    },
    onUploadError: (uploadError) => {
      setError(uploadError.message);
    },
  });

  function addImages(urls: string[]) {
    const newImages = urls.map((url) => ({
      id: `gallery-image-${crypto.randomUUID()}`,
      src: url,
      alt: "",
    }));

    onChange([...images, ...newImages]);
  }

  function removeImage(id: string) {
    onChange(images.filter((image) => image.id !== id));
  }

  function updateAlt(id: string, alt: string) {
    onChange(images.map((image) => (image.id === id ? { ...image, alt } : image)));
  }

  function moveImage(index: number, direction: -1 | 1) {
    const target = index + direction;

    if (target < 0 || target >= images.length) {
      return;
    }

    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="text-sm">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-medium text-zinc-600">Images</span>
        <div className="flex gap-1.5">
          <button
            aria-label="Choose from uploaded files"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 text-zinc-500 transition-colors hover:border-zinc-950/20 hover:bg-zinc-50 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isUploading}
            onClick={() => setPickerOpen(true)}
            title="Choose from uploaded files"
            type="button"
          >
            <FolderOpen className="h-4 w-4" />
          </button>
          <button
            aria-label="Upload images"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 text-zinc-500 transition-colors hover:border-zinc-950/20 hover:bg-zinc-50 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            title="Upload images"
            type="button"
          >
            {isUploading ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
          </button>
          <input
            accept="image/*"
            className="hidden"
            multiple
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";

              if (files.length > 0) {
                setError(null);
                setProgress(0);
                void startUpload(files);
              }
            }}
            ref={fileInputRef}
            type="file"
          />
        </div>
      </div>

      {isUploading ? (
        <div className="mb-2 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-zinc-950 transition-[width] duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="w-9 shrink-0 text-right text-xs tabular-nums text-zinc-500">
            {progress}%
          </span>
        </div>
      ) : null}
      {error ? <p className="mb-2 text-xs text-red-600">{error}</p> : null}

      {images.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-300 px-3 py-4 text-center text-xs text-zinc-500">
          No images yet. Upload or choose from the library.
        </p>
      ) : (
        <ul className="space-y-2">
          {images.map((image, index) => (
            <li className="flex items-center gap-2 rounded-lg border border-zinc-200 p-2" key={image.id}>
              {/* eslint-disable-next-line @next/next/no-img-element -- remote UploadThing thumbnails */}
              <img
                alt={image.alt}
                className="h-10 w-10 shrink-0 rounded-md border border-zinc-200 object-cover"
                src={image.src}
              />
              <input
                className="min-w-0 flex-1 rounded-md border border-zinc-300 px-2 py-1.5 text-xs outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
                onChange={(event) => updateAlt(image.id, event.target.value)}
                placeholder="Alt text"
                value={image.alt}
              />
              <div className="flex shrink-0 flex-col">
                <button
                  aria-label="Move up"
                  className="flex h-4 w-5 items-center justify-center text-zinc-400 hover:text-zinc-950 disabled:pointer-events-none disabled:opacity-30"
                  disabled={index === 0}
                  onClick={() => moveImage(index, -1)}
                  type="button"
                >
                  <ChevronUp className="h-3 w-3" />
                </button>
                <button
                  aria-label="Move down"
                  className="flex h-4 w-5 items-center justify-center text-zinc-400 hover:text-zinc-950 disabled:pointer-events-none disabled:opacity-30"
                  disabled={index === images.length - 1}
                  onClick={() => moveImage(index, 1)}
                  type="button"
                >
                  <ChevronDown className="h-3 w-3" />
                </button>
              </div>
              <button
                aria-label="Remove image"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-zinc-400 hover:bg-red-50 hover:text-red-600"
                onClick={() => removeImage(image.id)}
                type="button"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {pickerOpen ? (
        <GalleryMediaPickerDialog
          onAdd={addImages}
          onClose={() => setPickerOpen(false)}
        />
      ) : null}
    </div>
  );
}

function GalleryMediaPickerDialog({
  onAdd,
  onClose,
}: {
  onAdd: (urls: string[]) => void;
  onClose: () => void;
}) {
  const [files, setFiles] = useState<MediaFile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    listMediaFiles("image")
      .then((result) => {
        if (!cancelled) {
          setFiles(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Failed to load uploaded files.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function toggle(url: string) {
    setSelected((current) =>
      current.includes(url) ? current.filter((item) => item !== url) : [...current, url],
    );
  }

  function handleBackdropKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      onClose();
    }
  }

  function stopPropagation(event: MouseEvent) {
    event.stopPropagation();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4"
      onClick={onClose}
      onKeyDown={handleBackdropKeyDown}
    >
      <div
        aria-labelledby="gallery-media-picker-title"
        aria-modal="true"
        className="flex max-h-[70vh] w-full max-w-lg flex-col rounded-xl border border-zinc-200 bg-white shadow-xl"
        onClick={stopPropagation}
        role="dialog"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <h2 className="text-sm font-semibold tracking-tight" id="gallery-media-picker-title">
            Uploaded images
          </h2>
          <button
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
            onClick={onClose}
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {error ? (
            <p className="py-8 text-center text-sm text-red-600">{error}</p>
          ) : files === null ? (
            <div className="flex items-center justify-center py-10">
              <LoaderCircle className="h-5 w-5 animate-spin text-zinc-400" />
            </div>
          ) : files.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">No uploaded images yet.</p>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {files.map((file) => {
                const isSelected = selected.includes(file.url);

                return (
                  <button
                    className={`group relative overflow-hidden rounded-lg border text-left transition-shadow ${
                      isSelected
                        ? "border-zinc-950 ring-2 ring-zinc-950"
                        : "border-zinc-200 hover:ring-2 hover:ring-zinc-300"
                    }`}
                    key={file.key}
                    onClick={() => toggle(file.url)}
                    title={file.name}
                    type="button"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- remote UploadThing thumbnails */}
                    <img
                      alt={file.name}
                      className="aspect-square w-full bg-zinc-50 object-cover"
                      loading="lazy"
                      src={file.url}
                    />
                    {isSelected ? (
                      <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-zinc-950 text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    ) : null}
                    <span className="block truncate px-2 py-1.5 text-xs text-zinc-600">
                      {file.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-200 px-5 py-3.5">
          <button
            className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
          <button
            className="rounded-lg bg-zinc-950 px-3 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-zinc-300"
            disabled={selected.length === 0}
            onClick={() => {
              onAdd(selected);
              onClose();
            }}
            type="button"
          >
            Add {selected.length > 0 ? `${selected.length} ` : ""}
            image{selected.length === 1 ? "" : "s"}
          </button>
        </div>
      </div>
    </div>
  );
}
