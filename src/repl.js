import readline from "node:readline";
import { upCommand, cdCommand, lsCommand } from "./navigation.js";
import { parseArgs } from "./utils/argParser.js";
import csvToJson from "./commands/csvToJson.js";
import jsonToCsv from "./commands/jsonToCsv.js";
import count from "./commands/count.js";
import hash from "./commands/hash.js";
import hashCompare from "./commands/hashCompare.js";
import encrypt from "./commands/encrypt.js";
import decrypt from "./commands/decrypt.js";
import logStats from "./commands/logStats.js";

const ARGS_COMMANDS = {
  "csv-to-json": { required: ["--input", "--output"], handler: csvToJson },
  "json-to-csv": { required: ["--input", "--output"], handler: jsonToCsv },
  count: { required: ["--input"], handler: count },
  hash: { required: ["--input"], handler: hash },
  "hash-compare": { required: ["--input", "--hash"], handler: hashCompare },
  encrypt: {
    required: ["--input", "--output", "--password"],
    handler: encrypt,
  },
  decrypt: {
    required: ["--input", "--output", "--password"],
    handler: decrypt,
  },
  "log-stats": { required: ["--input", "--output"], handler: logStats },
};

function ask(rl, prompt) {
  return new Promise((resolve) => rl.question(prompt, resolve));
}

async function startRepl(initialCwd) {
  let cwd = initialCwd;

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  rl.on("SIGINT", () => {
    console.log("\nThank you for using Data Processing CLI!");
    rl.close();
    process.exit(0);
  });

  console.log("Welcome to Data Processing CLI!");
  console.log(`You are currently in ${cwd}`);

  while (true) {
    let input;
    try {
      input = await ask(rl, "> ");
    } catch {
      break;
    }

    const trimmed = input.trim();

    if (trimmed === ".exit") {
      console.log("Thank you for using Data Processing CLI!");
      rl.close();
      process.exit(0);
    }

    if (!trimmed) continue;

    const tokens = trimmed.split(/\s+/);
    const command = tokens[0];
    const rest = tokens.slice(1);

    try {
      let showCwd = false;

      switch (command) {
        case "up": {
          cwd = await upCommand(cwd);
          showCwd = true;
          break;
        }

        case "cd": {
          if (!rest[0]) {
            console.log("Invalid input");
            break;
          }
          cwd = await cdCommand(cwd, rest[0]);
          showCwd = true;
          break;
        }

        case "ls": {
          const listing = await lsCommand(cwd);
          if (listing) console.log(listing);
          showCwd = true;
          break;
        }

        default: {
          const cmdDef = ARGS_COMMANDS[command];
          if (!cmdDef) {
            console.log("Invalid input");
            break;
          }
          const args = parseArgs(rest);
          if (cmdDef.required.some((k) => !args[k])) {
            console.log("Invalid input");
            break;
          }
          await cmdDef.handler(cwd, args);
          showCwd = true;
          break;
        }
      }

      if (showCwd) console.log(`You are currently in ${cwd}`);
    } catch (err) {
      if (err.message === "Invalid input") {
        console.log("Invalid input");
      } else {
        console.log("Operation failed");
      }
    }
  }

  console.log("Thank you for using Data Processing CLI!");
  rl.close();
}

export { startRepl };
