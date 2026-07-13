export type FormDocument = {
  version: 1;
  fields: FormField[];
  settings: FormSettings;
};

export type FormFieldType = "text" | "email" | "textarea" | "select" | "checkbox";

export type FormField = {
  id: string;
  type: FormFieldType;
  props: {
    label: string;
    placeholder: string;
    required: boolean;
    options: string[];
  };
};

export type FormSettings = {
  submitLabel: string;
  successMessage: string;
};

export type FormSubmissionData = Record<string, string | boolean>;

export const emptyFormDocument: FormDocument = {
  version: 1,
  fields: [],
  settings: {
    submitLabel: "Submit",
    successMessage: "Thanks! Your submission has been received.",
  },
};

const fieldTypes: FormFieldType[] = ["text", "email", "textarea", "select", "checkbox"];

export function normalizeFormDocument(value: unknown): FormDocument {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.fields)) {
    return emptyFormDocument;
  }

  return {
    version: 1,
    fields: value.fields.filter(isFormFieldLike).map(normalizeField),
    settings: normalizeSettings(value.settings),
  };
}

function normalizeField(value: { id: string; type: FormFieldType; props: Record<string, unknown> }): FormField {
  return {
    id: value.id,
    type: value.type,
    props: {
      label: typeof value.props.label === "string" ? value.props.label : defaultFieldLabel(value.type),
      placeholder: typeof value.props.placeholder === "string" ? value.props.placeholder : "",
      required: typeof value.props.required === "boolean" ? value.props.required : false,
      options: Array.isArray(value.props.options)
        ? value.props.options.filter((option): option is string => typeof option === "string")
        : [],
    },
  };
}

function normalizeSettings(value: unknown): FormSettings {
  if (!isRecord(value)) {
    return { ...emptyFormDocument.settings };
  }

  return {
    submitLabel:
      typeof value.submitLabel === "string" && value.submitLabel.trim()
        ? value.submitLabel
        : emptyFormDocument.settings.submitLabel,
    successMessage:
      typeof value.successMessage === "string" && value.successMessage.trim()
        ? value.successMessage
        : emptyFormDocument.settings.successMessage,
  };
}

export function defaultFieldLabel(type: FormFieldType): string {
  if (type === "text") return "Text field";
  if (type === "email") return "Email";
  if (type === "textarea") return "Message";
  if (type === "select") return "Dropdown";
  return "Checkbox";
}

function isFormFieldLike(
  value: unknown,
): value is { id: string; type: FormFieldType; props: Record<string, unknown> } {
  return isRecord(value) &&
    typeof value.id === "string" &&
    fieldTypes.includes(value.type as FormFieldType) &&
    isRecord(value.props);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
