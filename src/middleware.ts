import { NextRequest, NextResponse } from "next/server";
import { auth, isAdmin } from "@/lib/auth";

export const runtime = "nodejs";

export async function middleware(request: NextRequest) {
    const session = await auth.api.getSession({
        headers: request.headers,
    });

    const { pathname } = request.nextUrl;

    if (process.env.NODE_ENV !== "production") {
        console.log(`[middleware] pathname=${pathname} session=${!!session} role=${session?.user?.role ?? "none"}`);
    }

    if (session) {
        if (pathname.startsWith("/login") || pathname.startsWith("/signup")) {
            return NextResponse.redirect(new URL("/dashboard", request.url));
        }
        if (pathname.startsWith("/admin") && !isAdmin(session)) {
            if (process.env.NODE_ENV !== "production") {
                console.log(`[middleware] blocking /admin for user role="${session.user.role}"`);
            }
            return NextResponse.redirect(new URL("/dashboard", request.url));
        }
    } else {
        if (pathname.startsWith("/dashboard") || pathname.startsWith("/admin")) {
            return NextResponse.redirect(new URL("/login", request.url));
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/dashboard/:path*", "/admin/:path*", "/admin", "/login", "/signup"],
};