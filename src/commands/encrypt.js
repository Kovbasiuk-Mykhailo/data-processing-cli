import fs from "node:fs";
import crypto from "node:crypto";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { resolvePath } from "../utils/pathResolver.js";

const SALT_SIZE = 16;
const IV_SIZE = 12;

class AppendAuthTag extends Transform {
  constructor(cipher) {
    super();
    this._cipher = cipher;
  }

  _transform(chunk, _encoding, callback) {
    callback(null, chunk);
  }

  _flush(callback) {
    callback(null, this._cipher.getAuthTag());
  }
}

async function encrypt(cwd, args) {
  const inputPath = resolvePath(cwd, args["--input"]);
  const outputPath = resolvePath(cwd, args["--output"]);
  const password = args["--password"];

  const salt = crypto.randomBytes(SALT_SIZE);
  const iv = crypto.randomBytes(IV_SIZE);
  const key = crypto.scryptSync(Buffer.from(password, "utf8"), salt, 32);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const inputStream = fs.createReadStream(inputPath);
  const outputStream = fs.createWriteStream(outputPath);

  await new Promise((resolve, reject) =>
    outputStream.write(Buffer.concat([salt, iv]), (err) =>
      err ? reject(err) : resolve(),
    ),
  );

  try {
    await pipeline(
      inputStream,
      cipher,
      new AppendAuthTag(cipher),
      outputStream,
    );
  } catch {
    throw new Error("Operation failed");
  }
}

export default encrypt;
