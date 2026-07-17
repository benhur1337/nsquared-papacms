"use server"

import { count, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  emptyFormDocument,
  normalizeFormDocument,
  type FormDocument,
  type FormSubmissionData,
} from "@/src/form-document";
import { verifySession } from "@/lib/session";
import { formsTable, formSubmissionsTable } from "@/src/db/schema";
import { db } from "@/src/index";

export async function getAllForms() {
  return db
    .select({
      id: formsTable.id,
      name: formsTable.name,
      updatedAt: formsTable.updatedAt,
      submissionCount: count(formSubmissionsTable.id),
    })
    .from(formsTable)
    .leftJoin(formSubmissionsTable, eq(formSubmissionsTable.formId, formsTable.id))
    .groupBy(formsTable.id)
    .orderBy(desc(formsTable.updatedAt));
}

export async function getFormSubmissions(
  formId: number,
): Promise<
  | { success: true; submissions: { id: number; data: FormSubmissionData; createdAt: Date }[] }
  | { success: false; error: string }
> {
  if (!(await verifySession())) {
    return { success: false, error: "Unauthorized. Please log in again." };
  }

  const submissions = await db
    .select({
      id: formSubmissionsTable.id,
      data: formSubmissionsTable.data,
      createdAt: formSubmissionsTable.createdAt,
    })
    .from(formSubmissionsTable)
    .where(eq(formSubmissionsTable.formId, formId))
    .orderBy(desc(formSubmissionsTable.createdAt));

  return { success: true, submissions };
}

export async function getFormById(id: number) {
  const [form] = await db
    .select()
    .from(formsTable)
    .where(eq(formsTable.id, id))
    .limit(1);

  if (!form) {
    return null;
  }

  return {
    ...form,
    content: normalizeFormDocument(form.content),
  };
}

export async function createForm(
  name: string,
): Promise<{ success: true; id: number } | { success: false; error: string }> {
  if (!(await verifySession())) {
    return { success: false, error: "Unauthorized. Please log in again." };
  }

  const trimmedName = name.trim();

  if (!trimmedName) {
    return { success: false, error: "Name is required." };
  }

  const [form] = await db
    .insert(formsTable)
    .values({ name: trimmedName, content: emptyFormDocument })
    .returning({ id: formsTable.id });

  revalidatePath("/admin/dashboard");

  return { success: true, id: form.id };
}

export async function saveForm(id: number, name: string, content: FormDocument) {
  if (!(await verifySession())) {
    throw new Error("Unauthorized");
  }

  await db
    .update(formsTable)
    .set({
      name: name.trim() || "Untitled form",
      content: normalizeFormDocument(content),
      updatedAt: new Date(),
    })
    .where(eq(formsTable.id, id));

  revalidatePath("/admin/dashboard");
}

export async function submitForm(
  formId: number,
  values: FormSubmissionData,
): Promise<{ success: true } | { success: false; error: string }> {
  const form = await getFormById(formId);

  if (!form) {
    return { success: false, error: "This form no longer exists." };
  }

  const data: FormSubmissionData = {};

  for (const field of form.content.fields) {
    const raw = values[field.id];
    const key = field.props.label.trim() || field.id;

    if (field.type === "checkbox") {
      const checked = raw === true;

      if (field.props.required && !checked) {
        return { success: false, error: `"${key}" must be checked.` };
      }

      data[key] = checked;
      continue;
    }

    const text = typeof raw === "string" ? raw.trim() : "";

    if (field.props.required && !text) {
      return { success: false, error: `"${key}" is required.` };
    }

    if (field.type === "email" && text && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
      return { success: false, error: `"${key}" must be a valid email address.` };
    }

    data[key] = text;
  }

  await db.insert(formSubmissionsTable).values({ formId, data });

  return { success: true };
}
