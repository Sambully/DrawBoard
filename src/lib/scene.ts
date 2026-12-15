// Excalidraw's live appState carries things that must never reach the DB:
// `collaborators` is a Map (serialises to {}), and selection/cursor state is
// per-session noise. We persist only what's worth restoring.
const PERSISTED_KEYS = [
  "viewBackgroundColor",
  "gridModeEnabled",
  "gridSize",
  "zoom",
  "scrollX",
  "scrollY",
  "theme",
  "currentItemStrokeColor",
  "currentItemBackgroundColor",
  "currentItemFillStyle",
  "currentItemStrokeWidth",
  "currentItemStrokeStyle",
  "currentItemRoughness",
  "currentItemOpacity",
  "currentItemFontFamily",
  "currentItemFontSize",
  "currentItemTextAlign",
  "currentItemRoundness",
] as const;

export type StoredAppState = Record<string, unknown>;

export function sanitizeAppState(appState: Record<string, unknown>): StoredAppState {
  const out: StoredAppState = {};
  for (const key of PERSISTED_KEYS) {
    if (appState[key] !== undefined) out[key] = appState[key];
  }
  return out;
}

export type StoredFile = { id: string; dataURL: string; mimeType: string };

/** BinaryFiles -> plain rows, used when persisting newly pasted images. */
export function filesToRows(files: Record<string, unknown>): StoredFile[] {
  return Object.values(files ?? {}).flatMap((f) => {
    const file = f as { id?: string; dataURL?: string; mimeType?: string };
    if (!file?.id || !file.dataURL || !file.mimeType) return [];
    return [{ id: file.id, dataURL: file.dataURL, mimeType: file.mimeType }];
  });
}

/** Rows -> BinaryFiles, used when loading a scene back into the canvas. */
export function rowsToFiles(rows: { fileId: string; dataURL: string; mimeType: string }[]) {
  const files: Record<string, { id: string; dataURL: string; mimeType: string; created: number }> = {};
  for (const r of rows) {
    files[r.fileId] = { id: r.fileId, dataURL: r.dataURL, mimeType: r.mimeType, created: Date.now() };
  }
  return files;
}
