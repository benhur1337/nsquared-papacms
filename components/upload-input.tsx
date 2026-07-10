"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent } from "react";
import {
  FileText,
  FolderOpen,
  LoaderCircle,
  Upload,
  Video as VideoIcon,
  X,
} from "lucide-react";
import { useUploadThing } from "@/lib/uploadthing";
import { listMediaFiles, type MediaFile, type MediaKind } from "@/lib/media";

const endpointKinds = {
  imageUploader: "image",
  videoUploader: "video",
  documentUploader: "document",
} as const satisfies Record<string, MediaKind>;

type Endpoint = keyof typeof endpointKinds;

export function UploadInput({
  accept,
  endpoint,
  label,
  onChange,
  value,
}: {
  accept: string;
  endpoint: Endpoint;
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const { startUpload, isUploading } = useUploadThing(endpoint, {
    onUploadProgress: setProgress,
    onClientUploadComplete: (files) => {
      const url = files[0]?.serverData?.url;

      if (url) {
        onChange(url);
      }

      setError(null);
    },
    onUploadError: (uploadError) => {
      setError(uploadError.message);
    },
  });

  return (
    <div className="text-sm">
      <span className="mb-1.5 block font-medium text-zinc-600">{label}</span>
      <div className="flex gap-2">
        <input
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
          onChange={(event) => onChange(event.target.value)}
          value={value}
        />
        <button
          aria-label="Choose from uploaded files"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-300 text-zinc-500 transition-colors hover:border-zinc-950/20 hover:bg-zinc-50 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isUploading}
          onClick={() => setPickerOpen(true)}
          title="Choose from uploaded files"
          type="button"
        >
          <FolderOpen className="h-4 w-4" />
        </button>
        <button
          aria-label="Upload file"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-300 text-zinc-500 transition-colors hover:border-zinc-950/20 hover:bg-zinc-50 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          title="Upload file"
          type="button"
        >
          {isUploading ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
        </button>
        <input
          accept={accept}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";

            if (file) {
              setError(null);
              setProgress(0);
              void startUpload([file]);
            }
          }}
          ref={fileInputRef}
          type="file"
        />
      </div>
      {isUploading ? (
        <div className="mt-2 flex items-center gap-2">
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
      {error ? <p className="mt-1.5 text-xs text-red-600">{error}</p> : null}
      {pickerOpen ? (
        <MediaPickerDialog
          kind={endpointKinds[endpoint]}
          onClose={() => setPickerOpen(false)}
          onSelect={(url) => {
            onChange(url);
            setPickerOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}

const kindLabels: Record<MediaKind, string> = {
  image: "image",
  video: "video",
  document: "document",
};

function MediaPickerDialog({
  kind,
  onClose,
  onSelect,
}: {
  kind: MediaKind;
  onClose: () => void;
  onSelect: (url: string) => void;
}) {
  const [files, setFiles] = useState<MediaFile[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    listMediaFiles(kind)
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
  }, [kind]);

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
        aria-labelledby="media-picker-title"
        aria-modal="true"
        className="flex max-h-[70vh] w-full max-w-lg flex-col rounded-xl border border-zinc-200 bg-white shadow-xl"
        onClick={stopPropagation}
        role="dialog"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <h2 className="text-sm font-semibold capitalize tracking-tight" id="media-picker-title">
            Uploaded {kindLabels[kind]}s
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
            <p className="py-8 text-center text-sm text-zinc-500">
              No uploaded {kindLabels[kind]}s yet.
            </p>
          ) : kind === "image" ? (
            <div className="grid grid-cols-3 gap-3">
              {files.map((file) => (
                <button
                  className="group overflow-hidden rounded-lg border border-zinc-200 text-left transition-shadow hover:ring-2 hover:ring-zinc-950"
                  key={file.key}
                  onClick={() => onSelect(file.url)}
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
                  <span className="block truncate px-2 py-1.5 text-xs text-zinc-600">
                    {file.name}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {files.map((file) => (
                <li key={file.key}>
                  <button
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-zinc-50"
                    onClick={() => onSelect(file.url)}
                    type="button"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-zinc-100 text-zinc-500">
                      {kind === "video" ? (
                        <VideoIcon className="h-4 w-4" />
                      ) : (
                        <FileText className="h-4 w-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-zinc-900">
                        {file.name}
                      </span>
                      <span className="block text-xs text-zinc-500">
                        {formatBytes(file.size)} · {formatUploadedAt(file.uploadedAt)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  if (bytes >= 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }

  return `${bytes} B`;
}

function formatUploadedAt(timestamp: number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(timestamp));
}
