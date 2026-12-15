"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import NewProjectDialog from "./NewProjectDialog";
import type { ProjectRow } from "@/lib/types";

export default function ProjectSidebar({
  activeId,
  initialProjects,
  onSelect,
  busy,
}: {
  activeId: string;
  initialProjects: ProjectRow[];
  onSelect: (id: string) => void;
  busy: boolean;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectRow[]>(initialProjects);
  const [collapsed, setCollapsed] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const create = async (name: string) => {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setDialogOpen(false);
    if (!res.ok) return;
    const project: ProjectRow = await res.json();
    // A brand-new board genuinely is the most recent, so the top is correct.
    setProjects((p) => [project, ...p]);
    onSelect(project.id);
  };

  const commitRename = async (id: string) => {
    const next = draft.trim() || "Untitled";
    setRenamingId(null);
    setProjects((p) => p.map((x) => (x.id === id ? { ...x, name: next } : x)));
    await fetch(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: next }),
    });
  };

  const remove = async (id: string, label: string) => {
    if (!confirm(`Delete "${label}"? This cannot be undone.`)) return;
    await fetch(`/api/projects/${id}`, { method: "DELETE" });
    const remaining = projects.filter((p) => p.id !== id);
    setProjects(remaining);
    if (id === activeId) {
      if (remaining.length) onSelect(remaining[0].id);
      else router.push("/dashboard");
    }
  };

  if (collapsed) {
    return (
      <div className="flex w-12 shrink-0 flex-col items-center gap-2 border-r border-neutral-800 bg-neutral-900 py-3">
        <button
          onClick={() => setCollapsed(false)}
          title="Show projects"
          className="rounded p-2 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100"
        >
          &#9776;
        </button>
        <button
          onClick={() => setDialogOpen(true)}
          title="New project"
          className="rounded p-2 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100"
        >
          +
        </button>
        {dialogOpen && (
          <NewProjectDialog onCancel={() => setDialogOpen(false)} onCreate={create} />
        )}
      </div>
    );
  }

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-neutral-800 bg-neutral-900">
      <div className="flex items-center justify-between border-b border-neutral-800 px-3 py-3">
        <Link
          href="/dashboard"
          className="text-sm font-semibold text-neutral-200 hover:text-white"
          title="Back to dashboard"
        >
          Drawboard
        </Link>
        <button
          onClick={() => setCollapsed(true)}
          title="Hide sidebar"
          className="rounded px-2 py-1 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-200"
        >
          &#10216;
        </button>
      </div>

      <button
        onClick={() => setDialogOpen(true)}
        className="mx-3 mt-3 rounded-md border border-neutral-700 px-3 py-2 text-sm text-neutral-200 hover:border-neutral-500 hover:bg-neutral-800"
      >
        + New project
      </button>

      <nav className={`mt-3 flex-1 overflow-y-auto px-2 pb-3 ${busy ? "opacity-60" : ""}`}>
        {projects.length === 0 && (
          <p className="px-2 py-4 text-xs text-neutral-500">No projects yet.</p>
        )}
        {projects.map((p) => {
          const active = p.id === activeId;
          return (
            <div
              key={p.id}
              className={`group mb-1 flex items-center gap-1 rounded-md px-2 py-2 text-sm ${
                active
                  ? "bg-neutral-800 text-neutral-100"
                  : "text-neutral-400 hover:bg-neutral-800/60"
              }`}
            >
              {renamingId === p.id ? (
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => commitRename(p.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitRename(p.id);
                    if (e.key === "Escape") setRenamingId(null);
                  }}
                  className="w-full rounded bg-neutral-950 px-1 py-0.5 text-sm text-neutral-100 outline-none ring-1 ring-neutral-600"
                />
              ) : (
                <>
                  <button
                    onClick={() => onSelect(p.id)}
                    onDoubleClick={() => {
                      setRenamingId(p.id);
                      setDraft(p.name);
                    }}
                    className="min-w-0 flex-1 truncate text-left"
                    title={p.name}
                  >
                    {p.name}
                  </button>
                  <button
                    onClick={() => {
                      setRenamingId(p.id);
                      setDraft(p.name);
                    }}
                    title="Rename"
                    className="hidden rounded px-1 text-neutral-500 hover:text-neutral-200 group-hover:block"
                  >
                    &#9998;
                  </button>
                  <button
                    onClick={() => remove(p.id, p.name)}
                    title="Delete"
                    className="hidden rounded px-1 text-neutral-500 hover:text-red-400 group-hover:block"
                  >
                    &#10005;
                  </button>
                </>
              )}
            </div>
          );
        })}
      </nav>

      {dialogOpen && (
        <NewProjectDialog onCancel={() => setDialogOpen(false)} onCreate={create} />
      )}
    </aside>
  );
}
