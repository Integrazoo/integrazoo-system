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
    user: {
        additionalFields: {
            role: {
                type: "string",
                required: true,
                defaultValue: "USER",
            },
        },
    },
});

export const ROLE_USER = "USER" as const;
export const ROLE_ADMIN = "ADMIN" as const;

type Session = typeof auth.$Infer.Session;

class HttpError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

export const isAdmin = (session: Session): boolean => {
    return session?.user?.role === ROLE_ADMIN;
};

export function requireAdmin(session: Session): Session {
    if (!isAdmin(session)) {
        throw new HttpError("Admin role required", 403);
    }
    return session;
}
