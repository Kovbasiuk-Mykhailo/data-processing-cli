import { workerData, parentPort } from "node:worker_threads";
import fs from "node:fs";

async function processChunk({ filePath, start, end }) {
  const stats = {
    total: 0,
    levels: {},
    status: { "2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0 },
    pathCounts: {},
    responseTimeSum: 0,
  };

  const streamEnd = end > start ? end - 1 : start;
  const stream = fs.createReadStream(filePath, {
    start,
    end: streamEnd,
    encoding: "utf8",
  });

  let buffer = "";

  for await (const chunk of stream) {
    buffer += chunk;
    const lines = buffer.split("\n");
    buffer = lines.pop();

    for (const line of lines) {
      parseLine(line.trim(), stats);
    }
  }

  if (buffer.trim()) {
    parseLine(buffer.trim(), stats);
  }

  return stats;
}

function parseLine(line, stats) {
  if (!line) return;

  const parts = line.split(" ");
  if (parts.length < 7) return;

  const [, level, , statusCodeStr, responseTimeMsStr, , urlPath] = parts;

  stats.total++;

  stats.levels[level] = (stats.levels[level] ?? 0) + 1;

  const code = parseInt(statusCodeStr, 10);
  if (!isNaN(code) && code >= 100 && code < 600) {
    const cls = Math.floor(code / 100) + "xx";
    if (cls in stats.status) stats.status[cls]++;
  }

  if (urlPath) {
    stats.pathCounts[urlPath] = (stats.pathCounts[urlPath] ?? 0) + 1;
  }

  const rt = parseFloat(responseTimeMsStr);
  if (!isNaN(rt)) {
    stats.responseTimeSum += rt;
  }
}

try {
  const result = await processChunk(workerData);
  parentPort.postMessage(result);
} catch (err) {
  process.exit(1);
}
