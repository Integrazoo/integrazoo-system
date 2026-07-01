import { NextResponse } from 'next/server';
import { db } from '@/db';
import { bovine, paddock } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { bovineZodSchema } from '@/lib/models/bovine';

const partialBovineSchema = bovineZodSchema.partial();

export async function GET(
  request: Request,
  context: { params: Promise<{ earTag: string }> }
) {
  try {
    const params = await context.params;
    const earTag = params.earTag;

    if (!earTag) {
      return NextResponse.json(
        { error: 'O brinco do bovino é obrigatório' },
        { status: 400 }
      );
    }

    const session = await auth.api.getSession({
      headers: await headers()
    })

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const result = await db
      .select()
      .from(bovine)
      .where(and(eq(bovine.earTag, earTag), eq(bovine.userId, session.user.id)))
      .limit(1);


    if (result.length === 0) {
      return NextResponse.json(
        { error: 'Bovino não encontrado' },
        { status: 404 }
      );
    }

    
    const foundBovine = result[0];

    return NextResponse.json(foundBovine, { status: 200 });

  } catch (error) {
    console.error("Falha ao buscar dados do bovino:", error);
    return NextResponse.json(
      { error: 'Erro interno do servidor ao buscar dados do bovino' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ earTag: string }> }
) {
  try {
    const params = await context.params;
    const earTag = params.earTag;

    if (!earTag) {
      return NextResponse.json(
        { error: 'O brinco do bovino é obrigatório' },
        { status: 400 }
      );
    }

    const body = await request.json();

    const session = await auth.api.getSession({
      headers: await headers()
    })

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const validationResult = partialBovineSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: 'Invalid input',
          details: validationResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const validatedData = validationResult.data;
    const { dateOfBirth, acquisitionDate, acquisitionCost, breeding, ...restOfData } = validatedData;
    const dataToUpdate = {
      ...restOfData,
      // Zod field is `breeding`; DB column is `reproduction` — map explicitly
      // (mirrors src/app/api/bovinos/import/route.ts) or the value is dropped.
      // undefined => leave unchanged on a partial update.
      reproduction: breeding === undefined ? undefined : breeding,
      dateOfBirth: dateOfBirth ? dateOfBirth.toISOString().split('T')[0] : undefined,
      // date column wants a string YYYY-MM-DD, mirror dateOfBirth handling
      acquisitionDate: acquisitionDate ? acquisitionDate.toISOString().split('T')[0] : undefined,
      // numeric column wants a string|null (neon-http). undefined => leave unchanged.
      acquisitionCost:
        acquisitionCost === undefined ? undefined : acquisitionCost === null ? null : String(acquisitionCost),
    };

    //Check if has data in ther req to update
    if (Object.keys(validatedData).length === 0) {
      return NextResponse.json({ message: 'Nenhum dado fornecido para atualização.' }, { status: 400 });
    }

    // Paddock reassignment must reference a paddock the session user owns. The
    // FK bovine.currentPaddockId -> paddock.id is NOT userId-scoped, so without
    // this guard a user could PATCH their animal onto a foreign paddock id.
    if (restOfData.currentPaddockId != null) {
      const ownedPaddock = await db
        .select({ id: paddock.id })
        .from(paddock)
        .where(and(eq(paddock.id, restOfData.currentPaddockId), eq(paddock.userId, session.user.id)))
        .limit(1);
      if (ownedPaddock.length === 0) {
        return NextResponse.json(
          { error: 'Piquete não encontrado ou não pertence a você.' },
          { status: 404 },
        );
      }
    }

    const result = await db
      .select()
      .from(bovine)
      .where(and(eq(bovine.earTag, earTag), eq(bovine.userId, session.user.id)))
      .limit(1);


    if (result.length === 0) {
      return NextResponse.json({ message: `Bovino com brinco ${earTag} não encontrado.` }, { status: 404 });
    }

    const updatedBovineResult = await db
      .update(bovine)
      .set(dataToUpdate)
      .where(and(
        eq(bovine.earTag, earTag),
        eq(bovine.userId, session.user.id)
      ))
      .returning()

    if (updatedBovineResult.length === 0) {
      return NextResponse.json({ message: `Bovino não encontrado ou não autorizado a editar.` }, { status: 404 });
    }

    return NextResponse.json(updatedBovineResult[0], { status: 200 });

  } catch (error) {
    console.error("Falha ao buscar dados do bovino:", error);
    return NextResponse.json(
      { error: 'Erro interno do servidor ao buscar dados do bovino' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ earTag: string }> }
) {
  try {
    const params = await context.params;
    const earTag = params.earTag;

    if (!earTag) {
      return NextResponse.json({ error: 'O brinco do bovino é obrigatório' }, { status: 400 });
    }

    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const result = await db
      .select()
      .from(bovine)
      .where(and(eq(bovine.earTag, earTag), eq(bovine.userId, session.user.id)))
      .limit(1);

    if (result.length === 0) {
      return NextResponse.json({ error: 'Bovino não encontrado' }, { status: 404 });
    }

    await db.delete(bovine).where(and(eq(bovine.earTag, earTag), eq(bovine.userId, session.user.id)));

    return NextResponse.json({ message: 'Bovino deletado com sucesso' }, { status: 200 });
  } catch (error) {
    console.error('Falha ao deletar bovino:', error);
    return NextResponse.json({ error: 'Erro interno do servidor ao deletar bovino' }, { status: 500 });
  }
}