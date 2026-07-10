"use client";

import { useActionState } from "react";
import { LoaderCircle, LogIn, TriangleAlert } from "lucide-react";
import { login } from "@/lib/auth";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form action={action} className="space-y-4">
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-zinc-600">Username</span>
        <input
          autoComplete="username"
          autoFocus
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
          name="username"
          required
        />
      </label>
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-zinc-600">Password</span>
        <input
          autoComplete="current-password"
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
          name="password"
          required
          type="password"
        />
      </label>
      {state?.error ? (
        <p className="flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
          <TriangleAlert className="h-3.5 w-3.5 shrink-0" />
          {state.error}
        </p>
      ) : null}
      <button
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-950 px-3 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
        disabled={pending}
        type="submit"
      >
        {pending ? (
          <LoaderCircle className="h-4 w-4 animate-spin" />
        ) : (
          <LogIn className="h-4 w-4" />
        )}
        Sign in
      </button>
    </form>
  );
}
