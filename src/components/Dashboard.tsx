"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import NewProjectDialog from "./NewProjectDialog";
import { relativeTime } from "@/lib/time";
import type { ProjectCard } from "@/lib/types";

export default function Dashboard({
  email,
  initialProjects,
}: {
  email: string;
  initialProjects: ProjectCard[];
}) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const create = async (name: string) => {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) return setDialogOpen(false);
    const project = await res.json();
    router.push(`/p/${project.id}`);
  };

  const rename = async (id: string, current: string) => {
    const next = window.prompt("Rename project", current)?.trim();
    setMenuFor(null);
    if (!next || next === current) return;
    setProjects((p) => p.map((x) => (x.id === id ? { ...x, name: next } : x)));
    await fetch(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: next }),
    });
  };

  const remove = async (id: string, name: string) => {
    setMenuFor(null);
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setProjects((p) => p.filter((x) => x.id !== id));
    await fetch(`/api/projects/${id}`, { method: "DELETE" });
  };

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-dvh overflow-y-auto bg-neutral-950">
      <header className="sticky top-0 z-10 border-b border-neutral-800 bg-neutral-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <span className="text-sm font-semibold text-neutral-100">Drawboard</span>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-neutral-500 sm:inline">{email}</span>
            <button
              onClick={signOut}
              className="rounded-lg border border-neutral-800 px-3 py-1.5 text-xs text-neutral-300 hover:border-neutral-600 hover:bg-neutral-900"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h1 className="text-lg font-semibold text-neutral-100">Your projects</h1>
            <p className="mt-0.5 text-xs text-neutral-500">
              {projects.length} {projects.length === 1 ? "board" : "boards"}
            </p>
          </div>
          <button
            onClick={() => setDialogOpen(true)}
            className="rounded-lg bg-neutral-100 px-4 py-2 text-xs font-medium text-neutral-900 hover:bg-white"
          >
            + New project
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-800 py-20 text-center">
            <p className="text-sm text-neutral-400">No boards yet.</p>
            <button
              onClick={() => setDialogOpen(true)}
              className="mt-3 text-xs text-neutral-300 underline underline-offset-4 hover:text-neutral-100"
            >
              Create your first one
            </button>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <li key={p.id} className="relative">
                <button
                  onClick={() => router.push(`/p/${p.id}`)}
                  className="group block w-full rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-left transition hover:border-neutral-600 hover:bg-neutral-800/60"
                >
                  <div className="mb-8 flex h-20 items-center justify-center rounded-lg border border-neutral-800 bg-neutral-950 text-[11px] text-neutral-600">
                    {p.shapeCount === 0
                      ? "Empty board"
                      : `${p.shapeCount} ${p.shapeCount === 1 ? "shape" : "shapes"}`}
                  </div>
                  <p className="truncate pr-6 text-sm font-medium text-neutral-100">{p.name}</p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Edited {relativeTime(p.editedAt)}
                  </p>
                </button>

                <button
                  onClick={() => setMenuFor(menuFor === p.id ? null : p.id)}
                  aria-label="Project options"
                  className="absolute right-3 bottom-4 rounded px-2 py-1 text-neutral-500 hover:bg-neutral-700 hover:text-neutral-200"
                >
                  &#8943;
                </button>

                {menuFor === p.id && (
                  <div className="absolute right-3 bottom-12 z-20 w-32 overflow-hidden rounded-lg border border-neutral-700 bg-neutral-900 shadow-xl">
                    <button
                      onClick={() => rename(p.id, p.name)}
                      className="block w-full px-3 py-2 text-left text-xs text-neutral-300 hover:bg-neutral-800"
                    >
                      Rename
                    </button>
                    <button
                      onClick={() => remove(p.id, p.name)}
                      className="block w-full px-3 py-2 text-left text-xs text-red-400 hover:bg-neutral-800"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>

      {dialogOpen && (
        <NewProjectDialog onCancel={() => setDialogOpen(false)} onCreate={create} />
      )}
    </div>
  );
}
