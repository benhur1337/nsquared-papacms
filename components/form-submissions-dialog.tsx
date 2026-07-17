"use client";

import { useState, useTransition } from "react";
import type { KeyboardEvent, MouseEvent } from "react";
import { Inbox, LoaderCircle, X } from "lucide-react";
import { getFormSubmissions } from "@/lib/form-actions";
import type { FormSubmissionData } from "@/src/form-document";

type Submission = { id: number; data: FormSubmissionData; createdAt: Date };

export function FormSubmissionsDialog({
  formId,
  formName,
  submissionCount,
}: {
  formId: number;
  formName: string;
  submissionCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [submissions, setSubmissions] = useState<Submission[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function openDialog() {
    setOpen(true);
    setError(null);

    startTransition(async () => {
      const result = await getFormSubmissions(formId);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setSubmissions(result.submissions);
    });
  }

  function close() {
    setOpen(false);
    setSubmissions(null);
    setError(null);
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
        className="flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 shadow-sm transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950"
        onClick={openDialog}
        type="button"
      >
        <Inbox className="h-3.5 w-3.5" />
        Submissions
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4"
          onClick={close}
          onKeyDown={handleBackdropKeyDown}
        >
          <div
            aria-labelledby={`form-submissions-title-${formId}`}
            aria-modal="true"
            className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-xl border border-zinc-200 bg-white shadow-xl"
            onClick={stopPropagation}
            role="dialog"
          >
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
              <div className="min-w-0">
                <h2
                  className="truncate text-sm font-semibold tracking-tight"
                  id={`form-submissions-title-${formId}`}
                >
                  {formName} — submissions
                </h2>
                <p className="text-xs text-zinc-500">
                  {submissionCount} submission{submissionCount === 1 ? "" : "s"}
                </p>
              </div>
              <button
                aria-label="Close"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
                onClick={close}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
              {isPending ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-zinc-500">
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Loading submissions…
                </div>
              ) : error ? (
                <p className="py-10 text-center text-sm text-red-600">{error}</p>
              ) : submissions && submissions.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                  <Inbox className="h-8 w-8 text-zinc-300" />
                  <p className="text-sm text-zinc-500">No submissions yet.</p>
                </div>
              ) : submissions ? (
                submissions.map((submission) => (
                  <div
                    className="rounded-lg border border-zinc-200 bg-zinc-50/60 p-4"
                    key={submission.id}
                  >
                    <p className="mb-2.5 text-xs font-medium text-zinc-400">
                      {formatSubmittedAt(submission.createdAt)}
                    </p>
                    <dl className="space-y-1.5">
                      {Object.entries(submission.data).map(([label, value]) => (
                        <div className="flex gap-2 text-sm" key={label}>
                          <dt className="w-32 shrink-0 truncate font-medium text-zinc-500">
                            {label}
                          </dt>
                          <dd className="min-w-0 break-words text-zinc-900">
                            {formatValue(value)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function formatValue(value: string | boolean): string {
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  return value.trim() === "" ? "—" : value;
}

function formatSubmittedAt(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}
