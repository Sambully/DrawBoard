import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import Dashboard from "@/components/Dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();

  const projects = await prisma.project.findMany({
    where: { userId: user.id },
    orderBy: { editedAt: "desc" },
    select: { id: true, name: true, editedAt: true, elements: true },
  });

  return (
    <Dashboard
      email={user.email}
      initialProjects={projects.map((p) => ({
        id: p.id,
        name: p.name,
        editedAt: p.editedAt.toISOString(),
        shapeCount: Array.isArray(p.elements) ? p.elements.length : 0,
      }))}
    />
  );
}
