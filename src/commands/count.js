import fs from "node:fs";
import { resolvePath } from "../utils/pathResolver.js";

async function count(cwd, args) {
  const inputPath = resolvePath(cwd, args["--input"]);
  const inputStream = fs.createReadStream(inputPath, { encoding: "utf8" });

  let lineCount = 0;
  let wordCount = 0;
  let charCount = 0;
  let prevEndsWithNonSpace = false;
  let lastCharWasNewline = false;

  try {
    for await (const chunk of inputStream) {
      charCount += chunk.length;
      lineCount += (chunk.match(/\n/g) ?? []).length;
      lastCharWasNewline = chunk[chunk.length - 1] === "\n";

      const wordMatches = chunk.match(/\S+/g);
      if (wordMatches) {
        wordCount += wordMatches.length;

        if (prevEndsWithNonSpace && /^\S/.test(chunk)) wordCount--;

        prevEndsWithNonSpace = /\S$/.test(chunk);
      } else {
        prevEndsWithNonSpace = false;
      }
    }
  } catch {
    throw new Error("Operation failed");
  }

  if (charCount > 0 && !lastCharWasNewline) lineCount++;

  console.log(`Lines: ${lineCount}`);
  console.log(`Words: ${wordCount}`);
  console.log(`Characters: ${charCount}`);
}

export default count;
