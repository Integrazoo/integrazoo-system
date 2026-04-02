import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { db } from "@/db";
import { user, bovine, weighing, disposal, reproductiveEvent } from "@/db/schema";
import { auth, isAdmin } from "@/lib/auth";
import { count, eq, sql } from "drizzle-orm";

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isAdmin(session)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [
      totalUsersResult,
      adminUsersResult,
      totalBovinesResult,
      activeBovinesResult,
      bovinesByStatus,
      totalWeighingsResult,
      totalDisposalsResult,
      totalReproductiveEventsResult,
      recentUsers,
    ] = await Promise.all([
      db.select({ count: count() }).from(user),
      db.select({ count: count() }).from(user).where(eq(user.role, "ADMIN")),
      db.select({ count: count() }).from(bovine),
      db.select({ count: count() }).from(bovine).where(eq(bovine.status, "ativo")),
      db
        .select({ status: bovine.status, count: count() })
        .from(bovine)
        .groupBy(bovine.status),
      db.select({ count: count() }).from(weighing),
      db.select({ count: count() }).from(disposal),
      db.select({ count: count() }).from(reproductiveEvent),
      db
        .select({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt })
        .from(user)
        .orderBy(sql`${user.createdAt} desc`)
        .limit(5),
    ]);

    return NextResponse.json({
      users: {
        total: totalUsersResult[0].count,
        admins: adminUsersResult[0].count,
        recent: recentUsers,
      },
      bovines: {
        total: totalBovinesResult[0].count,
        active: activeBovinesResult[0].count,
        byStatus: bovinesByStatus,
      },
      records: {
        weighings: totalWeighingsResult[0].count,
        disposals: totalDisposalsResult[0].count,
        reproductiveEvents: totalReproductiveEventsResult[0].count,
      },
    });
  } catch (error) {
    console.error("Failed to fetch admin stats:", error);
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 });
  }
}
