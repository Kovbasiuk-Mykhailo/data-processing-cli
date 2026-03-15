import fs from "node:fs";
import { resolvePath } from "../utils/pathResolver.js";

async function jsonToCsv(cwd, args) {
  const inputPath = resolvePath(cwd, args["--input"]);
  const outputPath = resolvePath(cwd, args["--output"]);

  let jsonStr = "";
  try {
    const inputStream = fs.createReadStream(inputPath, { encoding: "utf8" });
    for await (const chunk of inputStream) {
      jsonStr += chunk;
    }
  } catch {
    throw new Error("Operation failed");
  }

  let data;
  try {
    data = JSON.parse(jsonStr);
  } catch {
    throw new Error("Operation failed");
  }

  if (!Array.isArray(data)) {
    throw new Error("Operation failed");
  }

  const outputStream = fs.createWriteStream(outputPath);

  await new Promise((resolve, reject) => {
    outputStream.on("error", reject);
    outputStream.on("finish", resolve);

    if (data.length === 0) {
      outputStream.end();
      return;
    }

    const headers = Object.keys(data[0]);
    const writeRow = (values) => {
      const line = values.join(",") + "\n";
      return outputStream.write(line);
    };

    writeRow(headers);

    let index = 0;
    const writeNext = () => {
      let canContinue = true;
      while (index < data.length && canContinue) {
        const row = data[index++];
        const values = headers.map((h) =>
          row[h] !== undefined ? String(row[h]) : "",
        );
        canContinue = writeRow(values);
      }
      if (index >= data.length) {
        outputStream.end();
      } else {
        outputStream.once("drain", writeNext);
      }
    };

    writeNext();
  });
}

export default jsonToCsv;
