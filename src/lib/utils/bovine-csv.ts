/**
 * Shared CSV contract for bovine (herd) import/export.
 *
 * Single source of truth for column order, headers (pt-BR), and the
 * (de)serialization helpers used by both the export and import endpoints
 * as well as the import-dialog UI (template generation + client preview).
 *
 * IMPORTANT field-name note:
 * The DB column is `reproduction` (see db/schema.ts) but the Zod schema
 * (lib/models/bovine.tsx) names the same concept `breeding`. We expose it in
 * the CSV under a single column ("reproducao") and map between the two.
 */

import { bovineZodSchema } from "@/lib/models/bovine";

/** A single column in the CSV contract. */
export interface BovineCsvColumn {
  /** Header text written to / expected in the CSV file (pt-BR). */
  header: string;
  /** Logical key used internally. */
  key: string;
}

/**
 * Column contract — order matters and is identical for export, template and
 * import. Headers are plain pt-BR so spreadsheet users understand them.
 */
export const BOVINE_CSV_COLUMNS: BovineCsvColumn[] = [
  { header: "brinco", key: "earTag" },
  { header: "nome", key: "name" },
  { header: "sexo", key: "sex" },
  { header: "raca", key: "breed" },
  { header: "status", key: "status" },
  { header: "data_nascimento", key: "dateOfBirth" },
  { header: "peso_nascimento_kg", key: "weightInBirthKG" },
  { header: "custo_aquisicao", key: "acquisitionCost" },
  { header: "data_aquisicao", key: "acquisitionDate" },
  { header: "marca", key: "mark" },
  { header: "reproducao", key: "breeding" },
  { header: "observacao", key: "observation" },
  { header: "brinco_pai", key: "fatherEarTag" },
  { header: "nome_pai", key: "fatherName" },
  { header: "raca_pai", key: "fatherBreed" },
  { header: "brinco_mae", key: "motherEarTag" },
  { header: "nome_mae", key: "motherName" },
  { header: "raca_mae", key: "motherBreed" },
];

export const BOVINE_CSV_HEADER_ROW = BOVINE_CSV_COLUMNS.map((c) => c.header);

/** UTF-8 BOM so Excel (pt-BR locale) reads accented characters correctly. */
export const UTF8_BOM = "﻿";

/** Max number of data rows accepted on import (defensive cap). */
export const MAX_IMPORT_ROWS = 2000;

/** Escape a single CSV field per RFC 4180 (quotes, commas, newlines). */
export function escapeCsvField(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Serialize a matrix of rows (already string cells) into a CSV string. */
export function rowsToCsv(rows: string[][]): string {
  return rows.map((row) => row.map(escapeCsvField).join(",")).join("\r\n");
}

/**
 * Parse a CSV string into an array of string-cell rows.
 * Handles quoted fields, escaped quotes ("") and both \n / \r\n line endings.
 * Strips a leading UTF-8 BOM if present.
 */
export function parseCsv(input: string): string[][] {
  let text = input;
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }

  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;
  let i = 0;
  const len = text.length;

  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    row = [];
  };

  while (i < len) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += char;
      i++;
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      i++;
      continue;
    }
    if (char === ",") {
      pushField();
      i++;
      continue;
    }
    if (char === "\r") {
      // swallow \r, handle the row on the following \n (or alone)
      if (text[i + 1] === "\n") {
        pushRow();
        i += 2;
      } else {
        pushRow();
        i++;
      }
      continue;
    }
    if (char === "\n") {
      pushRow();
      i++;
      continue;
    }

    field += char;
    i++;
  }

  // Flush trailing field/row (file not ending in a newline)
  if (field.length > 0 || row.length > 0) {
    pushRow();
  }

  return rows;
}

/** A bovine record as it exists in the DB (subset relevant to CSV). */
export interface BovineCsvRecord {
  earTag: string;
  name: string | null;
  sex: string;
  breed: string | null;
  status: string;
  dateOfBirth: string | null;
  weightInBirthKG: number | null;
  acquisitionCost: string | number | null;
  acquisitionDate: string | null;
  mark: string | null;
  reproduction: string | null;
  observation: string | null;
  fatherEarTag: string | null;
  fatherName: string | null;
  fatherBreed: string | null;
  motherEarTag: string | null;
  motherName: string | null;
  motherBreed: string | null;
}

/** Turn a DB bovine record into a CSV cell array (export). */
export function recordToCsvRow(b: BovineCsvRecord): string[] {
  return [
    b.earTag ?? "",
    b.name ?? "",
    b.sex ?? "",
    b.breed ?? "",
    b.status ?? "",
    b.dateOfBirth ?? "", // stored as YYYY-MM-DD
    b.weightInBirthKG != null ? String(b.weightInBirthKG) : "",
    // neon-http returns numeric as string; emit it as-is (additive, optional)
    b.acquisitionCost != null ? String(b.acquisitionCost) : "",
    b.acquisitionDate ?? "", // stored as YYYY-MM-DD
    b.mark ?? "",
    b.reproduction ?? "", // DB column -> "reproducao" CSV header
    b.observation ?? "",
    b.fatherEarTag ?? "",
    b.fatherName ?? "",
    b.fatherBreed ?? "",
    b.motherEarTag ?? "",
    b.motherName ?? "",
    b.motherBreed ?? "",
  ];
}

/**
 * Map a parsed CSV row (object keyed by logical key) into the shape expected
 * by `bovineZodSchema`. Empty strings become undefined so optional fields pass.
 */
export function csvRowToZodInput(record: Record<string, string>) {
  const clean = (v: string | undefined) => {
    if (v === undefined) return undefined;
    const t = v.trim();
    return t === "" ? undefined : t;
  };

  return {
    earTag: clean(record.earTag),
    name: clean(record.name),
    sex: clean(record.sex),
    breed: clean(record.breed),
    status: clean(record.status) ?? "ativo",
    dateOfBirth: clean(record.dateOfBirth) ?? null,
    weightInBirthKG: clean(record.weightInBirthKG) ?? null,
    acquisitionCost: clean(record.acquisitionCost) ?? null,
    acquisitionDate: clean(record.acquisitionDate) ?? null,
    mark: clean(record.mark),
    breeding: clean(record.breeding),
    observation: clean(record.observation),
    fatherEarTag: clean(record.fatherEarTag),
    fatherName: clean(record.fatherName),
    fatherBreed: clean(record.fatherBreed),
    motherEarTag: clean(record.motherEarTag),
    motherName: clean(record.motherName),
    motherBreed: clean(record.motherBreed),
  };
}

/** Re-export so callers don't need a second import. */
export { bovineZodSchema };
