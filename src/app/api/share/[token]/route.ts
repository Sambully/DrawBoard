import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rowsToFiles } from "@/lib/scene";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { token } = await params;
  const share = await prisma.share.findUnique({ where: { token } });
  if (!share) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // File ids are content hashes and rows are never mutated, so pulling images
  // from the parent project still yields exactly what the snapshot referenced.
  const files = await prisma.projectFile.findMany({
    where: { projectId: share.projectId },
    select: { fileId: true, dataURL: true, mimeType: true },
  });

  return NextResponse.json({
    name: share.name,
    elements: share.elements,
    appState: share.appState,
    files: rowsToFiles(files),
    createdAt: share.createdAt,
  });
}
