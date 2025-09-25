import { NextResponse } from 'next/server';
import { db } from '@/db';
import { bovine, weighing } from '@/db/schema';
import { eq, and, asc } from 'drizzle-orm'; // NOVO: Importa `asc` para ordenação
import { weighingZodSchema } from '@/lib/validators';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';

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
    });

    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const result = await db
      .select()
      .from(weighing)
      .where(and(eq(weighing.bovineEarTag, earTag), eq(weighing.bovineUserId, session.user.id)))
      .orderBy(asc(weighing.date)); // NOVO: Ordena os resultados pela data

    // É uma boa prática retornar um array vazio com status 200 se nada for encontrado.
    // O front-end pode facilmente lidar com um array vazio.
    return NextResponse.json(result, { status: 200 });

  } catch (error) {
    console.error("Falha ao buscar pesagens do bovino:", error);
    return NextResponse.json(
      { error: 'Erro interno do servidor ao buscar pesagens do bovino' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ earTag: string }> }
) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }
    
    const params = await context.params;
    const earTag = params.earTag;

    if (!earTag) {
      return NextResponse.json(
        { error: 'O brinco do bovino é obrigatório' },
        { status: 400 }
      );
    }
    
    // NOVO: Verifica se o bovino existe e pertence ao usuário antes de continuar
    const existingBovine = await db
      .select({ earTag: bovine.earTag })
      .from(bovine)
      .where(and(eq(bovine.earTag, earTag), eq(bovine.userId, session.user.id)))
      .limit(1);

    if (existingBovine.length === 0) {
        return NextResponse.json({ error: 'Bovino não encontrado' }, { status: 404 });
    }
    // FIM DA NOVA VERIFICAÇÃO

    const body = await request.json();
    const validatedWeighingResult = weighingZodSchema.safeParse(body);

    if (!validatedWeighingResult.success) {
      return NextResponse.json(
        {
          error: "Dados inválidos",
          details: validatedWeighingResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }
    
    const validatedWeighing = validatedWeighingResult.data;

    const dataToInsert = {
      date: validatedWeighing.date,
      weightKG: validatedWeighing.weightKG as number, // O schema Zod já garante que é um número
      bovineEarTag: earTag, 
      bovineUserId: session.user.id, // ID sempre vem da sessão (seguro)
    };

    const newWeighing = await db
      .insert(weighing)
      .values(dataToInsert)
      .returning();

    return NextResponse.json(newWeighing[0], { status: 201 });

  } catch (error) {
    console.error("Falha ao criar pesagem:", error);
    return NextResponse.json(
      { error: 'Erro interno do servidor ao criar pesagem' },
      { status: 500 }
    );
  }
}