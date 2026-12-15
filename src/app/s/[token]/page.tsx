import { prisma } from "@/lib/prisma";
import { rowsToFiles } from "@/lib/scene";
import ShareLoader from "@/components/ShareLoader";

export const dynamic = "force-dynamic";

export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const share = await prisma.share.findUnique({ where: { token } });

  if (!share) {
    return (
      <div className="flex h-dvh items-center justify-center bg-neutral-950 text-neutral-400">
        This link is no longer available.
      </div>
    );
  }

  // File ids are content hashes and rows are never mutated, so reading images
  // from the parent project still yields exactly what this snapshot referenced.
  const files = await prisma.projectFile.findMany({
    where: { projectId: share.projectId },
    select: { fileId: true, dataURL: true, mimeType: true },
  });

  return (
    <ShareLoader
      snapshot={{
        name: share.name,
        elements: (share.elements ?? []) as unknown[],
        appState: (share.appState ?? {}) as Record<string, unknown>,
        files: rowsToFiles(files),
        createdAt: share.createdAt.toISOString(),
      }}
    />
  );
}
