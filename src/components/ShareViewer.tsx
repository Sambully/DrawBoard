"use client";

import { Excalidraw } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";

export default function ShareViewer({
  snapshot,
}: {
  snapshot: {
    name: string;
    elements: unknown[];
    appState: Record<string, unknown>;
    files: Record<string, unknown>;
    createdAt: string;
  };
}) {
  return (
    <div className="flex h-dvh flex-col bg-neutral-950">
      <header className="flex items-center justify-between border-b border-neutral-800 px-4 py-2">
        <h1 className="text-sm font-semibold text-neutral-100">{snapshot.name}</h1>
        <span className="text-[11px] text-neutral-500">
          Read-only snapshot · {new Date(snapshot.createdAt).toLocaleDateString()}
        </span>
      </header>
      <div className="relative flex-1">
        {/* viewModeEnabled makes the canvas non-editable in the component
            itself, so a viewer cannot change anything, even locally. */}
        <Excalidraw
          viewModeEnabled
          theme="dark"
          initialData={{
            elements: snapshot.elements as never,
            appState: snapshot.appState as never,
            files: snapshot.files as never,
            scrollToContent: true,
          }}
        />
      </div>
    </div>
  );
}
