import fs from "node:fs/promises";
import path from "node:path";

function upCommand(cwd) {
  const parent = path.dirname(cwd);
  return parent === cwd ? cwd : parent;
}

async function cdCommand(cwd, targetPath) {
  const resolved = path.isAbsolute(targetPath)
    ? path.normalize(targetPath)
    : path.resolve(cwd, targetPath);

  try {
    const stat = await fs.stat(resolved);
    if (!stat.isDirectory()) throw new Error();
  } catch {
    throw new Error("Operation failed");
  }

  return resolved;
}

async function lsCommand(cwd) {
  let entries;
  try {
    entries = await fs.readdir(cwd, { withFileTypes: true });
  } catch {
    throw new Error("Operation failed");
  }

  const sorted = (arr) => [...arr].sort((a, b) => a.localeCompare(b));

  const folders = sorted(
    entries.filter((e) => e.isDirectory()).map((e) => e.name),
  );
  const files = sorted(entries.filter((e) => e.isFile()).map((e) => e.name));

  const all = [...folders, ...files];
  const maxLen = all.reduce((max, name) => Math.max(max, name.length), 0);
  const pad = (name) => name.padEnd(maxLen);

  return [
    ...folders.map((name) => `${pad(name)}  [folder]`),
    ...files.map((name) => `${pad(name)}  [file]`),
  ].join("\n");
}

export { upCommand, cdCommand, lsCommand };
