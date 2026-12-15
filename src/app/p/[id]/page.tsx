import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { rowsToFiles } from "@/lib/scene";
import EditorLoader from "@/components/EditorLoader";

export const dynamic = "force-dynamic";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();

  // Everything the editor needs is fetched here, on the server, so the canvas
  // renders with its scene already in hand: no request waterfall, no flash.
  const [project, projects, shares] = await Promise.all([
    prisma.project.findFirst({
      where: { id, userId: user.id },
      include: { files: { select: { fileId: true, dataURL: true, mimeType: true } } },
    }),
    prisma.project.findMany({
      where: { userId: user.id },
      orderBy: { editedAt: "desc" },
      select: { id: true, name: true },
    }),
    prisma.share.findMany({
      where: { projectId: id },
      orderBy: { createdAt: "desc" },
      select: { token: true, createdAt: true },
    }),
  ]);

  if (!project) notFound();

  return (
    <EditorLoader
      scene={{
        id: project.id,
        name: project.name,
        elements: (project.elements ?? []) as unknown[],
        appState: (project.appState ?? {}) as Record<string, unknown>,
        files: rowsToFiles(project.files),
      }}
      projects={projects}
      shares={shares.map((s) => ({ token: s.token, createdAt: s.createdAt.toISOString() }))}
    />
  );
}
