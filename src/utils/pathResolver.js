import path from "node:path";

const resolvePath = (cwd, filePath) =>
  path.isAbsolute(filePath)
    ? path.normalize(filePath)
    : path.resolve(cwd, filePath);

export { resolvePath };
