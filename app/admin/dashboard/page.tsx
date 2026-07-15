import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  PanelBottom,
  PanelTop,
  type LucideIcon,
} from "lucide-react";
import { getAllPages, getChromePages } from "@/lib/actions";
import { getAllForms } from "@/lib/form-actions";
import { logout } from "@/lib/auth";
import { verifySession } from "@/lib/session";
import { FOOTER_SLUG, NAVBAR_SLUG } from "@/src/site-chrome";
import { NewPageDialog } from "@/components/new-page-dialog";
import { NewFormDialog } from "@/components/new-form-dialog";

export default async function DashboardPage() {
  const session = await verifySession();

  if (!session) {
    redirect("/admin/login");
  }

  const [pages, forms, chrome] = await Promise.all([
    getAllPages(),
    getAllForms(),
    getChromePages(),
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
                {pages.length} page{pages.length === 1 ? "" : "s"} · {forms.length} form{forms.length === 1 ? "" : "s"}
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

        <section className="mb-10">
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold tracking-tight text-zinc-700">Pages</h2>
            <NewPageDialog />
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
                    href={`/admin/editor?slug=${encodeURIComponent(page.slug)}`}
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
            <h2 className="text-sm font-semibold tracking-tight text-zinc-700">Layout</h2>
          </div>

          <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white">
            <ChromeRow
              description="Sticks to the top of every public page"
              icon={PanelTop}
              slug={NAVBAR_SLUG}
              title="Navigation bar"
              updatedAt={chrome.navbar?.updatedAt ?? null}
            />
            <ChromeRow
              description="Shown at the bottom of every public page"
              icon={PanelBottom}
              slug={FOOTER_SLUG}
              title="Footer"
              updatedAt={chrome.footer?.updatedAt ?? null}
            />
          </ul>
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
                <li key={form.id}>
                  <Link
                    className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-zinc-50"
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
                    <p className="shrink-0 text-xs text-zinc-400">{formatUpdatedAt(form.updatedAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

function ChromeRow({
  description,
  icon: Icon,
  slug,
  title,
  updatedAt,
}: {
  description: string;
  icon: LucideIcon;
  slug: string;
  title: string;
  updatedAt: Date | null;
}) {
  return (
    <li>
      <Link
        className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-zinc-50"
        href={`/admin/editor?slug=${encodeURIComponent(slug)}`}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-zinc-900">{title}</p>
          <p className="truncate text-xs text-zinc-500">{description}</p>
        </div>
        <p className="shrink-0 text-xs text-zinc-400">
          {updatedAt ? formatUpdatedAt(updatedAt) : "Not set up yet"}
        </p>
      </Link>
    </li>
  );
}

function formatUpdatedAt(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
