import fs from "node:fs";
import crypto from "node:crypto";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { resolvePath } from "../utils/pathResolver.js";

const SALT_SIZE = 16;
const IV_SIZE = 12;
const AUTH_TAG_SIZE = 16;
const HEADER_SIZE = SALT_SIZE + IV_SIZE;
const MIN_FILE_SIZE = HEADER_SIZE + AUTH_TAG_SIZE;

async function decrypt(cwd, args) {
  const inputPath = resolvePath(cwd, args["--input"]);
  const outputPath = resolvePath(cwd, args["--output"]);
  const password = args["--password"];

  let fileSize;
  try {
    fileSize = (await fs.promises.stat(inputPath)).size;
  } catch {
    throw new Error("Operation failed");
  }

  if (fileSize < MIN_FILE_SIZE) {
    throw new Error("Operation failed");
  }

  const headerBuf = Buffer.alloc(HEADER_SIZE);
  const authTagBuf = Buffer.alloc(AUTH_TAG_SIZE);
  const fd = await fs.promises.open(inputPath, "r");
  try {
    await fd.read(headerBuf, 0, HEADER_SIZE, 0);
    await fd.read(authTagBuf, 0, AUTH_TAG_SIZE, fileSize - AUTH_TAG_SIZE);
  } catch {
    throw new Error("Operation failed");
  } finally {
    await fd.close();
  }

  const salt = headerBuf.subarray(0, SALT_SIZE);
  const iv = headerBuf.subarray(SALT_SIZE, HEADER_SIZE);

  const key = crypto.scryptSync(Buffer.from(password, "utf8"), salt, 32);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTagBuf);

  const ciphertextStart = HEADER_SIZE;
  const ciphertextEnd = fileSize - AUTH_TAG_SIZE - 1;

  const ciphertextStream =
    ciphertextEnd < ciphertextStart
      ? Readable.from(Buffer.alloc(0))
      : fs.createReadStream(inputPath, {
          start: ciphertextStart,
          end: ciphertextEnd,
        });

  const outputStream = fs.createWriteStream(outputPath);

  try {
    await pipeline(ciphertextStream, decipher, outputStream);
  } catch {
    await fs.promises.unlink(outputPath).catch(() => {});
    throw new Error("Operation failed");
  }
}

export default decrypt;
