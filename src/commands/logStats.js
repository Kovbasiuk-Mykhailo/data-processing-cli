import fs from "node:fs/promises";
import os from "node:os";
import { Worker } from "node:worker_threads";
import { resolvePath } from "../utils/pathResolver.js";

async function logStats(cwd, args) {
  const inputPath = resolvePath(cwd, args["--input"]);
  const outputPath = resolvePath(cwd, args["--output"]);

  let fileSize;
  try {
    fileSize = (await fs.stat(inputPath)).size;
  } catch {
    throw new Error("Operation failed");
  }
  const numCPUs = os.cpus().length;

  const chunks = await calculateChunkBoundaries(inputPath, fileSize, numCPUs);

  const workerPath = new URL("../workers/logWorker.js", import.meta.url);

  let partials;
  try {
    partials = await Promise.all(
      chunks.map(({ start, end }) =>
        runWorker(workerPath, { filePath: inputPath, start, end }),
      ),
    );
  } catch {
    throw new Error("Operation failed");
  }

  const result = mergeStats(partials);

  try {
    await fs.writeFile(outputPath, JSON.stringify(result, null, 2) + "\n");
  } catch {
    throw new Error("Operation failed");
  }
}

async function calculateChunkBoundaries(filePath, fileSize, numChunks) {
  if (fileSize === 0) return [];

  const approxChunkSize = Math.ceil(fileSize / numChunks);
  const boundaries = [];
  let start = 0;

  const fd = await fs.open(filePath, "r");
  try {
    for (let i = 0; i < numChunks; i++) {
      if (start >= fileSize) break;

      let end;
      if (i === numChunks - 1) {
        end = fileSize;
      } else {
        const approxEnd = Math.min(start + approxChunkSize, fileSize);
        end = await findNextLineEnd(fd, approxEnd, fileSize);
      }

      boundaries.push({ start, end });
      start = end;
    }
  } finally {
    await fd.close();
  }

  return boundaries;
}

async function findNextLineEnd(fd, pos, fileSize) {
  if (pos >= fileSize) return fileSize;

  const buf = Buffer.alloc(512);
  let currentPos = pos;

  while (currentPos < fileSize) {
    const toRead = Math.min(512, fileSize - currentPos);
    const { bytesRead } = await fd.read(buf, 0, toRead, currentPos);
    for (let i = 0; i < bytesRead; i++) {
      if (buf[i] === 0x0a) {
        return currentPos + i + 1;
      }
    }
    currentPos += bytesRead;
  }

  return fileSize;
}

function runWorker(workerPath, data) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(workerPath, { workerData: data });
    worker.on("message", resolve);
    worker.on("error", reject);
    worker.on("exit", (code) => {
      if (code !== 0) reject(new Error(`Worker exited with code ${code}`));
    });
  });
}

function addCounts(target, source) {
  for (const [key, cnt] of Object.entries(source)) {
    target[key] = (target[key] ?? 0) + cnt;
  }
}

function mergeStats(partials) {
  const merged = {
    total: 0,
    levels: {},
    status: { "2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0 },
    pathCounts: {},
    responseTimeSum: 0,
  };

  for (const p of partials) {
    merged.total += p.total;
    merged.responseTimeSum += p.responseTimeSum;

    addCounts(merged.levels, p.levels);
    addCounts(merged.pathCounts, p.pathCounts);

    for (const cls of Object.keys(merged.status)) {
      merged.status[cls] += p.status[cls] ?? 0;
    }
  }

  const topPaths = Object.entries(merged.pathCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([urlPath, cnt]) => ({ path: urlPath, count: cnt }));

  const avgResponseTimeMs =
    merged.total > 0
      ? Math.round((merged.responseTimeSum / merged.total) * 100) / 100
      : 0;

  return {
    total: merged.total,
    levels: merged.levels,
    status: merged.status,
    topPaths,
    avgResponseTimeMs,
  };
}

export default logStats;
