#!/usr/bin/env node
// PreToolUse hook for Read, Grep and Bash.
// Keeps Claude from reading .env files (.env, .env.local, .env.production…),
// which may hold secrets. .sample.env is the documented template and stays
// readable. Exit 2 blocks the call, and the message on stderr goes to Claude.
//
// Best effort, for Bash: it blocks commands that name a .env file (cat, less,
// source, grep … .env, cp …), not every indirect read (e.g. a script that
// loads .env itself, such as `yarn start` through Vite, which is fine).
// The Read/Grep/Glob deny rules in .claude/settings.json are the second layer.
import path from "node:path";

const input = JSON.parse(
    await new Promise((resolve) => {
        let data = "";
        process.stdin.on("data", (chunk) => (data += chunk));
        process.stdin.on("end", () => resolve(data || "{}"));
    })
);

const MESSAGE =
    "Blocked: .env files may hold secrets and must not be read. Use .sample.env for the variable names; ask the user for any value you need.";

// A file name that is .env or starts with ".env." (not .sample.env, .envrc…).
const isEnvFile = (p) => /^\.env(\.[^/\\]+)?$/.test(path.basename(String(p)));

// A path-like token in a shell command that names a .env file.
const ENV_IN_COMMAND = /(^|[\s'"`=:/\\<>(|;&])\.env(\.[\w.-]+)?(?=$|[\s'"`;|&)<>*])/;

const { tool_name: tool, tool_input: args = {} } = input;

const blocked =
    (tool === "Read" && isEnvFile(args.file_path ?? "")) ||
    (tool === "Grep" && (isEnvFile(args.path ?? "") || /(^|\/)\.env/.test(args.glob ?? ""))) ||
    (tool === "Bash" && ENV_IN_COMMAND.test(args.command ?? ""));

if (blocked) {
    console.error(MESSAGE);
    process.exit(2);
}
