import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const vitestBin = require.resolve("vitest/vitest.mjs");
const args = process.argv.slice(2);
const nodeArgs = [];

if (process.platform === "win32") {
  let nativeBlocked = false;
  try {
    require(`@rollup/rollup-win32-${process.arch}-msvc`);
  } catch {
    nativeBlocked = true;
  }

  if (nativeBlocked) {
    const hookUrl = pathToFileURL(
      require.resolve("./rollup-wasm-hook.mjs")
    ).href;
    nodeArgs.push("--import", hookUrl);
  }
}

const child = spawn(process.execPath, [...nodeArgs, vitestBin, ...args], {
  stdio: "inherit",
  env: process.env,
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
