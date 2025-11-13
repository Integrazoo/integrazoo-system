
import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db/index';
import { bovine, bovineStatusEnum, bovineSexEnum, weighing } from '@/db/schema';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { eq, count, and, or, ilike, desc } from 'drizzle-orm';
import { bovineZodSchema } from '@/lib/models/bovine';

type BovineSex = typeof bovineSexEnum.enumValues[number];
type BovineStatus = typeof bovineStatusEnum.enumValues[number]; 

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const offset = (page - 1) * limit;

    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const sex = searchParams.get('sex');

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

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(bovine)
        .where(whereClause)
        .orderBy(desc(bovine.createdAt))
        .limit(limit)
        .offset(offset),
      
      db
        .select({ value: count() })
        .from(bovine)
        .where(whereClause),
    ]);
    
    const totalItems = totalResult[0].value;
    const totalPages = Math.ceil(totalItems / limit);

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
        
        const { dateOfBirth, ...restOfData } = validatedData;
        
        const dataToInsert = {
            ...restOfData,
            userId: session.user.id,
            dateOfBirth: dateOfBirth ? dateOfBirth.toISOString().split('T')[0] : undefined,
        };
        
        
        const newBovines = await db
        .insert(bovine)
        .values(dataToInsert) 
        .returning();
        
        const newBovine = newBovines[0];

        // Create weighing entry if birth weight and date are provided
        if (validatedData.weightInBirthKG && validatedData.dateOfBirth) {
            await db.insert(weighing).values({
                date: new Date(validatedData.dateOfBirth),
                weightKG: validatedData.weightInBirthKG,
                bovineEarTag: newBovine.earTag,
                bovineUserId: session.user.id,
            });
        }

        return NextResponse.json({newBovine}, {status: 200});
    } catch (error) {
        console.error('Error creating bovine:', error);
        return NextResponse.json({ error: 'Failed to create bovine' }, { status: 500 });
    }
}