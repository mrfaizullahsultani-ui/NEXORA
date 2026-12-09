"use server";

import { redirect } from "next/navigation";
import { createClient as createSupabaseServerClient } from "@/app/utils/supabase/server";
import { getSupabaseConfig } from "@/app/utils/supabase/config";

type LoginState = { error: string | null };
type LogoutState = { error: string | null };

async function clearLocalSession(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>
) {
  const { error } = await supabase.auth.signOut({ scope: "local" });

  if (error) {
    console.error("Could not clear an unauthorized Supabase session:", error);
  }
}

export async function signInAdmin(
  _previousState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const config = getSupabaseConfig();

  if (!adminEmail || !config) {
    return { error: "Admin sign-in is not configured. Contact the site owner." };
  }

  const emailValue = formData.get("email");
  const passwordValue = formData.get("password");

  if (
    typeof emailValue !== "string" ||
    typeof passwordValue !== "string" ||
    !emailValue.trim() ||
    !passwordValue
  ) {
    return { error: "Enter your administrator email and password." };
  }

  let supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;

  try {
    supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: emailValue.trim(),
      password: passwordValue,
    });

    if (error) {
      return { error: "Email or password is incorrect." };
    }

    const {
      data: { user },
      error: verificationError,
    } = await supabase.auth.getUser();

    if (verificationError || !user) {
      await clearLocalSession(supabase);
      if (verificationError) {
        console.error("Admin sign-in verification failed:", verificationError);
      }
      return { error: "Unable to verify your sign-in. Please try again." };
    }

    if (user.email?.trim().toLowerCase() !== adminEmail) {
      await clearLocalSession(supabase);
      return { error: "This account is not authorized for admin access." };
    }
  } catch (error) {
    console.error("Admin sign-in failed:", error);
    return { error: "Sign-in is temporarily unavailable. Please try again." };
  }

  redirect("/admin");
}

export async function signOutAdmin(
  _previousState: LogoutState,
  _formData: FormData
): Promise<LogoutState> {
  void _previousState;
  void _formData;

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });

    if (error) {
      console.error("Admin sign-out failed:", error);
      return { error: "Could not sign out. Please try again." };
    }
  } catch (error) {
    console.error("Admin sign-out failed:", error);
    return { error: "Could not sign out. Please try again." };
  }

  redirect("/admin/login");
}
