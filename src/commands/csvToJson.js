import fs from "node:fs";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { resolvePath } from "../utils/pathResolver.js";

class CsvToJsonTransform extends Transform {
  constructor() {
    super({ decodeStrings: false, defaultEncoding: "utf8" });
    this._headers = null;
    this._buffer = "";
    this._firstObject = true;
  }

  _transform(chunk, _encoding, callback) {
    this._buffer += chunk;
    const lines = this._buffer.split("\n");
    this._buffer = lines.pop();

    for (const rawLine of lines) {
      this._processLine(rawLine);
    }
    callback();
  }

  _flush(callback) {
    if (this._buffer.trim()) {
      this._processLine(this._buffer);
    }
    this.push(this._firstObject ? "[]" : "\n]");
    callback();
  }

  _processLine(rawLine) {
    const line = rawLine.trim();
    if (!line) return;

    const values = parseCsvLine(line);

    if (!this._headers) {
      this._headers = values;
      return;
    }

    const obj = Object.fromEntries(
      this._headers.map((header, i) => [header, values[i] ?? ""]),
    );

    const json = JSON.stringify(obj);
    this.push(this._firstObject ? "[\n  " + json : ",\n  " + json);
    this._firstObject = false;
  }
}

function parseCsvLine(line) {
  return line.split(",");
}

async function csvToJson(cwd, args) {
  const inputPath = resolvePath(cwd, args["--input"]);
  const outputPath = resolvePath(cwd, args["--output"]);

  const inputStream = fs.createReadStream(inputPath, { encoding: "utf8" });
  const outputStream = fs.createWriteStream(outputPath);

  try {
    await pipeline(inputStream, new CsvToJsonTransform(), outputStream);
  } catch {
    throw new Error("Operation failed");
  }
}

export default csvToJson;
