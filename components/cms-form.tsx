"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { submitForm } from "@/lib/form-actions";
import type { FormDocument, FormField, FormSubmissionData } from "@/src/form-document";

const inputClassName =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10";

export function CmsForm({
  formId,
  document,
}: {
  formId: number;
  document: FormDocument;
}) {
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const values: FormSubmissionData = {};

    for (const field of document.fields) {
      if (field.type === "checkbox") {
        values[field.id] = formData.get(field.id) === "on";
      } else {
        const value = formData.get(field.id);
        values[field.id] = typeof value === "string" ? value : "";
      }
    }

    startTransition(async () => {
      const result = await submitForm(formId, values);

      if (result.success) {
        setSubmitted(true);
      } else {
        setError(result.error);
      }
    });
  }

  if (submitted) {
    return (
      <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
        {document.settings.successMessage}
      </p>
    );
  }

  return (
    <form className="flex w-full flex-col gap-4" onSubmit={handleSubmit}>
      {document.fields.map((field) => (
        <CmsFormField field={field} key={field.id} />
      ))}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <button
        className="self-start rounded-lg bg-zinc-950 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
        disabled={isPending}
        type="submit"
      >
        {isPending ? "Submitting…" : document.settings.submitLabel}
      </button>
    </form>
  );
}

function CmsFormField({ field }: { field: FormField }) {
  if (field.type === "checkbox") {
    return (
      <label className="flex items-center gap-2 text-sm text-zinc-700">
        <input
          className="h-4 w-4 accent-zinc-950"
          name={field.id}
          required={field.props.required}
          type="checkbox"
        />
        {field.props.label}
        {field.props.required ? <RequiredMark /> : null}
      </label>
    );
  }

  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-zinc-700">
        {field.props.label}
        {field.props.required ? <RequiredMark /> : null}
      </span>
      {field.type === "textarea" ? (
        <textarea
          className={`${inputClassName} min-h-28`}
          name={field.id}
          placeholder={field.props.placeholder}
          required={field.props.required}
        />
      ) : field.type === "select" ? (
        <select className={inputClassName} defaultValue="" name={field.id} required={field.props.required}>
          <option disabled={field.props.required} value="">
            {field.props.placeholder || "Choose an option"}
          </option>
          {field.props.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : (
        <input
          className={inputClassName}
          name={field.id}
          placeholder={field.props.placeholder}
          required={field.props.required}
          type={field.type === "email" ? "email" : "text"}
        />
      )}
    </label>
  );
}

function RequiredMark() {
  return <span className="ml-0.5 text-red-500">*</span>;
}
