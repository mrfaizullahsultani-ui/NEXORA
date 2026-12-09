import { NextResponse } from "next/server";
import { createClient as createSupabaseServerClient } from "@/app/utils/supabase/server";
import { getSupabaseConfig } from "@/app/utils/supabase/config";

type AdminAuthorization =
  | { authorized: true }
  | { authorized: false; response: NextResponse };

function authError(message: string, status: number): AdminAuthorization {
  return {
    authorized: false,
    response: NextResponse.json(
      { error: message },
      { status, headers: { "Cache-Control": "no-store" } }
    ),
  };
}

export async function requireAdmin(): Promise<AdminAuthorization> {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!adminEmail || !getSupabaseConfig()) {
    return authError("Admin authentication is not configured.", 503);
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (!user) {
      return authError("Authentication is required.", 401);
    }

    if (error) {
      console.error("Admin session verification failed:", error);
      return authError("Could not verify the administrator session.", 503);
    }

    if (user.email?.trim().toLowerCase() !== adminEmail) {
      return authError("This account is not authorized for admin access.", 403);
    }

    return { authorized: true };
  } catch (error) {
    console.error("Admin session verification failed:", error);
    return authError("Could not verify the administrator session.", 503);
  }
}
