import fs from "node:fs/promises";
import { resolvePath } from "../utils/pathResolver.js";
import { hashFile } from "../utils/hashFile.js";

async function hashCompare(cwd, args) {
  const inputPath = resolvePath(cwd, args["--input"]);
  const hashFilePath = resolvePath(cwd, args["--hash"]);
  const algorithm =
    typeof args["--algorithm"] === "string" ? args["--algorithm"] : "sha256";

  const [actualDigest, hashFileContent] = await Promise.all([
    hashFile(inputPath, algorithm),
    fs.readFile(hashFilePath, "utf8").catch(() => {
      throw new Error("Operation failed");
    }),
  ]);

  const expected = hashFileContent.trim().toLowerCase();
  console.log(actualDigest.toLowerCase() === expected ? "OK" : "MISMATCH");
}

export default hashCompare;
