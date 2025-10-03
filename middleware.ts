// middleware.ts
import { createMiddlewareClient } from "@supabase/auth-helpers-nextjs";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();

  // Create a Supabase client using the incoming request and response
  const supabase = createMiddlewareClient({ req, res });

  // Get user from Supabase session
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const pathname = req.nextUrl.pathname;

  console.log("[Middleware] Pathname:", pathname);
  console.log("[Middleware] User:", user);
  if (error) console.error("[Middleware] Supabase getUser error:", error);

  // If not authenticated, redirect to login (for protected routes)
  if (!user && pathname.startsWith("/dashboard")) {
    const loginUrl = new URL("/login", req.url);
    return NextResponse.redirect(loginUrl);
  }

  return res;
}

export const config = {
  matcher: ["/dashboard/:path*"], // Adjust based on your protected routes
};
