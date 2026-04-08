import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@/types/domain";
import { updateSupabaseSession } from "@/lib/supabase/middleware";

const STRIDE_SESSION_ROLE_COOKIE = "stride_session_role";

const roleMatrix: Array<{ prefix: string; roles: UserRole[] }> = [
  { prefix: "/admin", roles: ["ADMIN", "CONCIERGE"] },
  { prefix: "/driver", roles: ["DRIVER", "ADMIN", "CONCIERGE"] },
  { prefix: "/security", roles: ["SECURITY", "ADMIN", "CONCIERGE"] },
  { prefix: "/customer", roles: ["CUSTOMER", "ADMIN", "CONCIERGE"] },
];

export async function middleware(request: NextRequest) {
  const response = await updateSupabaseSession(request);
  const role = request.cookies.get(STRIDE_SESSION_ROLE_COOKIE)?.value as UserRole | undefined;
  const pathname = request.nextUrl.pathname;
  const match = roleMatrix.find((entry) => pathname.startsWith(entry.prefix));

  if (!match) {
    return response;
  }

  if (!role) {
    const signInUrl = new URL("/auth/sign-in", request.url);
    signInUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(signInUrl);
  }

  if (!match.roles.includes(role)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|css|js|map)$).*)",
  ],
};
