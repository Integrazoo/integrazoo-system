import { NextResponse, NextRequest } from "next/server";
import { headers } from "next/headers";
import { db } from "@/db";
import { bovine, bovineStatusEnum, bovineSexEnum } from "@/db/schema";
import { auth, isAdmin } from "@/lib/auth";
import { eq, and, or, ilike, desc, type SQL } from "drizzle-orm";

type BovineSex = (typeof bovineSexEnum.enumValues)[number];
type BovineStatus = (typeof bovineStatusEnum.enumValues)[number];
type BovineClassification = "bezerro" | "novilha" | "vaca";

const BOVINE_CLASSIFICATIONS: Record<
  BovineClassification,
  { minMonths: number; maxMonths: number | null }
> = {
  bezerro: { minMonths: 0, maxMonths: 18 },
  novilha: { minMonths: 18, maxMonths: 36 },
  vaca: { minMonths: 36, maxMonths: null },
};

function calculateAgeInMonths(
  dateOfBirth: Date | string | null | undefined
): number | null {
  if (!dateOfBirth) return null;
  const birthDate =
    typeof dateOfBirth === "string" ? new Date(dateOfBirth) : dateOfBirth;
  const today = new Date();
  let months =
    (today.getFullYear() - birthDate.getFullYear()) * 12 +
    (today.getMonth() - birthDate.getMonth());
  return months >= 0 ? months : null;
}

function matchesClassification(
  ageInMonths: number | null,
  classification: BovineClassification
): boolean {
  if (ageInMonths === null) return false;
  const { minMonths, maxMonths } = BOVINE_CLASSIFICATIONS[classification];
  if (ageInMonths < minMonths) return false;
  if (maxMonths !== null && ageInMonths >= maxMonths) return false;
  return true;
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isAdmin(session)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const searchParams = request.nextUrl.searchParams;
    const targetUserId = searchParams.get("userId");

    if (!targetUserId) {
      return NextResponse.json(
        { error: "userId query param is required" },
        { status: 400 }
      );
    }

    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(
      Math.max(1, parseInt(searchParams.get("limit") || "10", 10) || 10),
      100
    );
    const offset = (page - 1) * limit;

    const search = searchParams.get("search");
    const status = searchParams.get("status");
    const sex = searchParams.get("sex");
    const classification = searchParams.get("classification")?.toLowerCase();

    if (
      status &&
      !bovineStatusEnum.enumValues.includes(status as BovineStatus)
    ) {
      return NextResponse.json(
        {
          error: `Invalid status. Must be one of: [${bovineStatusEnum.enumValues.join(", ")}]`,
        },
        { status: 400 }
      );
    }
    if (sex && !bovineSexEnum.enumValues.includes(sex as BovineSex)) {
      return NextResponse.json(
        {
          error: `Invalid sex. Must be one of: [${bovineSexEnum.enumValues.join(", ")}]`,
        },
        { status: 400 }
      );
    }
    if (
      classification &&
      !Object.keys(BOVINE_CLASSIFICATIONS).includes(classification)
    ) {
      return NextResponse.json(
        {
          error: `Invalid classification. Must be one of: [${Object.keys(BOVINE_CLASSIFICATIONS).join(", ")}]`,
        },
        { status: 400 }
      );
    }

    const conditions: SQL[] = [eq(bovine.userId, targetUserId)];

    if (search) {
      const searchCondition = or(
        ilike(bovine.earTag, `%${search}%`),
        ilike(bovine.name, `%${search}%`)
      );
      if (searchCondition) conditions.push(searchCondition);
    }
    if (status) conditions.push(eq(bovine.status, status as BovineStatus));
    if (sex) conditions.push(eq(bovine.sex, sex as BovineSex));

    const allData = await db
      .select()
      .from(bovine)
      .where(and(...conditions))
      .orderBy(desc(bovine.createdAt));

    let filteredData = allData;
    if (classification) {
      filteredData = allData.filter((b) => {
        const age = calculateAgeInMonths(b.dateOfBirth);
        return matchesClassification(age, classification as BovineClassification);
      });
    }

    const data = filteredData.slice(offset, offset + limit);
    const totalItems = filteredData.length;
    const totalPages = Math.ceil(totalItems / limit);

    return NextResponse.json({
      data,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems,
        perPage: limit,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Failed to fetch admin bovines:", error);
    return NextResponse.json(
      { error: "Failed to fetch bovines" },
      { status: 500 }
    );
  }
}
