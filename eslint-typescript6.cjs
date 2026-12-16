// typescript-eslint does not support TypeScript 7, which `tsc` uses for the
// build. This hook makes `require("typescript")` inside the ESLint process load
// TypeScript 6 (the `typescript-6` dev dependency) instead.
// Remove this file, its import in eslint.config.js and `typescript-6` once
// typescript-eslint supports TS 7:
// https://github.com/typescript-eslint/typescript-eslint/issues/10940
const Module = require("node:module");

const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
    if (request === "typescript") {
        request = "typescript-6";
    } else if (request.startsWith("typescript/")) {
        request = "typescript-6/" + request.slice("typescript/".length);
    }
    return resolve.call(this, request, ...rest);
};
