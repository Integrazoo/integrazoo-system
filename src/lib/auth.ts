import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg",
    }),
    emailAndPassword: {
        enabled: true,
    },
});

export const ROLE_USER = "USER" as const;
export const ROLE_ADMIN = "ADMIN" as const;

export const isAdmin = (session: any): boolean => {
  return !!session?.user?.role && session.user.role === ROLE_ADMIN;
};

export function requireAdmin(session: any) {
  if (!isAdmin(session)) {
    const error = new Error("Admin role required");
    // attach status code for convenience
    (error as any).status = 403;
    throw error;
  }
  return session;
}
