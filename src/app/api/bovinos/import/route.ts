import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";

import { db } from "@/db/index";
import { bovine, weighing } from "@/db/schema";
import { auth } from "@/lib/auth";
import { bovineZodSchema } from "@/lib/models/bovine";
import {
  BOVINE_CSV_COLUMNS,
  MAX_IMPORT_ROWS,
  parseCsv,
  csvRowToZodInput,
} from "@/lib/utils/bovine-csv";

interface RowError {
  /** 1-based row number as the user sees it in their spreadsheet (header = row 1). */
  row: number;
  earTag?: string;
  reason: string;
}

/**
 * POST /api/bovinos/import
 * Body: { csv: string }  (raw CSV text read from the uploaded file client-side)
 *
 * Validates each row with bovineZodSchema, skips duplicates (composite PK
 * earTag+userId — both already-in-DB and duplicated within the file), and
 * batch-inserts the valid new rows under session.user.id. Returns a per-row
 * summary. Never overwrites existing animals.
 */
export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = session.user.id;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Corpo da requisição inválido." },
        { status: 400 },
      );
    }

    const csvText = (body as { csv?: unknown })?.csv;
    if (typeof csvText !== "string" || csvText.trim() === "") {
      return NextResponse.json(
        { error: "Arquivo CSV vazio ou ausente." },
        { status: 400 },
      );
    }

    const matrix = parseCsv(csvText);
    if (matrix.length === 0) {
      return NextResponse.json(
        { error: "Não foi possível ler nenhuma linha do arquivo." },
        { status: 400 },
      );
    }

    // ---- Header mapping (tolerant: trim + lowercase) ----
    const headerRow = matrix[0].map((h) => h.trim().toLowerCase());
    const headerToKey = new Map(
      BOVINE_CSV_COLUMNS.map((c) => [c.header.toLowerCase(), c.key]),
    );
    // Map each CSV column index -> logical key (unknown columns ignored)
    const indexToKey: (string | null)[] = headerRow.map(
      (h) => headerToKey.get(h) ?? null,
    );

    if (!indexToKey.includes("earTag")) {
      return NextResponse.json(
        {
          error:
            'Coluna "brinco" não encontrada no cabeçalho. Use o modelo de CSV.',
        },
        { status: 400 },
      );
    }

    const dataRows = matrix.slice(1);
    // Drop fully-empty trailing rows (common when exporting from Excel)
    const meaningfulRows = dataRows.filter((r) =>
      r.some((cell) => cell.trim() !== ""),
    );

    if (meaningfulRows.length === 0) {
      return NextResponse.json(
        { error: "O arquivo não contém linhas de dados." },
        { status: 400 },
      );
    }

    if (meaningfulRows.length > MAX_IMPORT_ROWS) {
      return NextResponse.json(
        {
          error: `O arquivo excede o limite de ${MAX_IMPORT_ROWS} linhas. Divida em arquivos menores.`,
        },
        { status: 400 },
      );
    }

    // Existing ear tags for this user (avoid overwriting / honor composite PK)
    const existing = await db
      .select({ earTag: bovine.earTag })
      .from(bovine)
      .where(eq(bovine.userId, userId));
    const existingTags = new Set(existing.map((e) => e.earTag));

    const errors: RowError[] = [];
    const skipped: { row: number; earTag: string; reason: string }[] = [];
    const seenInFile = new Set<string>();

    type InsertRow = typeof bovine.$inferInsert;
    type Pending = {
      row: number;
      insert: InsertRow;
      weightKG: number | null;
    };
    const toInsert: Pending[] = [];

    meaningfulRows.forEach((cells, idx) => {
      // +2 because header is line 1 and idx is 0-based within data rows
      const rowNumber = idx + 2;

      // Build a key→value record from the row
      const record: Record<string, string> = {};
      indexToKey.forEach((key, colIdx) => {
        if (key) record[key] = cells[colIdx] ?? "";
      });

      const zodInput = csvRowToZodInput(record);
      const parsed = bovineZodSchema.safeParse(zodInput);

      if (!parsed.success) {
        const messages = parsed.error.issues
          .map((iss) => iss.message)
          .filter((m, i, arr) => arr.indexOf(m) === i)
          .join(" ");
        errors.push({
          row: rowNumber,
          earTag: zodInput.earTag,
          reason: messages || "Dados inválidos.",
        });
        return;
      }

      const data = parsed.data;
      const earTag = data.earTag;

      if (existingTags.has(earTag)) {
        skipped.push({
          row: rowNumber,
          earTag,
          reason: "Brinco já existe no rebanho.",
        });
        return;
      }
      if (seenInFile.has(earTag)) {
        skipped.push({
          row: rowNumber,
          earTag,
          reason: "Brinco duplicado dentro do arquivo.",
        });
        return;
      }
      seenInFile.add(earTag);

      // Map Zod (`breeding`) -> DB column (`reproduction`); convert dates.
      const { dateOfBirth, acquisitionDate, acquisitionCost, breeding, ...rest } = data;
      const dobString = dateOfBirth
        ? dateOfBirth.toISOString().split("T")[0]
        : null;
      const acqDateString = acquisitionDate
        ? acquisitionDate.toISOString().split("T")[0]
        : null;

      toInsert.push({
        row: rowNumber,
        weightKG: data.weightInBirthKG ?? null,
        insert: {
          ...rest,
          reproduction: breeding ?? null,
          dateOfBirth: dobString,
          acquisitionDate: acqDateString,
          // numeric col (neon-http) wants a string|null
          acquisitionCost: acquisitionCost != null ? String(acquisitionCost) : null,
          userId,
        },
      });
    });

    let created = 0;
    if (toInsert.length > 0) {
      // The neon-http driver has no interactive transactions, but db.batch()
      // runs all statements atomically in a single round-trip — so the import
      // is all-or-nothing for the valid set and never partially corrupts data.
      const statements: unknown[] = [
        db.insert(bovine).values(toInsert.map((p) => p.insert)),
      ];

      // Mirror the POST /api/bovinos behavior: seed a birth weighing when both
      // birth weight and birth date are present.
      const weighings = toInsert
        .filter((p) => p.weightKG != null && p.insert.dateOfBirth != null)
        .map((p) => ({
          date: new Date(p.insert.dateOfBirth as string),
          weightKG: p.weightKG as number,
          bovineEarTag: p.insert.earTag,
          bovineUserId: userId,
        }));

      if (weighings.length > 0) {
        statements.push(db.insert(weighing).values(weighings));
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await db.batch(statements as any);
      created = toInsert.length;
    }

    return NextResponse.json(
      {
        summary: {
          totalRows: meaningfulRows.length,
          created,
          skipped: skipped.length,
          errors: errors.length,
        },
        skipped,
        errors,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to import bovines:", error);
    return NextResponse.json(
      { error: "Falha ao importar o rebanho. Nenhum dado foi alterado." },
      { status: 500 },
    );
  }
}
