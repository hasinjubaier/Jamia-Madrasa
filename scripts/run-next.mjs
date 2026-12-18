import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const command = args[0] ?? "dev";

const nextBin = require.resolve("next/dist/bin/next");
const env = { ...process.env };
const finalArgs = [...args];

if (process.platform === "win32") {
  let nativeBlocked = false;
  try {
    require(`@next/swc-win32-${process.arch}-msvc`);
  } catch {
    nativeBlocked = true;
  }

  if (nativeBlocked && !env.NEXT_TEST_WASM_DIR) {
    try {
      const wasmPkg = require.resolve("@next/swc-wasm-nodejs/package.json");
      env.NEXT_TEST_WASM_DIR = path.dirname(wasmPkg);
      if (
        (command === "dev" || command === "build") &&
        !finalArgs.includes("--webpack") &&
        !finalArgs.includes("--turbopack")
      ) {
        finalArgs.push("--webpack");
      }
    } catch {
      // Fall back to Next.js default SWC resolution
    }
  }
}

const child = spawn(process.execPath, [nextBin, ...finalArgs], {
  stdio: "inherit",
  env,
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
