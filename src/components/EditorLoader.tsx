"use client";

import dynamic from "next/dynamic";
import type { ProjectRow, Scene, ShareRow } from "@/lib/types";

// Excalidraw touches browser APIs at import time, so it must never run during
// SSR. Loading the editor with ssr:false keeps that import client-only.
const Editor = dynamic(() => import("./Editor"), {
  ssr: false,
  loading: () => (
    <div className="flex h-dvh items-center justify-center bg-neutral-950 text-neutral-500">
      Loading…
    </div>
  ),
});

export default function EditorLoader(props: {
  scene: Scene;
  projects: ProjectRow[];
  shares: ShareRow[];
}) {
  return <Editor {...props} />;
}
