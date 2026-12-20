#!/usr/bin/env node
// PostToolUse hook for Edit/MultiEdit/Write.
// Formats the edited file with Prettier, then lints it with ESLint (with
// --fix) if it is under src/. Lint errors that remain go back to Claude
// (exit 2), so it fixes them before it moves on. Checks only the one file, to
// stay fast: the full checks run in CI and in "Verifying your work".
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const input = JSON.parse(
    await new Promise((resolve) => {
        let data = "";
        process.stdin.on("data", (chunk) => (data += chunk));
        process.stdin.on("end", () => resolve(data || "{}"));
    })
);

const target = input.tool_input?.file_path;
if (!target) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd();
const file = path.resolve(root, target);
const rel = path.relative(root, file).split(path.sep).join("/");
if (!existsSync(file) || rel.startsWith("..") || rel.startsWith("node_modules/")) process.exit(0);

const run = (bin, args) =>
    spawnSync(path.join(root, "node_modules", ".bin", bin), args, {
        cwd: root,
        encoding: "utf8",
        shell: process.platform === "win32",
    });

if (/\.(m?[jt]sx?|cjs|json|s?css)$/.test(rel) && !rel.startsWith("src/service/model/gql/")) {
    run("prettier", ["--write", "--log-level", "warn", rel]);
}

if (/^src\/.*\.[jt]sx?$/.test(rel)) {
    const lint = run("eslint", ["--fix", "--quiet", rel]);
    if (lint.status === 1) {
        console.error(`ESLint errors in ${rel} (fix them now):\n${lint.stdout}`);
        process.exit(2);
    }
}
