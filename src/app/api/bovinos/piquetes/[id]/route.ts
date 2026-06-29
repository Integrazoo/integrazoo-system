import { NextResponse } from 'next/server';
import { db } from '@/db';
import { paddock, bovine } from '@/db/schema';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { eq, and, count } from 'drizzle-orm';
import { paddockZodSchema } from '@/lib/models/paddock';

// GET — paddock metadata + the live animals currently in it.
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }
    const userId = session.user.id;

    const found = await db
      .select()
      .from(paddock)
      .where(and(eq(paddock.id, id), eq(paddock.userId, userId)))
      .limit(1);

    if (found.length === 0) {
      return NextResponse.json({ error: 'Piquete não encontrado' }, { status: 404 });
    }

    const animals = await db
      .select()
      .from(bovine)
      .where(
        and(
          eq(bovine.userId, userId),
          eq(bovine.currentPaddockId, id),
          eq(bovine.status, 'ativo'),
        ),
      );

    const p = found[0];
    return NextResponse.json(
      {
        paddock: {
          ...p,
          areaHectares: p.areaHectares != null ? Number(p.areaHectares) : null,
        },
        animals,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error('Falha ao buscar piquete:', error);
    return NextResponse.json({ error: 'Erro interno ao buscar piquete' }, { status: 500 });
  }
}

// PUT — edit paddock metadata. Unique name per rancher -> 409 on duplicate.
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }
    const userId = session.user.id;

    const body = await request.json();
    const parsed = paddockZodSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const existing = await db
      .select({ id: paddock.id })
      .from(paddock)
      .where(and(eq(paddock.id, id), eq(paddock.userId, userId)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: 'Piquete não encontrado' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
    if (parsed.data.areaHectares !== undefined) {
      updateData.areaHectares =
        parsed.data.areaHectares != null ? String(parsed.data.areaHectares) : null;
    }
    if (parsed.data.forageType !== undefined) updateData.forageType = parsed.data.forageType ?? null;
    if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes ?? null;
    if (parsed.data.active !== undefined) updateData.active = parsed.data.active;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'Nenhum dado para atualizar.' }, { status: 400 });
    }

    try {
      const updated = await db
        .update(paddock)
        .set(updateData)
        .where(and(eq(paddock.id, id), eq(paddock.userId, userId)))
        .returning();

      return NextResponse.json({ paddock: updated[0] }, { status: 200 });
    } catch (err) {
      // Unique (userId, name) violation on rename.
      if (err && typeof err === 'object' && 'code' in err && (err as { code?: string }).code === '23505') {
        return NextResponse.json({ error: 'Já existe um piquete com este nome.' }, { status: 409 });
      }
      throw err;
    }
  } catch (error) {
    console.error('Falha ao atualizar piquete:', error);
    return NextResponse.json({ error: 'Erro interno ao atualizar piquete' }, { status: 500 });
  }
}

// DELETE — 409 if the paddock still holds live animals (force reassignment).
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }
    const userId = session.user.id;

    const existing = await db
      .select({ id: paddock.id })
      .from(paddock)
      .where(and(eq(paddock.id, id), eq(paddock.userId, userId)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: 'Piquete não encontrado' }, { status: 404 });
    }

    const headResult = await db
      .select({ value: count() })
      .from(bovine)
      .where(
        and(
          eq(bovine.userId, userId),
          eq(bovine.currentPaddockId, id),
          eq(bovine.status, 'ativo'),
        ),
      );

    const headCount = headResult[0]?.value ?? 0;
    if (headCount > 0) {
      return NextResponse.json(
        {
          error: `Não é possível excluir: ${headCount} animal${headCount > 1 ? 'is' : ''} ainda ${headCount > 1 ? 'estão' : 'está'} neste piquete. Mova-os primeiro.`,
          headCount,
        },
        { status: 409 },
      );
    }

    await db.delete(paddock).where(and(eq(paddock.id, id), eq(paddock.userId, userId)));

    return NextResponse.json({ message: 'Piquete excluído com sucesso.' }, { status: 200 });
  } catch (error) {
    console.error('Falha ao excluir piquete:', error);
    return NextResponse.json({ error: 'Erro interno ao excluir piquete' }, { status: 500 });
  }
}
