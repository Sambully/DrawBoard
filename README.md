# Drawboard

A personal whiteboard I built for my own use, on top of the open-source
[Excalidraw](https://github.com/excalidraw/excalidraw) editor.

Excalidraw is MIT licensed, and it ships its editor as a React component you can
embed. I wanted the drawing itself to stay exactly as it is — the hand-drawn
style, the shapes, the arrows — but with the things I kept missing when using it
for system design diagrams: an account, a list of my projects, and somewhere
they persist so I can come back and keep working.

So the canvas is theirs, used unmodified. Everything around it is mine.

## What I added

- **Accounts** — email and password, so boards belong to someone
- **Dashboard** — all my boards as cards, with what I touched most recently first
- **Project sidebar** — switch between boards without leaving the canvas
- **Autosave** — to Postgres, debounced, no save button
- **Share links** — a read-only snapshot frozen at the moment I share it

## What came free with the component

The whole top toolbar — selection, rectangle, diamond, ellipse, arrow, line,
pencil, text, images, eraser, frames — plus pasting images from anywhere,
exporting, find on canvas, themes and canvas backgrounds. None of that is my
code.

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:3000 and create an account.

`DATABASE_URL` goes in `.env` (gitignored); `.env.example` shows the shape.

Dev mode recompiles on every navigation. For day-to-day use it is noticeably
quicker to run the built version:

```bash
npm run build
npm start
```

After changing `prisma/schema.prisma`:

```bash
npx prisma db push   # apply to the database
npx prisma generate  # regenerate the typed client
```

## Notes to myself

**Saving.** `onChange` fires on every interaction, so writes are debounced.
Scene versions are compared first — opening a board fires `onChange` straight
away, and without that check every board I merely looked at would jump to the
top of the sidebar.

**Ordering.** `editedAt` moves only when the drawing changes. Renaming a board
or switching theme writes to the database but deliberately leaves the order
alone.

**appState** is filtered to a whitelist before storage. The live object holds a
`collaborators` Map and per-session selection state — neither is serialisable
nor worth keeping.

**Images** go in their own table, keyed by Excalidraw's content-hash file id.
Inlining them in the project row would mean rewriting megabytes of base64 on
every autosave.

**Switching boards** swaps the scene through `updateScene` rather than
navigating. Mounting Excalidraw is expensive; reusing the instance makes it
near-instant.

**Passwords** use scrypt with a per-user salt, and sessions are random tokens in
an httpOnly cookie.

## Not included

Real-time collaboration. It isn't part of the npm component — Excalidraw's own
README puts it under excalidraw.com and calls package support future work.
Adding it means running a sync server and porting the client reconciliation
logic. Share links cover what I actually needed.

## Licence

The Excalidraw editor is MIT licensed — see `LICENSES.md`. "Excalidraw" is their
trademark and isn't used as this app's name.
