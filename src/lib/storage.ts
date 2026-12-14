import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// Uploaded files live on the server disk (git-ignored ./storage, or a Docker
// volume via STORAGE_DIR). Paths stored in the DB are relative to this root.
function root() {
  return path.resolve(/* turbopackIgnore: true */ process.env.STORAGE_DIR || path.join(process.cwd(), "storage"));
}

function absolute(relative: string) {
  const full = path.resolve(/* turbopackIgnore: true */ root(), relative);
  if (!full.startsWith(root() + path.sep)) throw new Error("Chemin de fichier invalide.");
  return full;
}

export async function saveFile(userId: string, data: Buffer, ext: string): Promise<string> {
  const relative = path.join(
    /* turbopackIgnore: true */ userId.replace(/[^a-zA-Z0-9_-]/g, ""),
    `${randomUUID()}.${ext}`,
  );
  const full = absolute(relative);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, data, { mode: 0o600 });
  return relative;
}

export function readStoredFile(relative: string) {
  return readFile(/* turbopackIgnore: true */ absolute(relative));
}

export function deleteStoredFile(relative: string) {
  return rm(absolute(relative), { force: true });
}
