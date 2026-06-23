import { NextResponse } from 'next/server';
import { db } from '@/db';
import { bovine } from '@/db/schema';
import { eq, and, or, ne } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';

/**
 * Genealogy links for a single bovine, scoped to the session user's herd.
 *
 * Returns:
 *  - `offspring`: animals in the herd whose father/mother ear tag equals THIS animal's ear tag
 *  - `parents.father` / `parents.mother`: whether the recorded parent ear tag matches an
 *    existing animal in the herd (so the UI can render a link instead of plain text)
 *
 * Auth: always filtered by session.user.id (composite ownership).
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ earTag: string }> },
) {
  try {
    const { earTag } = await context.params;

    if (!earTag) {
      return NextResponse.json(
        { error: 'O brinco do bovino é obrigatório' },
        { status: 400 },
      );
    }

    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.user.id;

    // Load this animal (to read its recorded parent ear tags).
    const self = await db
      .select({
        earTag: bovine.earTag,
        fatherEarTag: bovine.fatherEarTag,
        motherEarTag: bovine.motherEarTag,
      })
      .from(bovine)
      .where(and(eq(bovine.earTag, earTag), eq(bovine.userId, userId)))
      .limit(1);

    if (self.length === 0) {
      return NextResponse.json(
        { error: 'Bovino não encontrado' },
        { status: 404 },
      );
    }

    const { fatherEarTag, motherEarTag } = self[0];

    // Offspring: herd animals pointing to this animal as father or mother.
    const offspring = await db
      .select({
        earTag: bovine.earTag,
        name: bovine.name,
        sex: bovine.sex,
        breed: bovine.breed,
        status: bovine.status,
        fatherEarTag: bovine.fatherEarTag,
        motherEarTag: bovine.motherEarTag,
      })
      .from(bovine)
      .where(
        and(
          eq(bovine.userId, userId),
          ne(bovine.earTag, earTag),
          or(
            eq(bovine.fatherEarTag, earTag),
            eq(bovine.motherEarTag, earTag),
          ),
        ),
      );

    // Determine which recorded parent ear tags exist in the herd (for linking).
    const parentTags = [fatherEarTag, motherEarTag].filter(
      (t): t is string => !!t,
    );
    let existingParentTags = new Set<string>();
    if (parentTags.length > 0) {
      const found = await db
        .select({ earTag: bovine.earTag })
        .from(bovine)
        .where(
          and(
            eq(bovine.userId, userId),
            or(...parentTags.map((t) => eq(bovine.earTag, t))),
          ),
        );
      existingParentTags = new Set(found.map((r) => r.earTag));
    }

    return NextResponse.json(
      {
        offspring: offspring.map((o) => ({
          ...o,
          relation: o.fatherEarTag === earTag ? 'father' : 'mother',
        })),
        parents: {
          father:
            fatherEarTag && existingParentTags.has(fatherEarTag)
              ? { earTag: fatherEarTag, exists: true }
              : { earTag: fatherEarTag ?? null, exists: false },
          mother:
            motherEarTag && existingParentTags.has(motherEarTag)
              ? { earTag: motherEarTag, exists: true }
              : { earTag: motherEarTag ?? null, exists: false },
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error('Falha ao buscar genealogia do bovino:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor ao buscar genealogia' },
      { status: 500 },
    );
  }
}
