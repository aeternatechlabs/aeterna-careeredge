import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { CAREER_ROLES_CATALOG } from "@/lib/role-fit/catalog";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json().catch(() => null)) as {
      roleSlug?: string;
      fitScore?: number;
    } | null;

    if (!body?.roleSlug) {
      return NextResponse.json({ error: "roleSlug is required" }, { status: 400 });
    }

    const role = CAREER_ROLES_CATALOG.find((r) => r.slug === body.roleSlug);
    if (!role) {
      return NextResponse.json({ error: "Role not found" }, { status: 404 });
    }

    const existing = await db.userSavedRole.findFirst({
      where: { userId: session.userId, roleSlug: role.slug },
    });

    if (existing) {
      await db.userSavedRole.delete({ where: { id: existing.id } });
      return NextResponse.json({ saved: false, roleSlug: role.slug });
    }

    await db.userSavedRole.create({
      data: {
        userId: session.userId,
        roleSlug: role.slug,
        roleTitle: role.title,
        category: role.category,
        fitScore: typeof body.fitScore === "number" ? body.fitScore : null,
      },
    });

    return NextResponse.json({ saved: true, roleSlug: role.slug });
  } catch (error) {
    console.error("[RoleFit Saved POST]", error);
    return NextResponse.json({ error: "Failed to update saved role" }, { status: 500 });
  }
}
