import fs from "node:fs/promises";
import { resolvePath } from "../utils/pathResolver.js";
import { hashFile } from "../utils/hashFile.js";

async function hash(cwd, args) {
  const inputPath = resolvePath(cwd, args["--input"]);
  const algorithm =
    typeof args["--algorithm"] === "string" ? args["--algorithm"] : "sha256";
  const save = args["--save"] === true;

  const digest = await hashFile(inputPath, algorithm);
  console.log(`${algorithm}: ${digest}`);

  if (save) {
    const hashFilePath = `${inputPath}.${algorithm}`;
    try {
      await fs.writeFile(hashFilePath, digest);
    } catch {
      throw new Error("Operation failed");
    }
  }
}

export default hash;
