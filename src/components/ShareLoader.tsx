"use client";

import dynamic from "next/dynamic";

const ShareViewer = dynamic(() => import("./ShareViewer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-dvh items-center justify-center bg-neutral-950 text-neutral-500">
      Loading…
    </div>
  ),
});

export default function ShareLoader({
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
  return <ShareViewer snapshot={snapshot} />;
}
