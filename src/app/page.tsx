import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    title: "Projects, not one canvas",
    body: "Every diagram is its own board. Switch between them from the sidebar without losing your place.",
  },
  {
    title: "Saves as you draw",
    body: "No save button. Changes are written to the database a second after you stop drawing.",
  },
  {
    title: "Share a frozen copy",
    body: "A share link captures the board as it looks right then. Keep editing — the link doesn't change.",
  },
];

export default async function Landing() {
  const user = await getCurrentUser();

  return (
    <div className="h-dvh overflow-y-auto bg-neutral-950">
      <header className="border-b border-neutral-900">
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <span className="text-sm font-semibold text-neutral-100">Drawboard</span>
          <div className="flex items-center gap-2">
            {user ? (
              <Link
                href="/dashboard"
                className="rounded-lg bg-neutral-100 px-4 py-2 text-xs font-medium text-neutral-900 hover:bg-white"
              >
                Open dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-2 text-xs text-neutral-300 hover:bg-neutral-900 hover:text-neutral-100"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="rounded-lg bg-neutral-100 px-4 py-2 text-xs font-medium text-neutral-900 hover:bg-white"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-6">
        <section className="py-20 text-center sm:py-28">
          <h1 className="mx-auto max-w-2xl text-4xl font-semibold tracking-tight text-neutral-50 sm:text-5xl">
            A whiteboard that remembers
            <span className="text-neutral-500"> your projects</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-neutral-400 sm:text-base">
            Sketch system designs the way you would on paper, then come back to them.
            Built on the open-source Excalidraw editor, with accounts and storage
            wrapped around it.
          </p>

          <div className="mt-8 flex items-center justify-center gap-3">
            <Link
              href={user ? "/dashboard" : "/signup"}
              className="rounded-lg bg-neutral-100 px-5 py-2.5 text-sm font-medium text-neutral-900 hover:bg-white"
            >
              {user ? "Open dashboard" : "Start drawing"}
            </Link>
            {!user && (
              <Link
                href="/login"
                className="rounded-lg border border-neutral-800 px-5 py-2.5 text-sm text-neutral-300 hover:border-neutral-600 hover:bg-neutral-900"
              >
                I have an account
              </Link>
            )}
          </div>
        </section>

        {/* A suggestion of the canvas rather than a screenshot, so it can't
            go stale as the app changes. */}
        <section aria-hidden className="pb-20">
          <div className="overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900">
            <div className="flex items-center gap-1.5 border-b border-neutral-800 px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-700" />
            </div>
            <svg viewBox="0 0 640 260" className="h-56 w-full sm:h-72" role="presentation">
              <g
                fill="none"
                stroke="#737373"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="58" y="70" width="130" height="62" rx="9" />
                <path d="M190 101 C 230 101, 232 86, 268 86" />
                <path d="M264 80 l 8 6 -8 6" />
                <rect x="272" y="56" width="118" height="58" rx="9" />
                <path d="M331 116 C 331 150, 352 152, 384 166" />
                <path d="M377 160 l 9 7 -10 4" />
                <ellipse cx="452" cy="176" rx="68" ry="40" />
                <path d="M190 112 C 240 140, 250 180, 300 190" />
                <path d="M293 184 l 9 7 -10 4" />
                <rect x="190" y="178" width="106" height="48" rx="9" />
              </g>
              <g fill="#525252" fontSize="11" fontFamily="ui-sans-serif, system-ui">
                <text x="92" y="106">Client</text>
                <text x="305" y="90">API</text>
                <text x="222" y="207">Queue</text>
                <text x="430" y="181">Database</text>
              </g>
            </svg>
          </div>
        </section>

        <section className="grid gap-4 pb-20 sm:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border border-neutral-800 bg-neutral-900 p-5">
              <h2 className="mb-2 text-sm font-medium text-neutral-100">{f.title}</h2>
              <p className="text-xs leading-relaxed text-neutral-400">{f.body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-neutral-900">
        <div className="mx-auto max-w-5xl px-6 py-6">
          <p className="text-xs text-neutral-600">
            A personal project. The drawing canvas is{" "}
            <a
              href="https://github.com/excalidraw/excalidraw"
              target="_blank"
              rel="noreferrer"
              className="text-neutral-400 underline underline-offset-4 hover:text-neutral-200"
            >
              Excalidraw
            </a>
            , used under the MIT licence. Not affiliated with Excalidraw.
          </p>
        </div>
      </footer>
    </div>
  );
}
