import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const storageRoot = path.resolve(__dirname, "../storage/uploads");

export async function ensureStoragePath(...segments) {
  const directory = path.join(storageRoot, ...segments);
  await mkdir(directory, { recursive: true });
  return directory;
}

export function buildStoredFilePath(relativePath) {
  return path.join(storageRoot, relativePath);
}
