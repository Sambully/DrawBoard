import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import type { Prisma } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const projects = await prisma.project.findMany({
    where: { userId: user.id },
    orderBy: { editedAt: "desc" },
    select: { id: true, name: true, editedAt: true },
  });
  return NextResponse.json(projects);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { name?: string };
  const project = await prisma.project.create({
    data: {
      userId: user.id,
      name: body.name?.trim() || "Untitled",
      elements: [] as unknown as Prisma.InputJsonValue,
      appState: {} as unknown as Prisma.InputJsonValue,
    },
    select: { id: true, name: true, editedAt: true },
  });
  return NextResponse.json(project, { status: 201 });
}
