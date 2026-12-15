import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import type { Prisma } from "@/generated/prisma/client";
import { sanitizeAppState, filesToRows, rowsToFiles } from "@/lib/scene";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Resolves the project only if it belongs to the signed-in user. */
async function ownedProjectId(id: string) {
  const user = await getCurrentUser();
  if (!user) return null;
  const project = await prisma.project.findFirst({
    where: { id, userId: user.id },
    select: { id: true },
  });
  return project?.id ?? null;
}

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!(await ownedProjectId(id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const project = await prisma.project.findUnique({
    where: { id },
    include: { files: { select: { fileId: true, dataURL: true, mimeType: true } } },
  });
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const shares = await prisma.share.findMany({
    where: { projectId: id },
    orderBy: { createdAt: "desc" },
    select: { token: true, createdAt: true },
  });

  return NextResponse.json({
    id: project.id,
    name: project.name,
    elements: project.elements,
    appState: project.appState,
    files: rowsToFiles(project.files),
    shares,
  });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!(await ownedProjectId(id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    elements?: unknown[];
    appState?: Record<string, unknown>;
    files?: Record<string, unknown>;
  };

  const data: Prisma.ProjectUpdateInput = {};
  if (typeof body.name === "string") data.name = body.name.trim() || "Untitled";
  if (body.appState) data.appState = sanitizeAppState(body.appState) as Prisma.InputJsonValue;

  if (Array.isArray(body.elements)) {
    data.elements = body.elements as Prisma.InputJsonValue;
    // Only a change to the drawing counts as an edit for sidebar ordering.
    // Renames and theme tweaks deliberately leave the order alone.
    data.editedAt = new Date();
  }

  // Images go to their own table, keyed by Excalidraw's content-hash file id,
  // so a save never rewrites them and duplicates collapse naturally.
  const rows = body.files ? filesToRows(body.files) : [];
  if (rows.length) {
    await prisma.$transaction(
      rows.map((f) =>
        prisma.projectFile.upsert({
          where: { projectId_fileId: { projectId: id, fileId: f.id } },
          create: { projectId: id, fileId: f.id, dataURL: f.dataURL, mimeType: f.mimeType },
          update: {},
        }),
      ),
    );
  }

  const updated = await prisma.project.update({
    where: { id },
    data,
    select: { id: true, name: true, editedAt: true },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!(await ownedProjectId(id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  await prisma.project.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
