import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import {
  accountBackupSchema,
  BACKUP_FORMAT,
  validateBackupReferences,
} from "@/lib/account-backup/format";
import { buildAccountBackup } from "@/lib/account-backup/export";
import {
  IMPORT_MODES,
  importAccountBackup,
  type ImportMode,
} from "@/lib/account-backup/import";

/** Ceiling on the (decompressed) backup size, to bound memory per request. */
const MAX_BACKUP_BYTES = 50 * 1024 * 1024;
/** How many validation problems to send back; a broken file can produce thousands. */
const MAX_REPORTED_ERRORS = 20;

class BodyTooLargeError extends Error {}

async function readLimited(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BACKUP_BYTES) {
      await reader.cancel();
      throw new BodyTooLargeError();
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

/**
 * Read the request body as text. The client gzips the backup to stay under the
 * hosting body-size limit; gzip is detected by its magic bytes (1f 8b) rather
 * than a Content-Encoding header, so a plain .json body works too and no proxy
 * tries to decode it on our behalf.
 */
async function readBackupText(request: Request): Promise<string> {
  if (!request.body) return "";
  const raw = await readLimited(request.body);
  const isGzip = raw.length >= 2 && raw[0] === 0x1f && raw[1] === 0x8b;
  if (!isGzip) return new TextDecoder().decode(raw);

  const decompressed = new Blob([raw as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  return new TextDecoder().decode(await readLimited(decompressed));
}

async function requireUserId(): Promise<string | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user?.id ?? null;
}

/**
 * GET /api/conta/backup
 * Downloads every herd record the session user owns as a JSON backup.
 */
export async function GET() {
  try {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const backup = await buildAccountBackup(userId);
    const today = new Date().toISOString().split("T")[0];

    return new NextResponse(JSON.stringify(backup), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="integrazoo_backup_${today}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Failed to export account backup:", error);
    return NextResponse.json({ error: "Falha ao gerar o backup." }, { status: 500 });
  }
}

/**
 * POST /api/conta/backup?modo=mesclar|substituir
 * Body: the backup JSON, optionally gzip-compressed.
 *
 * The whole file is validated before anything is written; any problem rejects
 * it with 400 and the first errors found. The import itself is atomic.
 */
export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const mode = new URL(request.url).searchParams.get("modo");
    if (!IMPORT_MODES.includes(mode as ImportMode)) {
      return NextResponse.json(
        { error: 'Modo inválido. Use "mesclar" ou "substituir".' },
        { status: 400 },
      );
    }

    let text: string;
    try {
      text = await readBackupText(request);
    } catch (error) {
      if (error instanceof BodyTooLargeError) {
        return NextResponse.json(
          { error: "O arquivo de backup passa do limite de 50 MB." },
          { status: 413 },
        );
      }
      return NextResponse.json(
        { error: "Não foi possível ler o arquivo enviado." },
        { status: 400 },
      );
    }

    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return NextResponse.json(
        { error: "O arquivo não é um JSON válido." },
        { status: 400 },
      );
    }

    if ((json as { format?: unknown } | null)?.format !== BACKUP_FORMAT) {
      return NextResponse.json(
        { error: "Este arquivo não é um backup do Integrazoo." },
        { status: 400 },
      );
    }

    const parsed = accountBackupSchema.safeParse(json);
    if (!parsed.success) {
      const details = parsed.error.issues
        .slice(0, MAX_REPORTED_ERRORS)
        .map((issue) => `${issue.path.join(".") || "(arquivo)"}: ${issue.message}`);
      return NextResponse.json(
        { error: "O arquivo de backup tem dados inválidos.", details },
        { status: 400 },
      );
    }

    const referenceErrors = validateBackupReferences(parsed.data.data);
    if (referenceErrors.length > 0) {
      return NextResponse.json(
        {
          error: "O arquivo de backup tem referências inconsistentes.",
          details: referenceErrors.slice(0, MAX_REPORTED_ERRORS),
        },
        { status: 400 },
      );
    }

    const summary = await importAccountBackup(userId, parsed.data, mode as ImportMode);
    return NextResponse.json({ summary }, { status: 200 });
  } catch (error) {
    console.error("Failed to import account backup:", error);
    return NextResponse.json(
      { error: "Falha ao importar o backup. Nenhum dado foi alterado." },
      { status: 500 },
    );
  }
}
