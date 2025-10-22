import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db'; 
import { bovine } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';


export async function GET(
  request: NextRequest,
  context: { params: Promise<{ earTag: string }> }
) {
  try {
    const params = await context.params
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
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const result = await db
      .select({ earTag: bovine.earTag }) 
      .from(bovine)
      .where(and(eq(bovine.earTag, earTag), eq(bovine.userId, session.user.id)))
      .limit(1);


    const isAvailable = result.length === 0;

    return NextResponse.json({ disponivel: isAvailable }, { status: 200 });

  } catch (error) {
    console.error("Falha ao verificar disponibilidade do brinco:", error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}