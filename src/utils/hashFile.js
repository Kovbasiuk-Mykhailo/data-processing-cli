import fs from "node:fs";
import crypto from "node:crypto";
import { Writable } from "node:stream";
import { pipeline } from "node:stream/promises";

const SUPPORTED_ALGORITHMS = new Set(["sha256", "md5", "sha512"]);

async function hashFile(filePath, algorithm = "sha256") {
  if (!SUPPORTED_ALGORITHMS.has(algorithm)) {
    throw new Error("Operation failed");
  }

  const hasher = crypto.createHash(algorithm);
  const sink = new Writable({
    write(chunk, _encoding, callback) {
      hasher.update(chunk);
      callback();
    },
  });

  try {
    await pipeline(fs.createReadStream(filePath), sink);
  } catch {
    throw new Error("Operation failed");
  }

  return hasher.digest("hex");
}

export { hashFile, SUPPORTED_ALGORITHMS };
