export type SceneElement = Record<string, unknown> & { isDeleted?: boolean };

export type Scene = {
  id: string;
  name: string;
  elements: unknown[];
  appState: Record<string, unknown>;
  files: Record<string, unknown>;
};

export type ProjectRow = { id: string; name: string };

export type ShareRow = { token: string; createdAt: string };

export type SaveState = "idle" | "saving" | "saved";

export type ProjectCard = {
  id: string;
  name: string;
  editedAt: string;
  shapeCount: number;
};
