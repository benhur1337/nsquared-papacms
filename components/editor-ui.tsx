"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  Check,
  CircleDot,
  LoaderCircle,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

export type SaveStatus = "saved" | "saving" | "unsaved" | "error";

export function SectionHeading({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <h2 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
      <Icon className="h-3.5 w-3.5" />
      {title}
    </h2>
  );
}

export function InspectorSection({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <div className="space-y-3 py-5 first:pt-0 last:pb-0">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
        {title}
      </p>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

const saveStatusMeta = {
  saved: {
    icon: Check,
    label: "Saved",
    className: "bg-emerald-50 text-emerald-600",
  },
  saving: {
    icon: LoaderCircle,
    label: "Saving",
    className: "bg-zinc-100 text-zinc-500",
  },
  unsaved: {
    icon: CircleDot,
    label: "Unsaved",
    className: "bg-amber-50 text-amber-600",
  },
  error: {
    icon: TriangleAlert,
    label: "Save failed",
    className: "bg-red-50 text-red-600",
  },
} as const;

export function SaveStatusBadge({
  isPending,
  saveStatus,
}: {
  isPending: boolean;
  saveStatus: SaveStatus;
}) {
  const status = saveStatus === "saved" && isPending ? "saving" : saveStatus;
  const meta = saveStatusMeta[status];
  const Icon = meta.icon;
  const isSpinning = status === "saving";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${meta.className}`}
    >
      <Icon className={`h-3 w-3 ${isSpinning ? "animate-spin" : ""}`} />
      {meta.label}
    </span>
  );
}

export function TextInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-zinc-600">{label}</span>
      <input
        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      />
    </label>
  );
}

export function NumberInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: number) => void;
  value: number;
}) {
  // Local draft text so the field can be freely cleared/edited — pushing
  // `Number(draft) || fallback` on every keystroke fights backspace, since
  // an empty string always re-commits a non-empty fallback digit.
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-zinc-600">{label}</span>
      <input
        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
        inputMode="numeric"
        onBlur={() => setDraft(String(value))}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          const parsed = Number(next);
          if (next.trim() !== "" && Number.isFinite(parsed) && parsed > 0) {
            onChange(parsed);
          }
        }}
        value={draft}
      />
    </label>
  );
}

const percentPattern = /^\d+(\.\d+)?%$/;

export function SizeInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: number | `${number}%`) => void;
  value: number | string;
}) {
  // Same local-draft pattern as NumberInput (see above) — plus this field
  // accepts a trailing "%" for a container-relative size instead of pixels.
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-zinc-600">{label}</span>
      <input
        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
        onBlur={() => setDraft(String(value))}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);

          const trimmed = next.trim();

          if (percentPattern.test(trimmed)) {
            onChange(trimmed as `${number}%`);
            return;
          }

          const parsed = Number(trimmed);
          if (trimmed !== "" && Number.isFinite(parsed) && parsed > 0) {
            onChange(parsed);
          }
        }}
        placeholder="px or %"
        value={draft}
      />
    </label>
  );
}

export function RemInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  const numericValue = value.endsWith("rem") ? value.slice(0, -3) : value;

  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-zinc-600">{label}</span>
      <div className="relative">
        <input
          className="w-full rounded-lg border border-zinc-300 py-2 pl-3 pr-10 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
          onChange={(event) => onChange(`${event.target.value}rem`)}
          type="number"
          value={numericValue}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-zinc-400">
          rem
        </span>
      </div>
    </label>
  );
}

export function ColorInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-zinc-600">{label}</span>
      <div className="flex gap-2">
        <input
          className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-zinc-300 bg-white p-1"
          onChange={(event) => onChange(event.target.value)}
          type="color"
          value={value}
        />
        <input
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
          onChange={(event) => onChange(event.target.value)}
          value={value}
        />
      </div>
    </label>
  );
}

export function SelectInput<T extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: T) => void;
  options: { label: string; value: T }[];
  value: T;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-zinc-600">{label}</span>
      <select
        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
        onChange={(event) => onChange(event.target.value as T)}
        value={value}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CheckboxInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: boolean) => void;
  value: boolean;
}) {
  return (
    <label className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-700 transition-colors has-[:checked]:border-zinc-950/20 has-[:checked]:bg-zinc-50">
      <input
        checked={value}
        className="h-3.5 w-3.5 accent-zinc-950"
        onChange={(event) => onChange(event.target.checked)}
        type="checkbox"
      />
      {label}
    </label>
  );
}
