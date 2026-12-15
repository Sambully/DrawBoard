"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Excalidraw,
  MainMenu,
  exportToBlob,
  getSceneVersion,
} from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import ProjectSidebar from "./ProjectSidebar";
import ToolsPanel from "./ToolsPanel";
import type { ProjectRow, SaveState, Scene, SceneElement, ShareRow } from "@/lib/types";

// The imperative API's own type pulls in internal App types that aren't
// exported; we only call a handful of documented methods on it.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ExcalidrawAPI = any;

const SAVE_DEBOUNCE_MS = 1000;
const VIEW_SAVE_DEBOUNCE_MS = 4000;

export default function Editor({
  scene,
  projects,
  shares,
}: {
  scene: Scene;
  projects: ProjectRow[];
  shares: ShareRow[];
}) {
  const router = useRouter();
  const [api, setApi] = useState<ExcalidrawAPI | null>(null);
  const [activeId, setActiveId] = useState(scene.id);
  const [name, setName] = useState(scene.name);
  const [shareList, setShareList] = useState(shares);
  const [saving, setSaving] = useState<SaveState>("idle");
  const [switching, setSwitching] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(
    scene.appState?.theme === "light" ? "light" : "dark",
  );

  const activeIdRef = useRef(scene.id);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<{
    elements: SceneElement[];
    appState: Record<string, unknown>;
    files: Record<string, unknown>;
    contentChanged: boolean;
  } | null>(null);
  // Opening a board fires onChange immediately. Comparing scene versions keeps
  // that from counting as an edit, which is what used to shuffle the sidebar.
  const savedVersion = useRef(getSceneVersion(scene.elements as never));
  const persistedFiles = useRef<Set<string>>(new Set(Object.keys(scene.files ?? {})));
  const alive = useRef(true);

  const flush = useCallback(async () => {
    const payload = pending.current;
    if (!payload) return;
    pending.current = null;

    const projectId = activeIdRef.current;
    if (alive.current && payload.contentChanged) setSaving("saving");

    const newFiles: Record<string, unknown> = {};
    for (const [id, file] of Object.entries(payload.files ?? {})) {
      if (!persistedFiles.current.has(id)) newFiles[id] = file;
    }

    // Sending `elements` is what marks the board as edited server-side, so a
    // view-only change (scroll, zoom, background) deliberately omits it.
    const body: Record<string, unknown> = { appState: payload.appState };
    if (payload.contentChanged) {
      body.elements = payload.elements;
      body.files = newFiles;
    }

    try {
      await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      Object.keys(newFiles).forEach((id) => persistedFiles.current.add(id));
      if (alive.current && payload.contentChanged) setSaving("saved");
    } catch {
      if (alive.current) setSaving("idle");
    }
  }, []);

  const handleChange = useCallback(
    (
      elements: readonly SceneElement[],
      appState: Record<string, unknown>,
      files: Record<string, unknown>,
    ) => {
      if (switching) return;

      const version = getSceneVersion(elements as never);
      const contentChanged = version !== savedVersion.current;
      if (contentChanged) savedVersion.current = version;

      // Keep our panel in step when the theme is changed from the canvas menu.
      const canvasTheme = appState.theme;
      if ((canvasTheme === "light" || canvasTheme === "dark") && canvasTheme !== theme) {
        setTheme(canvasTheme);
      }

      pending.current = {
        // Deleted elements are undo tombstones; no reason to persist them.
        elements: contentChanged ? elements.filter((el) => !el.isDeleted) : [],
        appState,
        files,
        contentChanged,
      };

      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(
        flush,
        contentChanged ? SAVE_DEBOUNCE_MS : VIEW_SAVE_DEBOUNCE_MS,
      );
    },
    [flush, switching, theme],
  );

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      void flush();
    };
  }, [flush]);

  /**
   * Swaps the scene in place instead of navigating. The Excalidraw component
   * is expensive to mount, so reusing it makes switching boards near-instant.
   */
  const switchTo = useCallback(
    async (id: string) => {
      if (!api || id === activeIdRef.current) return;
      setSwitching(true);

      if (saveTimer.current) clearTimeout(saveTimer.current);
      await flush();

      const res = await fetch(`/api/projects/${id}`);
      if (!res.ok) {
        setSwitching(false);
        return;
      }
      const next: Scene & { shares: ShareRow[] } = await res.json();

      activeIdRef.current = id;
      persistedFiles.current = new Set(Object.keys(next.files ?? {}));
      savedVersion.current = getSceneVersion(next.elements as never);

      const files = Object.values(next.files ?? {});
      if (files.length) api.addFiles(files);

      api.updateScene({
        elements: next.elements,
        appState: { ...next.appState, theme },
      });
      api.history.clear(); // undo must not reach back into the previous board
      api.scrollToContent(undefined, { fitToContent: true });

      setActiveId(id);
      setName(next.name);
      setShareList(next.shares ?? []);
      setSaving("idle");
      // Keep the address bar honest without paying for a full navigation.
      window.history.replaceState(null, "", `/p/${id}`);
      setSwitching(false);
    },
    [api, flush, theme],
  );

  const renameProject = useCallback((next: string) => {
    setName(next);
    void fetch(`/api/projects/${activeIdRef.current}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: next }),
    });
  }, []);

  const handleExport = useCallback(
    async (format: "png" | "svg") => {
      if (!api) return;
      const elements = api.getSceneElements();
      if (!elements.length) return;
      const appState = { ...api.getAppState(), exportBackground: true };
      const files = api.getFiles();

      if (format === "png") {
        const blob = await exportToBlob({
          elements,
          appState,
          files,
          mimeType: "image/png",
          exportPadding: 24,
        });
        download(blob, `${name}.png`);
      } else {
        const { exportToSvg } = await import("@excalidraw/excalidraw");
        const svg = await exportToSvg({ elements, appState, files, exportPadding: 24 });
        download(new Blob([svg.outerHTML], { type: "image/svg+xml" }), `${name}.svg`);
      }
    },
    [api, name],
  );

  const setBackground = useCallback(
    (color: string) => api?.updateScene({ appState: { viewBackgroundColor: color } }),
    [api],
  );

  // Search has no imperative method of its own, but it lives in the default
  // sidebar as a tab, which we can open directly.
  const openSearch = useCallback(
    () => api?.toggleSidebar({ name: "default", tab: "search" }),
    [api],
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-neutral-950">
      <ProjectSidebar
        activeId={activeId}
        initialProjects={projects}
        onSelect={switchTo}
        busy={switching}
      />

      <main className="relative min-w-0 flex-1">
        <Excalidraw
          excalidrawAPI={(instance: ExcalidrawAPI) => setApi(instance)}
          initialData={{
            elements: scene.elements as never,
            appState: { ...scene.appState, theme } as never,
            files: scene.files as never,
            scrollToContent: true,
          }}
          onChange={handleChange as never}
          theme={theme}
        >
          {/* Replacing the default menu drops Excalidraw's GitHub, Discord and
              X links, which aren't useful in a personal board. */}
          <MainMenu>
            <MainMenu.DefaultItems.LoadScene />
            <MainMenu.DefaultItems.Export />
            <MainMenu.DefaultItems.SaveAsImage />
            <MainMenu.DefaultItems.SearchMenu />
            <MainMenu.DefaultItems.CommandPalette />
            <MainMenu.DefaultItems.ClearCanvas />
            <MainMenu.Separator />
            <MainMenu.Item onSelect={() => router.push("/dashboard")}>
              Back to dashboard
            </MainMenu.Item>
            <MainMenu.DefaultItems.Help />
            <MainMenu.Separator />
            <MainMenu.DefaultItems.ToggleTheme />
            <MainMenu.DefaultItems.ChangeCanvasBackground />
          </MainMenu>
        </Excalidraw>
      </main>

      <ToolsPanel
        key={activeId}
        projectId={activeId}
        initialShares={shareList}
        name={name}
        onRename={renameProject}
        theme={theme}
        onThemeChange={setTheme}
        onExport={handleExport}
        onBackgroundChange={setBackground}
        onOpenSearch={openSearch}
        saving={saving}
      />
    </div>
  );
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
