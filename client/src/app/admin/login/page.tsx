import { Suspense } from "react";
import AdminLoginForm from "./login-form";

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f6f7f5] text-sm text-[#6b716d]">
          Loading secure sign-in...
        </main>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
