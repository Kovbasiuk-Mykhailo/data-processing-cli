import os from "node:os";
import { startRepl } from "./repl.js";

startRepl(os.homedir());
