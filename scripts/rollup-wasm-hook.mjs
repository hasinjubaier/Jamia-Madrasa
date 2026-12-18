import { createRequire, registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const wasmNativePath = require.resolve("@rollup/wasm-node/dist/native.js");
const wasmNativeUrl = pathToFileURL(wasmNativePath).href;

// Redirect Rollup native CJS require -> @rollup/wasm-node/dist/native.js
const Module = require("node:module");
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (
    request === "@rollup/rollup-win32-x64-msvc" ||
    request === "@rollup/rollup-win32-arm64-msvc" ||
    (typeof request === "string" &&
      request.endsWith("native.js") &&
      parent?.filename?.includes("rollup") &&
      !parent?.filename?.includes("wasm-node"))
  ) {
    return originalLoad.call(this, wasmNativePath, parent, isMain);
  }
  return originalLoad.call(this, request, parent, isMain);
};

if (typeof registerHooks === "function") {
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (
        specifier === "@rollup/rollup-win32-x64-msvc" ||
        specifier === "@rollup/rollup-win32-arm64-msvc" ||
        (specifier.endsWith("native.js") &&
          context.parentURL?.includes("/rollup/") &&
          !context.parentURL?.includes("wasm-node"))
      ) {
        return { url: wasmNativeUrl, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
  });
}
