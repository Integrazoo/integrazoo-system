import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { eq, count } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { auth, isAdmin } from "@/lib/auth";

const updateRoleSchema = z.object({
  role: z.enum(["USER", "ADMIN"]),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isAdmin(session)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    const body = await request.json();
    const parsed = updateRoleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid role value" }, { status: 400 });
    }

    if (parsed.data.role === "USER") {
      if (id === session.user.id) {
        return NextResponse.json(
          { error: "Você não pode rebaixar a si mesmo de administrador." },
          { status: 400 }
        );
      }

      const [{ value: adminCount }] = await db
        .select({ value: count() })
        .from(user)
        .where(eq(user.role, "ADMIN"));

      if (adminCount <= 1) {
        return NextResponse.json(
          { error: "Não é possível rebaixar o último administrador do sistema." },
          { status: 400 }
        );
      }
    }

    const [updated] = await db
      .update(user)
      .set({ role: parsed.data.role })
      .where(eq(user.id, id))
      .returning({ id: user.id, name: user.name, email: user.email, role: user.role });

    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Failed to update user role:", error);
    return NextResponse.json({ error: "Failed to update user role" }, { status: 500 });
  }
}
