import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig } from "./app/utils/supabase/config";

const cacheHeaders = ["cache-control", "expires", "pragma"];

function copyAuthResponse(
  source: NextResponse,
  destination: NextResponse
): NextResponse {
  for (const cookie of source.cookies.getAll()) {
    destination.cookies.set(cookie);
  }

  for (const header of cacheHeaders) {
    const value = source.headers.get(header);
    if (value) {
      destination.headers.set(header, value);
    }
  }

  destination.headers.set("Cache-Control", "private, no-store");
  return destination;
}

function redirectToLogin(
  request: NextRequest,
  response: NextResponse,
  reason: "login_required" | "unauthorized"
) {
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/admin/login";
  loginUrl.search = "";
  loginUrl.searchParams.set("error", reason);

  return copyAuthResponse(
    response,
    NextResponse.redirect(loginUrl)
  );
}

function rejectAdminRequest(
  request: NextRequest,
  response: NextResponse,
  status: 401 | 403,
  message: string,
  reason: "login_required" | "unauthorized"
) {
  if (
    request.nextUrl.pathname === "/api/admin" ||
    request.nextUrl.pathname.startsWith("/api/admin/")
  ) {
    return copyAuthResponse(
      response,
      NextResponse.json(
        { error: message },
        { status, headers: { "Cache-Control": "private, no-store" } }
      )
    );
  }

  return redirectToLogin(request, response, reason);
}

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/admin/login") {
    return NextResponse.next();
  }

  const config = getSupabaseConfig();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!config || !adminEmail) {
    const isAdminApi =
      request.nextUrl.pathname === "/api/admin" ||
      request.nextUrl.pathname.startsWith("/api/admin/");

    if (isAdminApi) {
      return NextResponse.json(
        { error: "Admin authentication is not configured." },
        { status: 503, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    return new Response("Admin authentication is not configured.", {
      status: 503,
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (!user) {
      return rejectAdminRequest(
        request,
        response,
        401,
        "Authentication is required.",
        "login_required"
      );
    }

    if (error) {
      console.error("Admin session verification failed:", error);
      return new Response("Could not verify the administrator session.", {
        status: 503,
        headers: { "Cache-Control": "private, no-store" },
      });
    }

    if (user.email?.trim().toLowerCase() !== adminEmail) {
      return rejectAdminRequest(
        request,
        response,
        403,
        "This account is not authorized for admin access.",
        "unauthorized"
      );
    }
  } catch (error) {
    console.error("Admin session verification failed:", error);
    return new Response("Could not verify the administrator session.", {
      status: 503,
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
