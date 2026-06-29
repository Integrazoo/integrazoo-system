import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { eq, asc } from "drizzle-orm";

import { db } from "@/db/index";
import { bovine } from "@/db/schema";
import { auth } from "@/lib/auth";
import {
  BOVINE_CSV_HEADER_ROW,
  UTF8_BOM,
  rowsToCsv,
  recordToCsvRow,
  type BovineCsvRecord,
} from "@/lib/utils/bovine-csv";

/**
 * GET /api/bovinos/export
 * Streams a UTF-8 (BOM) CSV of the session user's entire herd.
 * Always filtered by session.user.id.
 */
export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const records = await db
      .select({
        earTag: bovine.earTag,
        name: bovine.name,
        sex: bovine.sex,
        breed: bovine.breed,
        status: bovine.status,
        dateOfBirth: bovine.dateOfBirth,
        weightInBirthKG: bovine.weightInBirthKG,
        acquisitionCost: bovine.acquisitionCost,
        acquisitionDate: bovine.acquisitionDate,
        mark: bovine.mark,
        reproduction: bovine.reproduction,
        observation: bovine.observation,
        fatherEarTag: bovine.fatherEarTag,
        fatherName: bovine.fatherName,
        fatherBreed: bovine.fatherBreed,
        motherEarTag: bovine.motherEarTag,
        motherName: bovine.motherName,
        motherBreed: bovine.motherBreed,
      })
      .from(bovine)
      .where(eq(bovine.userId, session.user.id))
      .orderBy(asc(bovine.earTag));

    const matrix: string[][] = [
      BOVINE_CSV_HEADER_ROW,
      ...records.map((r) => recordToCsvRow(r as BovineCsvRecord)),
    ];

    const csv = UTF8_BOM + rowsToCsv(matrix);

    const today = new Date().toISOString().split("T")[0];
    const filename = `rebanho_${today}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Failed to export bovines:", error);
    return NextResponse.json(
      { error: "Falha ao exportar o rebanho." },
      { status: 500 },
    );
  }
}
