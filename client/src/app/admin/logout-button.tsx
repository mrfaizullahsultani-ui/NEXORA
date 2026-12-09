"use client";

import { useActionState } from "react";
import { signOutAdmin } from "./actions";

export default function AdminLogoutButton() {
  const [state, formAction, isPending] = useActionState(signOutAdmin, {
    error: null as string | null,
  });

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg border border-[#d9dedb] px-3 py-2 text-xs font-semibold text-[#1d382e] transition hover:border-[#1d382e] disabled:opacity-60"
      >
        {isPending ? "Signing out..." : "Sign out"}
      </button>
      {state.error && (
        <span role="alert" className="text-xs text-red-700">
          {state.error}
        </span>
      )}
    </form>
  );
}
