"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  AtSign,
  Blocks,
  Braces,
  CheckSquare,
  ChevronDownSquare,
  ClipboardList,
  ListTree,
  LoaderCircle,
  Save,
  Settings2,
  SlidersHorizontal,
  TextCursorInput,
  Text as TextIcon,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { saveForm } from "@/lib/form-actions";
import {
  CheckboxInput,
  InspectorSection,
  SaveStatusBadge,
  SectionHeading,
  TextInput,
  type SaveStatus,
} from "@/components/editor-ui";
import {
  defaultFieldLabel,
  normalizeFormDocument,
  type FormDocument,
  type FormField,
  type FormFieldType,
} from "@/src/form-document";

const paletteFields: { type: FormFieldType; label: string; icon: LucideIcon }[] = [
  { type: "text", label: "Text", icon: TextCursorInput },
  { type: "email", label: "Email", icon: AtSign },
  { type: "textarea", label: "Textarea", icon: TextIcon },
  { type: "select", label: "Dropdown", icon: ChevronDownSquare },
  { type: "checkbox", label: "Checkbox", icon: CheckSquare },
];

const fieldIcons: Record<FormFieldType, LucideIcon> = {
  text: TextCursorInput,
  email: AtSign,
  textarea: TextIcon,
  select: ChevronDownSquare,
  checkbox: CheckSquare,
};

const previewInputClassName =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-500";

export function FormBuilder({
  initialForm,
}: {
  initialForm: { id: number; name: string; content: FormDocument };
}) {
  const [name, setName] = useState(initialForm.name);
  const [document, setDocument] = useState(() => normalizeFormDocument(initialForm.content));
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const didMountRef = useRef(false);
  const selectedField = useMemo(
    () => document.fields.find((field) => field.id === selectedId) ?? null,
    [document, selectedId],
  );

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    setSaveStatus("unsaved");
  }, [document, name]);

  function addField(type: FormFieldType) {
    const field = createField(type);

    setDocument((current) => ({
      ...current,
      fields: [...current.fields, field],
    }));
    setSelectedId(field.id);
  }

  function updateFieldProps(id: string, patch: Partial<FormField["props"]>) {
    setDocument((current) => ({
      ...current,
      fields: current.fields.map((field) =>
        field.id === id ? { ...field, props: { ...field.props, ...patch } } : field,
      ),
    }));
  }

  function updateSettings(patch: Partial<FormDocument["settings"]>) {
    setDocument((current) => ({
      ...current,
      settings: { ...current.settings, ...patch },
    }));
  }

  function deleteField(id: string) {
    setDocument((current) => ({
      ...current,
      fields: current.fields.filter((field) => field.id !== id),
    }));

    if (selectedId === id) {
      setSelectedId(null);
    }
  }

  function moveField(id: string, direction: -1 | 1) {
    setDocument((current) => {
      const index = current.fields.findIndex((field) => field.id === id);
      const targetIndex = index + direction;

      if (index === -1 || targetIndex < 0 || targetIndex >= current.fields.length) {
        return current;
      }

      const fields = [...current.fields];
      [fields[index], fields[targetIndex]] = [fields[targetIndex], fields[index]];

      return { ...current, fields };
    });
  }

  function save() {
    startTransition(() => {
      void (async () => {
        setSaveStatus("saving");

        try {
          await saveForm(initialForm.id, name, document);
          setSaveStatus("saved");
        } catch {
          setSaveStatus("error");
        }
      })();
    });
  }

  return (
    <main className="grid h-screen grid-cols-[260px_1fr_320px] overflow-hidden bg-zinc-100 text-zinc-950">
      <aside className="flex min-h-0 flex-col border-r border-zinc-200 bg-white">
        <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Link
              aria-label="Back to dashboard"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-950 text-white transition-colors hover:bg-zinc-800"
              href="/admin/dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="text-sm font-semibold tracking-tight">Form builder</h1>
          </div>
          <SaveStatusBadge isPending={isPending} saveStatus={saveStatus} />
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
          <div className="space-y-2.5">
            <SectionHeading icon={Blocks} title="Fields" />
            <div className="grid grid-cols-2 gap-2">
              {paletteFields.map((palette) => {
                const Icon = palette.icon;

                return (
                  <button
                    className="group flex flex-col items-start gap-2 rounded-lg border border-zinc-200 bg-white p-2.5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-zinc-950/20 hover:shadow-md active:translate-y-0"
                    key={palette.type}
                    onClick={() => addField(palette.type)}
                    type="button"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-100 text-zinc-500 transition-colors group-hover:bg-zinc-950 group-hover:text-white">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-medium text-zinc-700">{palette.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <SectionHeading icon={ListTree} title="Outline" />
            <div className="space-y-0.5 rounded-lg border border-zinc-200 bg-zinc-50/60 p-1.5">
              <OutlineRow
                icon={ClipboardList}
                isSelected={selectedId === null}
                label={name || "Untitled form"}
                onSelect={() => setSelectedId(null)}
              />
              {document.fields.map((field, index) => {
                const Icon = fieldIcons[field.type];

                return (
                  <div
                    className={`group flex items-center gap-1 rounded-md transition-colors ${
                      selectedId === field.id ? "bg-zinc-950 text-white" : "hover:bg-zinc-100"
                    }`}
                    key={field.id}
                  >
                    <button
                      className="flex min-w-0 flex-1 items-center gap-1.5 truncate py-1.5 pl-4 pr-2 text-left text-sm"
                      onClick={() => setSelectedId(field.id)}
                      type="button"
                    >
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 ${selectedId === field.id ? "text-white" : "text-zinc-400"}`}
                      />
                      <span className="truncate">{field.props.label || defaultFieldLabel(field.type)}</span>
                    </button>
                    <div className="mr-1 flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100">
                      <OutlineActionButton
                        disabled={index === 0}
                        icon={ArrowUp}
                        isRowSelected={selectedId === field.id}
                        label="Move up"
                        onClick={() => moveField(field.id, -1)}
                      />
                      <OutlineActionButton
                        disabled={index === document.fields.length - 1}
                        icon={ArrowDown}
                        isRowSelected={selectedId === field.id}
                        label="Move down"
                        onClick={() => moveField(field.id, 1)}
                      />
                      <OutlineActionButton
                        icon={Trash2}
                        isRowSelected={selectedId === field.id}
                        label="Delete field"
                        onClick={() => deleteField(field.id)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-200 p-4">
          <button
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-950 px-3 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
            disabled={isPending}
            onClick={save}
            type="button"
          >
            {isPending ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save
          </button>
        </div>
      </aside>

      <section className="min-h-0 overflow-auto p-6">
        <div className="min-h-[calc(100vh-3rem)] rounded-xl border-2 border-dashed border-zinc-200 bg-white">
          <div className="flex items-center gap-2 rounded-t-xl border-b border-zinc-200 bg-white px-4 py-2.5">
            <div className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
            </div>
            <span className="ml-2 text-xs font-medium uppercase tracking-wider text-zinc-400">
              Preview
            </span>
          </div>
          <div
            className="p-6"
            style={{
              backgroundImage: "radial-gradient(circle, #e4e4e7 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          >
            <div className="mx-auto w-full max-w-xl rounded-lg border border-zinc-200 bg-white p-8 shadow-lg ring-1 ring-zinc-950/5">
              {document.fields.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <ClipboardList className="h-8 w-8 text-zinc-300" />
                  <p className="text-sm text-zinc-500">
                    No fields yet. Add one from the palette on the left.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {document.fields.map((field) => (
                    <FieldPreview
                      field={field}
                      isSelected={selectedId === field.id}
                      key={field.id}
                      onSelect={() => setSelectedId(field.id)}
                    />
                  ))}
                </div>
              )}

              <button
                className={`mt-6 rounded-lg bg-zinc-950 px-5 py-2.5 text-sm font-medium text-white ${
                  selectedId === null
                    ? "outline outline-2 outline-dashed outline-zinc-950/30 outline-offset-4"
                    : ""
                }`}
                onClick={() => setSelectedId(null)}
                type="button"
              >
                {document.settings.submitLabel}
              </button>
            </div>
          </div>
        </div>
      </section>

      <aside className="flex min-h-0 flex-col border-l border-zinc-200 bg-white">
        <div className="flex shrink-0 items-center gap-2 border-b border-zinc-200 px-4 py-3.5">
          <SlidersHorizontal className="h-4 w-4 text-zinc-400" />
          <h2 className="text-sm font-semibold tracking-tight">Inspector</h2>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-medium capitalize text-zinc-600">
            {selectedField ? (
              <>
                <SelectedFieldIcon type={selectedField.type} />
                {selectedField.type}
              </>
            ) : (
              <>
                <Settings2 className="h-3 w-3" />
                form
              </>
            )}
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {selectedField ? (
            <div className="divide-y divide-zinc-100">
              <InspectorSection title="Field">
                <TextInput
                  label="Label"
                  onChange={(label) => updateFieldProps(selectedField.id, { label })}
                  value={selectedField.props.label}
                />
                {selectedField.type !== "checkbox" ? (
                  <TextInput
                    label="Placeholder"
                    onChange={(placeholder) => updateFieldProps(selectedField.id, { placeholder })}
                    value={selectedField.props.placeholder}
                  />
                ) : null}
                <CheckboxInput
                  label="Required"
                  onChange={(required) => updateFieldProps(selectedField.id, { required })}
                  value={selectedField.props.required}
                />
              </InspectorSection>
              {selectedField.type === "select" ? (
                <InspectorSection title="Options">
                  <label className="block text-sm">
                    <span className="mb-1.5 block font-medium text-zinc-600">One per line</span>
                    <textarea
                      className="min-h-28 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
                      onChange={(event) =>
                        updateFieldProps(selectedField.id, {
                          options: event.target.value.split("\n"),
                        })
                      }
                      value={selectedField.props.options.join("\n")}
                    />
                  </label>
                </InspectorSection>
              ) : null}
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              <InspectorSection title="Form settings">
                <TextInput label="Name" onChange={setName} value={name} />
                <TextInput
                  label="Submit button label"
                  onChange={(submitLabel) => updateSettings({ submitLabel })}
                  value={document.settings.submitLabel}
                />
                <label className="block text-sm">
                  <span className="mb-1.5 block font-medium text-zinc-600">Success message</span>
                  <textarea
                    className="min-h-20 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
                    onChange={(event) => updateSettings({ successMessage: event.target.value })}
                    value={document.settings.successMessage}
                  />
                </label>
              </InspectorSection>
            </div>
          )}

          <div className="mt-2 space-y-2.5 border-t border-zinc-100 pt-5">
            <SectionHeading icon={Braces} title="Form JSON" />
            <pre className="max-h-[40vh] overflow-auto rounded-lg bg-zinc-950 p-3 text-xs leading-relaxed text-zinc-100">
              {JSON.stringify(document, null, 2)}
            </pre>
          </div>
        </div>
      </aside>
    </main>
  );
}

function SelectedFieldIcon({ type }: { type: FormFieldType }) {
  const Icon = fieldIcons[type];

  return <Icon className="h-3 w-3" />;
}

function OutlineRow({
  icon: Icon,
  isSelected,
  label,
  onSelect,
}: {
  icon: LucideIcon;
  isSelected: boolean;
  label: string;
  onSelect: () => void;
}) {
  return (
    <button
      className={`flex w-full min-w-0 items-center gap-1.5 truncate rounded-md py-1.5 pl-2 pr-2 text-left text-sm transition-colors ${
        isSelected ? "bg-zinc-950 text-white" : "hover:bg-zinc-100"
      }`}
      onClick={onSelect}
      type="button"
    >
      <Icon className={`h-3.5 w-3.5 shrink-0 ${isSelected ? "text-white" : "text-zinc-400"}`} />
      <span className="truncate">{label}</span>
    </button>
  );
}

function OutlineActionButton({
  disabled = false,
  icon: Icon,
  isRowSelected,
  label,
  onClick,
}: {
  disabled?: boolean;
  icon: LucideIcon;
  isRowSelected: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      className={`flex h-6 w-6 items-center justify-center rounded disabled:opacity-30 ${
        isRowSelected ? "hover:bg-white/20" : "hover:bg-zinc-200"
      }`}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      type="button"
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}

function FieldPreview({
  field,
  isSelected,
  onSelect,
}: {
  field: FormField;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const selectedClass = isSelected
    ? "outline outline-2 outline-dashed outline-zinc-950/30"
    : "outline outline-1 outline-transparent hover:outline-dashed hover:outline-zinc-300";

  return (
    <div
      className={`${selectedClass} cursor-pointer rounded-md p-1`}
      onClick={onSelect}
    >
      {field.type === "checkbox" ? (
        <span className="flex items-center gap-2 text-sm text-zinc-700">
          <input checked={false} className="pointer-events-none h-4 w-4 accent-zinc-950" readOnly type="checkbox" />
          {field.props.label}
          {field.props.required ? <span className="text-red-500">*</span> : null}
        </span>
      ) : (
        <span className="block text-sm">
          <span className="mb-1.5 block font-medium text-zinc-700">
            {field.props.label}
            {field.props.required ? <span className="ml-0.5 text-red-500">*</span> : null}
          </span>
          {field.type === "textarea" ? (
            <span className={`${previewInputClassName} pointer-events-none block min-h-20`}>
              {field.props.placeholder}
            </span>
          ) : field.type === "select" ? (
            <span className={`${previewInputClassName} pointer-events-none flex items-center justify-between`}>
              {field.props.placeholder || field.props.options[0] || "Choose an option"}
              <ChevronDownSquare className="h-4 w-4 text-zinc-400" />
            </span>
          ) : (
            <span className={`${previewInputClassName} pointer-events-none block`}>
              {field.props.placeholder || (field.type === "email" ? "name@example.com" : "")}
              {" "}
            </span>
          )}
        </span>
      )}
    </div>
  );
}

function createField(type: FormFieldType): FormField {
  return {
    id: `field-${crypto.randomUUID()}`,
    type,
    props: {
      label: defaultFieldLabel(type),
      placeholder: "",
      required: false,
      options: type === "select" ? ["Option 1", "Option 2"] : [],
    },
  };
}
