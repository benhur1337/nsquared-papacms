import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText, LayoutDashboard, LogOut } from "lucide-react";
import { getAllPages } from "@/lib/actions";
import { logout } from "@/lib/auth";
import { verifySession } from "@/lib/session";
import { NewPageDialog } from "@/components/new-page-dialog";

export default async function DashboardPage() {
  const session = await verifySession();

  if (!session) {
    redirect("/admin/login");
  }

  const pages = await getAllPages();

  return (
    <main className="min-h-screen bg-zinc-100 text-zinc-950">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-950 text-white">
              <LayoutDashboard className="h-4.5 w-4.5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Pages</h1>
              <p className="text-sm text-zinc-500">{pages.length} page{pages.length === 1 ? "" : "s"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NewPageDialog />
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
