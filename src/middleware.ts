import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export async function middleware(request: NextRequest) {
    const session = await auth.api.getSession({
        headers: await headers(),
    });

    const { pathname } = request.nextUrl;

    if (session) {
        if (pathname.startsWith("/login") || pathname.startsWith("/signup")) {
            return NextResponse.redirect(new URL("/dashboard", request.url));
        }
    } else if (!session) {
        if (pathname.startsWith("/dashboard")) {
            return NextResponse.redirect(new URL("/login", request.url));
        }
    }

    return NextResponse.next();
}

export const config = {
    runtime: "nodejs",
    matcher: ["/dashboard/:path*", "/login", "/signup"],
};