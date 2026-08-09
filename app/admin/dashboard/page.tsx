import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Route,
} from "lucide-react";
import { getAllPages, getDynamicPages } from "@/lib/actions";
import { getAllForms } from "@/lib/form-actions";
import { getSiteSettings } from "@/lib/settings-actions";
import { logout } from "@/lib/auth";
import { verifySession } from "@/lib/session";
import { BrandLogoForm } from "@/components/brand-logo-form";
import { DashboardLocaleSwitcher } from "@/components/dashboard-locale-switcher";
import { DynamicPageRow } from "@/components/dynamic-page-row";
import { FormSubmissionsDialog } from "@/components/form-submissions-dialog";
import { NewPageDialog } from "@/components/new-page-dialog";
import { NewFormDialog } from "@/components/new-form-dialog";
import { getAppLocale, localeLabels } from "@/i18n/routing";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ locale?: string }>;
}) {
  const session = await verifySession();

  if (!session) {
    redirect("/admin/login");
  }

  const { locale: requestedLocale } = await searchParams;
  const locale = getAppLocale(requestedLocale);

  const [pages, dynamicPages, forms, settings] = await Promise.all([
    getAllPages(locale),
    getDynamicPages(locale),
    getAllForms(),
    getSiteSettings(),
  ]);

  return (
    <main className="min-h-screen bg-zinc-100 text-zinc-950">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-950 text-white">
              <LayoutDashboard className="h-4.5 w-4.5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Dashboard</h1>
              <p className="text-sm text-zinc-500">
                {localeLabels[locale]} · {pages.length} page{pages.length === 1 ? "" : "s"} · {dynamicPages.length} dynamic · {forms.length} form{forms.length === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          <form action={logout}>
            <button
              className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-600 shadow-sm transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950"
              type="submit"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </button>
          </form>
        </div>

        <div className="mb-8 flex justify-end rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-sm">
          <DashboardLocaleSwitcher locale={locale} />
        </div>

        <section className="mb-10">
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold tracking-tight text-zinc-700">Pages</h2>
            <NewPageDialog locale={locale} />
          </div>

          {pages.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
              <FileText className="h-8 w-8 text-zinc-300" />
              <p className="text-sm text-zinc-500">No pages yet. Create your first page to get started.</p>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white">
              {pages.map((page) => (
                <li key={page.id}>
                  <Link
                    className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-zinc-50"
                    href={`/admin/editor?slug=${encodeURIComponent(page.slug)}&locale=${locale}`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-zinc-900">{page.title}</p>
                      <p className="truncate font-mono text-xs text-zinc-500">{page.slug}</p>
                    </div>
                    <p className="shrink-0 text-xs text-zinc-400">{formatUpdatedAt(page.updatedAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mb-10">
          <div className="mb-3 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-zinc-700">Dynamic Pages</h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Served by a <code className="font-mono">[param]</code> route segment — edit slugs right here, no route files needed.
              </p>
            </div>
            <NewPageDialog dynamic locale={locale} />
          </div>

          {dynamicPages.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
              <Route className="h-8 w-8 text-zinc-300" />
              <p className="text-sm text-zinc-500">
                No dynamic pages yet. Create one under a dynamic route segment, e.g. /portfolio/my-project.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white">
              {dynamicPages.map((page) => (
                <DynamicPageRow
                  id={page.id}
                  key={page.id}
                  locale={locale}
                  slug={page.slug}
                  title={page.title}
                  updatedAtLabel={formatUpdatedAt(page.updatedAt)}
                />
              ))}
            </ul>
          )}
        </section>

        <section className="mb-10">
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold tracking-tight text-zinc-700">Branding</h2>
          </div>

          <BrandLogoForm initialLogoUrl={settings?.brandLogoUrl ?? null} />
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold tracking-tight text-zinc-700">Forms</h2>
            <NewFormDialog />
          </div>

          {forms.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
              <ClipboardList className="h-8 w-8 text-zinc-300" />
              <p className="text-sm text-zinc-500">
                No forms yet. Create a form here, then add it to any page with the editor&apos;s Form block.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white">
              {forms.map((form) => (
                <li className="flex items-center gap-3 px-5 py-4" key={form.id}>
                  <Link
                    className="-m-2 flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 transition-colors hover:bg-zinc-50"
                    href={`/admin/form-builder?id=${form.id}`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
                      <ClipboardList className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-zinc-900">{form.name}</p>
                      <p className="truncate text-xs text-zinc-500">
                        {form.submissionCount} submission{form.submissionCount === 1 ? "" : "s"}
                      </p>
                    </div>
                  </Link>
                  <FormSubmissionsDialog
                    formId={form.id}
                    formName={form.name}
                    submissionCount={form.submissionCount}
                  />
                  <p className="shrink-0 text-xs text-zinc-400">{formatUpdatedAt(form.updatedAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

function formatUpdatedAt(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
