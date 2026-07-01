
import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db/index';
import { bovine, bovineStatusEnum, bovineSexEnum, weighing, paddock, bovinePaddockMovement } from '@/db/schema';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { eq, count, and, or, ilike, desc } from 'drizzle-orm';
import { bovineZodSchema } from '@/lib/models/bovine';

type BovineSex = typeof bovineSexEnum.enumValues[number];
type BovineStatus = typeof bovineStatusEnum.enumValues[number];
type BovineClassification = 'bezerro' | 'novilha' | 'vaca';

const BOVINE_CLASSIFICATIONS: Record<BovineClassification, { label: string; minMonths: number; maxMonths: number | null }> = {
  bezerro: { label: 'Bezerro', minMonths: 0, maxMonths: 18 },
  novilha: { label: 'Novilha', minMonths: 18, maxMonths: 36 },
  vaca: { label: 'Vaca', minMonths: 36, maxMonths: null },
};

/**
 * Calculate age in months between two dates
 */
function calculateAgeInMonths(dateOfBirth: Date | string | null | undefined): number | null {
  if (!dateOfBirth) return null;
  
  const birthDate = typeof dateOfBirth === 'string' ? new Date(dateOfBirth) : dateOfBirth;
  const today = new Date();
  
  let months = (today.getFullYear() - birthDate.getFullYear()) * 12;
  months += today.getMonth() - birthDate.getMonth();
  
  return months >= 0 ? months : null;
}

/**
 * Classify bovine by age in months
 */
function classifyBovineByAge(ageInMonths: number | null): BovineClassification | null {
  if (ageInMonths === null) return null;
  
  if (ageInMonths < 18) return 'bezerro';
  if (ageInMonths < 36) return 'novilha';
  return 'vaca';
}

/**
 * Check if bovine matches the requested classification
 */
function matchesClassification(ageInMonths: number | null, classification: BovineClassification): boolean {
  if (ageInMonths === null) return false;
  
  const config = BOVINE_CLASSIFICATIONS[classification];
  if (ageInMonths < config.minMonths) return false;
  if (config.maxMonths !== null && ageInMonths >= config.maxMonths) return false;
  
  return true;
} 

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(Math.max(1, parseInt(searchParams.get('limit') || '10', 10) || 10), 100);
    const offset = (page - 1) * limit;

    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const sex = searchParams.get('sex');
    const classification = searchParams.get('classification')?.toLowerCase();
    const paddockId = searchParams.get('paddockId');

    const minWeightParam = searchParams.get('minWeight');
    const maxWeightParam = searchParams.get('maxWeight');
    const minWeight =
      minWeightParam != null && minWeightParam !== '' ? Number(minWeightParam) : null;
    const maxWeight =
      maxWeightParam != null && maxWeightParam !== '' ? Number(maxWeightParam) : null;
    const hasWeightFilter =
      (minWeight != null && Number.isFinite(minWeight)) ||
      (maxWeight != null && Number.isFinite(maxWeight));

    const conditions = [];

    //Checks for user
    const session = await auth.api.getSession({
        headers: await headers() 
    })

    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }else{
      conditions.push(
        eq(
          bovine.userId,
          session.user.id
        )
      );
    }

    if (status && !bovineStatusEnum.enumValues.includes(status as BovineStatus)) {
      return NextResponse.json(
        { error: `Invalid status value. Must be one of: [${bovineStatusEnum.enumValues.join(', ')}]` },
        { status: 400 }
      );
    }
    if (sex && !bovineSexEnum.enumValues.includes(sex as BovineSex)) {
      return NextResponse.json(
        { error: `Invalid sex value. Must be one of: [${bovineSexEnum.enumValues.join(', ')}]` },
        { status: 400 }
      );
    }
    if (classification && !Object.keys(BOVINE_CLASSIFICATIONS).includes(classification)) {
      return NextResponse.json(
        { error: `Invalid classification value. Must be one of: [${Object.keys(BOVINE_CLASSIFICATIONS).join(', ')}]` },
        { status: 400 }
      );
    }

    if (search) {
      conditions.push(
        or(
          ilike(bovine.earTag, `%${search}%`),
          ilike(bovine.name, `%${search}%`)
        )
      );
    }


    if (status) {
      conditions.push(eq(bovine.status, status as BovineStatus));
    }


    if (sex) {
      conditions.push(eq(bovine.sex, sex as BovineSex));
    }

    // Scope the herd list (and the bulk-weighing modal that consumes it) to a
    // single paddock — this powers "weigh everyone in paddock X".
    if (paddockId) {
      conditions.push(eq(bovine.currentPaddockId, paddockId));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // A "derived" filter (classification by age, or weight range from the latest
    // weighing) cannot be expressed in the SQL WHERE, so those paths must load
    // the matching rows and filter/paginate in memory. When NO derived filter is
    // active we can let the database do the ordering + LIMIT/OFFSET and only
    // count the matching rows, instead of pulling the whole table into JS.
    const hasDerivedFilter = Boolean(classification) || hasWeightFilter;

    let data;
    let totalItems: number;

    if (!hasDerivedFilter) {
      // Fast path: page directly in SQL.
      const [countRow] = await db
        .select({ value: count() })
        .from(bovine)
        .where(whereClause);
      totalItems = countRow?.value ?? 0;

      data = await db
        .select()
        .from(bovine)
        .where(whereClause)
        .orderBy(desc(bovine.createdAt))
        .limit(limit)
        .offset(offset);
    } else {
      // Derived-filter path: in-memory filtering is unavoidable because the
      // predicate depends on computed age and/or the latest weighing row, so we
      // must load the full SQL-matched set before slicing for pagination.
      const allData = await db
        .select()
        .from(bovine)
        .where(whereClause)
        .orderBy(desc(bovine.createdAt));

      // Apply classification filter if provided
      let filteredData = allData;
      if (classification) {
        filteredData = filteredData.filter(b => {
          const ageInMonths = calculateAgeInMonths(b.dateOfBirth);
          return matchesClassification(ageInMonths, classification as BovineClassification);
        });
      }

      // Apply weight-range filter (based on each animal's most recent weighing).
      if (hasWeightFilter) {
        // Build a map of earTag -> latest weight for this user. Rows come ordered
        // by date desc, so the first weight seen per ear tag is the most recent.
        const weighingRows = await db
          .select({
            bovineEarTag: weighing.bovineEarTag,
            weightKG: weighing.weightKG,
            date: weighing.date,
          })
          .from(weighing)
          .where(eq(weighing.bovineUserId, session.user.id))
          .orderBy(desc(weighing.date));

        const latestWeight = new Map<string, number>();
        for (const row of weighingRows) {
          if (!latestWeight.has(row.bovineEarTag)) {
            latestWeight.set(row.bovineEarTag, Number(row.weightKG));
          }
        }

        filteredData = filteredData.filter(b => {
          const w = latestWeight.get(b.earTag);
          if (w == null) return false; // no weighing → excluded when a weight range is requested
          if (minWeight != null && Number.isFinite(minWeight) && w < minWeight) return false;
          if (maxWeight != null && Number.isFinite(maxWeight) && w > maxWeight) return false;
          return true;
        });
      }

      // Apply pagination to filtered data
      data = filteredData.slice(offset, offset + limit);
      totalItems = filteredData.length;
    }

    const totalPages = Math.ceil(totalItems / limit);

    // Aggregate unfiltered counts for stat pills
    const statsRows = await db
      .select({ status: bovine.status, sex: bovine.sex, count: count() })
      .from(bovine)
      .where(eq(bovine.userId, session.user.id))
      .groupBy(bovine.status, bovine.sex);

    const stats = { total: 0, ativo: 0, vendido: 0, morto: 0, finalizado: 0, femea: 0 };
    for (const row of statsRows) {
      const c = row.count;
      stats.total += c;
      if (row.status === 'ativo') stats.ativo += c;
      else if (row.status === 'vendido') stats.vendido += c;
      else if (row.status === 'morto') stats.morto += c;
      else if (row.status === 'finalizado') stats.finalizado += c;
      if (row.sex === 'fêmea') stats.femea += c;
    }

    const response = {
      data: data,
      pagination: {
        currentPage: page,
        totalPages: totalPages,
        totalItems: totalItems,
        perPage: limit,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
      stats,
    };

    return NextResponse.json(response, { status: 200 });

  } catch (error) {
    console.error("Failed to fetch bovines:", error);
    return NextResponse.json({ error: 'Failed to fetch bovines' }, { status: 500 });
  }
}




export async function POST(request: Request) {
    try {

        const session = await auth.api.getSession({
            headers: await headers() 
        })

        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }


        const body = await request.json();

        const validationResult = bovineZodSchema.safeParse(body);

        
        if (!validationResult.success) {
            return NextResponse.json(
                {
                    error: "Invalid input",
                    details: validationResult.error.flatten().fieldErrors,
                },
                { status: 400 } 
            );
        }
        
        const validatedData = validationResult.data;

        // Paddock assignment must reference a paddock the session user owns. The
        // FK bovine.currentPaddockId -> paddock.id is NOT userId-scoped, so the DB
        // would otherwise accept a foreign user's paddock id and corrupt
        // paddock-membership integrity across the userId boundary.
        if (validatedData.currentPaddockId != null) {
            const ownedPaddock = await db
                .select({ id: paddock.id })
                .from(paddock)
                .where(and(eq(paddock.id, validatedData.currentPaddockId), eq(paddock.userId, session.user.id)))
                .limit(1);
            if (ownedPaddock.length === 0) {
                return NextResponse.json(
                    { error: 'Piquete não encontrado ou não pertence a você.' },
                    { status: 404 },
                );
            }
        }

        const { dateOfBirth, acquisitionDate, acquisitionCost, breeding, id: providedId, ...restOfData } = validatedData;

        // Logical request id used to derive a deterministic birth-weighing id so a
        // partial offline replay re-inserts the same child row idempotently.
        const bovineId = providedId ?? crypto.randomUUID();

        const dataToInsert = {
            ...restOfData,
            userId: session.user.id,
            // Zod field is `breeding`; DB column is `reproduction` — map explicitly
            // (mirrors src/app/api/bovinos/import/route.ts) or the value is dropped.
            reproduction: breeding ?? null,
            dateOfBirth: dateOfBirth ? dateOfBirth.toISOString().split('T')[0] : undefined,
            // numeric/date columns: stamp acquisition fields. date col wants a
            // YYYY-MM-DD string; numeric col (neon-http) wants a string|null.
            acquisitionDate: acquisitionDate ? acquisitionDate.toISOString().split('T')[0] : undefined,
            acquisitionCost: acquisitionCost != null ? String(acquisitionCost) : undefined,
        };


        // Idempotency: the composite PK is (earTag, userId). The RETURNING clause
        // is the authoritative signal of whether THIS request inserted the row:
        // a non-empty array means we created it; an EMPTY array means the row
        // already existed (conflict) and the insert was a no-op.
        const insertedBovines = await db
            .insert(bovine)
            .values(dataToInsert)
            .onConflictDoNothing({ target: [bovine.earTag, bovine.userId] })
            .returning();

        // A pre-existing ear tag must NOT be silently overwritten, nor have a
        // phantom birth-weighing grafted onto it. The empty returning array is a
        // deterministic conflict signal — return 409 so the client can park it.
        if (insertedBovines.length === 0) {
            return NextResponse.json(
                { error: 'Já existe um animal com este brinco.' },
                { status: 409 }
            );
        }

        const newBovine = insertedBovines[0];

        // Create weighing entry if birth weight and date are provided. Only runs
        // when the bovine was actually created by this request. Uses a
        // DETERMINISTIC id derived from the logical bovine id so a partial replay
        // re-inserts the same birth weighing idempotently rather than duplicating.
        if (validatedData.weightInBirthKG != null && validatedData.dateOfBirth) {
            await db.insert(weighing).values({
                id: `${bovineId}:birth`,
                date: new Date(validatedData.dateOfBirth),
                weightKG: validatedData.weightInBirthKG,
                bovineEarTag: newBovine.earTag,
                bovineUserId: session.user.id,
            }).onConflictDoNothing({ target: weighing.id });
        }

        return NextResponse.json({newBovine}, {status: 200});
    } catch (error) {
        console.error('Error creating bovine:', error);
        return NextResponse.json({ error: 'Failed to create bovine' }, { status: 500 });
    }
}