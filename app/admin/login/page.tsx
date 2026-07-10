import { redirect } from "next/navigation";
import { Blocks } from "lucide-react";
import { verifySession } from "@/lib/session";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage() {
  const session = await verifySession();

  if (session) {
    redirect("/admin/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-100 px-6 text-zinc-950">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-950 text-white">
            <Blocks className="h-4.5 w-4.5" />
          </div>
          <h1 className="text-lg font-semibold tracking-tight">PapaCMS</h1>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold tracking-tight">Sign in</h2>
          <p className="mb-5 mt-1 text-sm text-zinc-500">
            Enter your admin credentials to continue.
          </p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
