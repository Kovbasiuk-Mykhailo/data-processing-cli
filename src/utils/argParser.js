function parseArgs(tokens) {
  const args = {};
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.startsWith("--")) {
      const next = tokens[i + 1];
      if (next === undefined || next.startsWith("--")) {
        args[token] = true;
      } else {
        args[token] = next;
        i++;
      }
    }
  }
  return args;
}

export { parseArgs };
