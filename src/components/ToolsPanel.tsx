"use client";

import { useState } from "react";
import type { SaveState, ShareRow } from "@/lib/types";

const LIGHT_BACKGROUNDS = ["#ffffff", "#f8f9fa", "#f5faff", "#fffce8", "#fdf8f6"];
const DARK_BACKGROUNDS = ["#121212", "#161718", "#13171c", "#181605", "#1b1615"];

export default function ToolsPanel({
  projectId,
  initialShares,
  name,
  onRename,
  theme,
  onThemeChange,
  onExport,
  onBackgroundChange,
  onOpenSearch,
  saving,
}: {
  projectId: string;
  initialShares: ShareRow[];
  name: string;
  onRename: (next: string) => void;
  theme: "light" | "dark";
  onThemeChange: (t: "light" | "dark") => void;
  onExport: (format: "png" | "svg") => void;
  onBackgroundChange: (color: string) => void;
  onOpenSearch: () => void;
  saving: SaveState;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [shares, setShares] = useState<ShareRow[]>(initialShares);
  const [copied, setCopied] = useState<string | null>(null);

  const createShare = async () => {
    const res = await fetch(`/api/projects/${projectId}/share`, { method: "POST" });
    if (!res.ok) return;
    const share: ShareRow = await res.json();
    setShares((s) => [share, ...s]);
    void copy(share.token);
  };

  const copy = async (token: string) => {
    const url = `${window.location.origin}/s/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(token);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      // Clipboard access can be denied (insecure context, browser policy).
      // Falling back to a prompt still lets the link be copied by hand.
      window.prompt("Copy this link:", url);
    }
  };

  const revoke = async (token: string) => {
    await fetch(`/api/projects/${projectId}/share?token=${encodeURIComponent(token)}`, {
      method: "DELETE",
    });
    setShares((s) => s.filter((x) => x.token !== token));
  };

  const backgrounds = theme === "dark" ? DARK_BACKGROUNDS : LIGHT_BACKGROUNDS;

  if (collapsed) {
    return (
      <div className="flex w-12 shrink-0 flex-col items-center gap-2 border-l border-neutral-800 bg-neutral-900 py-3">
        <button
          onClick={() => setCollapsed(false)}
          title="Show panel"
          className="rounded p-2 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100"
        >
          ⟨
        </button>
      </div>
    );
  }

  return (
    <aside className="flex w-72 shrink-0 flex-col overflow-y-auto border-l border-neutral-800 bg-neutral-900">
      <div className="flex items-center justify-between border-b border-neutral-800 px-3 py-3">
        <input
          value={name}
          onChange={(e) => onRename(e.target.value)}
          className="min-w-0 flex-1 rounded bg-transparent px-1 py-0.5 text-sm font-semibold text-neutral-100 outline-none hover:bg-neutral-800 focus:bg-neutral-800"
        />
        <button
          onClick={() => setCollapsed(true)}
          title="Hide panel"
          className="ml-2 rounded px-2 py-1 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-200"
        >
          ⟩
        </button>
      </div>

      <p className="px-4 pt-2 text-[11px] text-neutral-500">
        {saving === "saving" ? "Saving…" : saving === "saved" ? "All changes saved" : "\u00a0"}
      </p>

      <Section title="Export image">
        <div className="flex gap-2">
          <PanelButton onClick={() => onExport("png")}>PNG</PanelButton>
          <PanelButton onClick={() => onExport("svg")}>SVG</PanelButton>
        </div>
      </Section>

      <Section title="Canvas">
        <PanelButton onClick={onOpenSearch} full>
          Find on canvas
        </PanelButton>
      </Section>

      <Section title="Theme">
        <div className="flex gap-2">
          <PanelButton onClick={() => onThemeChange("light")} active={theme === "light"}>
            Light
          </PanelButton>
          <PanelButton onClick={() => onThemeChange("dark")} active={theme === "dark"}>
            Dark
          </PanelButton>
        </div>
      </Section>

      <Section title="Canvas background">
        <div className="flex gap-2">
          {backgrounds.map((color) => (
            <button
              key={color}
              onClick={() => onBackgroundChange(color)}
              title={color}
              style={{ background: color }}
              className="h-7 w-7 rounded border border-neutral-700 hover:ring-2 hover:ring-neutral-500"
            />
          ))}
        </div>
      </Section>

      <Section title="Share">
        <p className="mb-2 text-[11px] leading-relaxed text-neutral-500">
          Creates a read-only snapshot. Later edits won&apos;t change an existing link.
        </p>
        <PanelButton onClick={createShare} full>
          Create share link
        </PanelButton>

        <ul className="mt-3 space-y-2">
          {shares.map((s) => (
            <li key={s.token} className="rounded border border-neutral-800 bg-neutral-950 p-2">
              <p className="mb-1 text-[11px] text-neutral-500">
                {new Date(s.createdAt).toLocaleString()}
              </p>
              <div className="flex gap-1">
                <button
                  onClick={() => copy(s.token)}
                  className="flex-1 rounded bg-neutral-800 px-2 py-1 text-[11px] text-neutral-200 hover:bg-neutral-700"
                >
                  {copied === s.token ? "Copied!" : "Copy link"}
                </button>
                <a
                  href={`/s/${s.token}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded bg-neutral-800 px-2 py-1 text-[11px] text-neutral-200 hover:bg-neutral-700"
                >
                  Open
                </a>
                <button
                  onClick={() => revoke(s.token)}
                  title="Revoke"
                  className="rounded bg-neutral-800 px-2 py-1 text-[11px] text-neutral-400 hover:bg-red-900 hover:text-red-200"
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      </Section>
    </aside>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-neutral-800 px-4 py-3">
      <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-neutral-500">
        {title}
      </h3>
      {children}
    </section>
  );
}

function PanelButton({
  children,
  onClick,
  active,
  full,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  full?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-md border px-3 py-1.5 text-xs transition ${full ? "w-full" : "flex-1"} ${
        active
          ? "border-neutral-500 bg-neutral-800 text-neutral-100"
          : "border-neutral-700 text-neutral-300 hover:border-neutral-500 hover:bg-neutral-800"
      }`}
    >
      {children}
    </button>
  );
}
