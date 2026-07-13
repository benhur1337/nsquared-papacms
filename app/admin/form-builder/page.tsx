import { redirect } from "next/navigation";
import { getFormById } from "@/lib/form-actions";
import { verifySession } from "@/lib/session";
import { FormBuilder } from "@/components/form-builder";

export default async function FormBuilderPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const session = await verifySession();

  if (!session) {
    redirect("/admin/login");
  }

  const { id: rawId } = await searchParams;
  const id = Number(rawId);
  const form = Number.isInteger(id) && id > 0 ? await getFormById(id) : null;

  if (!form) {
    redirect("/admin/dashboard");
  }

  return (
    <FormBuilder
      initialForm={{ id: form.id, name: form.name, content: form.content }}
    />
  );
}
