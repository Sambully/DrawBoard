import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import type { Prisma } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Resolves the project only if it belongs to the signed-in user. */
async function ownsProject(id: string) {
  const user = await getCurrentUser();
  if (!user) return false;
  return Boolean(
    await prisma.project.findFirst({ where: { id, userId: user.id }, select: { id: true } }),
  );
}

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!(await ownsProject(id))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const shares = await prisma.share.findMany({
    where: { projectId: id },
    orderBy: { createdAt: "desc" },
    select: { token: true, name: true, createdAt: true },
  });
  return NextResponse.json(shares);
}

/**
 * Creates a FROZEN snapshot. We copy elements/appState as they are right now,
 * so later edits to the project never alter an already-shared link.
 */
export async function POST(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!(await ownsProject(id))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const share = await prisma.share.create({
    data: {
      token: randomBytes(12).toString("base64url"),
      projectId: id,
      name: project.name,
      elements: project.elements as Prisma.InputJsonValue,
      appState: project.appState as Prisma.InputJsonValue,
    },
    select: { token: true, name: true, createdAt: true },
  });
  return NextResponse.json(share, { status: 201 });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!(await ownsProject(id))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const token = new URL(req.url).searchParams.get("token");
  if (!token) return NextResponse.json({ error: "token required" }, { status: 400 });
  await prisma.share.deleteMany({ where: { projectId: id, token } });
  return NextResponse.json({ ok: true });
}
