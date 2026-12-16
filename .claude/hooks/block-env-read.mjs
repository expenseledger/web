#!/usr/bin/env node
// PreToolUse hook for Read, Grep and Bash.
// Keeps Claude from reading env files (`.env`, `.env.local`, `.env.production`…),
// which may hold secrets. `.sample.env` is the documented template and stays
// readable. Exit 2 blocks the call, and the message on stderr goes to Claude.
//
// It blocks *reads*, not mentions. Bash commands are parsed, and an env file
// counts only when a command uses it as a file:
//   - a file argument of a command that may read it: `cat .env`, `cp .env x`,
//     `grep KEY .env`, `source .env`, `node --env-file=.env`, `cat .*`
//   - an input redirect: `wc -l < .env`
//   - code an interpreter runs: `python -c "open('.env')"`, `node -e …`, or a
//     heredoc fed to python/node/bash
//   - a recursive search that would walk into one: `grep -r KEY .` when an
//     env file exists below `.` (use --exclude='.env*', or the Grep tool)
// Commit messages, `echo`/`printf` text and heredocs written to a file
// (`cat > notes.md <<EOF … .env … EOF`) only mention the name and pass.
// Not caught: indirect reads (`find -exec cat`, `xargs cat`, a script that
// loads the file itself). The Read deny rules in .claude/settings.json are
// the second layer. Tests: `yarn test:hooks`.
import { spawnSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const MESSAGE =
    "Blocked: env files (.env, .env.*) may hold secrets and must not be read. Use .sample.env for the variable names; ask the user for any value you need.";

/** A file name that is `.env` or `.env.<something>` (not .sample.env, .envrc). */
export const isEnvName = (name) => /^\.env(\.[^/\\]+)?$/.test(name);
const isEnvPath = (p) => !/\s/.test(p) && isEnvName(path.basename(p));

/** Code that names an env file, e.g. open('.env'); not process.env or dotenv. */
const ENV_IN_CODE = /(^|[^\w.$-])\.env(\.[\w.-]+)?(?![\w-])/;

const SKIP_DIRS = new Set(["node_modules", ".git", ".yarn", "build", "dist", "coverage"]);

/** Env files under `dir`, up to a few levels deep. */
export function envFilesUnder(dir, depth = 6) {
    const found = [];
    let entries;
    try {
        entries = readdirSync(dir, { withFileTypes: true });
    } catch {
        return found;
    }
    for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (depth > 0 && !SKIP_DIRS.has(entry.name))
                found.push(...envFilesUnder(full, depth - 1));
        } else if (isEnvName(entry.name)) {
            found.push(full);
        }
    }
    return found;
}

function gitIgnored(file) {
    const r = spawnSync("git", ["check-ignore", "-q", file], { cwd: path.dirname(file) });
    return r.status === 0;
}

const isDir = (p) => {
    try {
        return statSync(p).isDirectory();
    } catch {
        return false;
    }
};

// ---------------------------------------------------------------- shell lexer

const OPS = [
    "&&",
    "||",
    ";;",
    "<<<",
    "<<-",
    "<<",
    ">>",
    ">&",
    "<&",
    "&>",
    "|&",
    ";",
    "|",
    "&",
    "(",
    ")",
    "<",
    ">",
];
const WORD_END = new Set([" ", "\t", "\n", ";", "|", "&", "(", ")", "<", ">"]);

/**
 * Splits a shell command into word, operator, heredoc and here-string tokens.
 * Words keep their unquoted value, whether any part was quoted or contained
 * a glob, and the token lists of any $(…) or `…` inside them. In nested mode
 * it stops after the ")" that closes a $( … ).
 */
export function lex(s, start = 0, nested = false) {
    const tokens = [];
    const pending = []; // heredocs waiting for their body after the next newline
    let i = start;
    let depth = 0;

    const readHeredocBodies = () => {
        for (const doc of pending.splice(0)) {
            const lines = [];
            while (i < s.length) {
                let end = s.indexOf("\n", i);
                if (end < 0) end = s.length;
                const line = s.slice(i, end);
                i = end + 1;
                if ((doc.strip ? line.replace(/^\t+/, "") : line) === doc.delim) break;
                lines.push(line);
            }
            doc.token.body = lines.join("\n");
        }
    };

    const readWord = () => {
        const word = { t: "w", v: "", quoted: false, glob: false, subs: [] };
        while (i < s.length && !WORD_END.has(s[i])) {
            const c = s[i];
            if (c === "\\") {
                if (s[i + 1] !== "\n") word.v += s[i + 1] ?? "";
                i += 2;
            } else if (c === "'") {
                const end = s.indexOf("'", i + 1);
                word.v += s.slice(i + 1, end < 0 ? s.length : end);
                word.quoted = true;
                i = end < 0 ? s.length : end + 1;
            } else if (c === '"') {
                word.quoted = true;
                i++;
                while (i < s.length && s[i] !== '"') {
                    if (s[i] === "\\" && '"\\$`'.includes(s[i + 1])) {
                        word.v += s[i + 1];
                        i += 2;
                    } else if (s[i] === "$" && s[i + 1] === "(") {
                        i = readSubstitution(word, i);
                    } else if (s[i] === "`") {
                        i = readBackticks(word, i);
                    } else {
                        word.v += s[i++];
                    }
                }
                i++;
            } else if (c === "$" && s[i + 1] === "(") {
                i = readSubstitution(word, i);
            } else if (c === "`") {
                i = readBackticks(word, i);
            } else {
                if ("*?[".includes(c)) word.glob = true;
                word.v += c;
                i++;
            }
        }
        return word;
    };

    const readSubstitution = (word, at) => {
        const inner = lex(s, at + 2, true);
        word.subs.push(inner.tokens);
        word.v += "$(…)";
        return inner.end;
    };

    const readBackticks = (word, at) => {
        let end = at + 1;
        while (end < s.length && s[end] !== "`") end += s[end] === "\\" ? 2 : 1;
        word.subs.push(lex(s.slice(at + 1, end)).tokens);
        word.v += "`…`";
        return end + 1;
    };

    while (i < s.length) {
        const c = s[i];
        if (c === " " || c === "\t") {
            i++;
        } else if (c === "\n") {
            tokens.push({ t: "op", v: "\n" });
            i++;
            readHeredocBodies();
        } else if (c === "#") {
            while (i < s.length && s[i] !== "\n") i++;
        } else {
            const op = OPS.find((o) => s.startsWith(o, i));
            if (!op) {
                tokens.push(readWord());
                continue;
            }
            i += op.length;
            if (op === "(") depth++;
            if (op === ")") {
                if (nested && depth === 0) return { tokens, end: i };
                depth--;
            }
            if (op === "<<" || op === "<<-") {
                while (s[i] === " " || s[i] === "\t") i++;
                const delim = readWord().v;
                const token = { t: "heredoc", body: "" };
                tokens.push(token);
                pending.push({ delim, strip: op === "<<-", token });
            } else if (op === "<<<") {
                while (s[i] === " " || s[i] === "\t") i++;
                const word = readWord();
                tokens.push({ t: "herestring", body: word.v, subs: word.subs });
            } else {
                tokens.push({ t: "op", v: op });
            }
        }
    }
    return { tokens, end: i };
}

// ------------------------------------------------------------- command checks

const SEPARATORS = new Set(["\n", ";", "&&", "||", "|", "|&", "&", "(", ")", ";;"]);
const OUTPUT_REDIRECTS = new Set([">", ">>", ">&", "&>"]);
// Commands that never read their file arguments' contents.
const NON_READING = new Set([
    "ls",
    "test",
    "[",
    "[[",
    "stat",
    "echo",
    "printf",
    "touch",
    "rm",
    "mkdir",
    "true",
    ":",
    "which",
    "type",
    "cd",
]);
const WRAPPERS = new Set(["sudo", "command", "exec", "nohup", "time", "nice", "builtin"]);
const SHELLS = new Set(["bash", "sh", "zsh", "dash", "ksh"]);
const INTERPRETERS = new Set([
    "python",
    "python2",
    "python3",
    "node",
    "ruby",
    "perl",
    "php",
    "deno",
    "bun",
    "tsx",
    "ts-node",
    "osascript",
]);
const CODE_FLAGS = new Set(["-c", "-e", "-E", "--eval", "-p", "--print", "-r", "--run"]);
const EXCLUDE_OPTS =
    /^(--exclude|--exclude-dir|--exclude-from|--ignore|--ignore-file|--glob|--iglob|-g)$/;

function splitCommands(tokens) {
    const commands = [];
    let cmd = { words: [], inputs: [], bodies: [], subs: [] };
    for (let k = 0; k < tokens.length; k++) {
        const tok = tokens[k];
        if (tok.t === "op" && SEPARATORS.has(tok.v)) {
            commands.push(cmd);
            cmd = { words: [], inputs: [], bodies: [], subs: [] };
        } else if (tok.t === "op" && (tok.v === "<" || tok.v === "<&")) {
            const target = tokens[k + 1];
            if (target?.t === "w") {
                cmd.inputs.push(target);
                cmd.subs.push(...target.subs);
                k++;
            }
        } else if (tok.t === "op" && OUTPUT_REDIRECTS.has(tok.v)) {
            const target = tokens[k + 1];
            if (target?.t === "w") {
                cmd.subs.push(...target.subs);
                k++;
            }
        } else if (tok.t === "heredoc" || tok.t === "herestring") {
            cmd.bodies.push(tok.body);
            if (tok.subs) cmd.subs.push(...tok.subs);
        } else if (tok.t === "w") {
            cmd.words.push(tok);
            cmd.subs.push(...tok.subs);
        }
    }
    commands.push(cmd);
    return commands.filter((c) => c.words.length || c.inputs.length || c.subs.length);
}

/** Strips variable assignments and wrappers like sudo/env/timeout. */
function commandWords(words) {
    let k = 0;
    const assignment = (w) => !w.quoted && /^[A-Za-z_][A-Za-z0-9_]*=/.test(w.v);
    for (;;) {
        while (k < words.length && assignment(words[k])) k++;
        const name = words[k] && path.basename(words[k].v);
        if (WRAPPERS.has(name)) {
            k++;
        } else if (name === "env") {
            k++;
            while (k < words.length && (words[k].v.startsWith("-") || assignment(words[k]))) k++;
        } else if (name === "timeout") {
            k++;
            while (k < words.length && words[k].v.startsWith("-")) k++;
            k++; // the duration
        } else {
            return words.slice(k);
        }
    }
}

/** A word that names an env file, literally or as a glob that matches one. */
function namesEnvFile(word, cwd) {
    const eq = word.v.indexOf("=");
    // --exclude=.env and friends name files to skip, not to read.
    if (eq > 0 && EXCLUDE_OPTS.test(word.v.slice(0, eq))) return false;
    const candidates = [word.v];
    if (word.v.startsWith("-") && eq > 0) candidates.push(word.v.slice(eq + 1));
    return candidates.some((v) => {
        if (isEnvPath(v)) return true;
        if (!word.glob || /\s/.test(v)) return false;
        const dir = path.resolve(cwd, path.dirname(v));
        if (/[*?[]/.test(path.dirname(v))) return false;
        const re = new RegExp(
            "^" +
                path
                    .basename(v)
                    .replace(/[.+^${}()|\\]/g, "\\$&")
                    .replace(/\*/g, ".*")
                    .replace(/\?/g, ".") +
                "$"
        );
        try {
            return readdirSync(dir).some((name) => isEnvName(name) && re.test(name));
        } catch {
            return false;
        }
    });
}

/** grep -r / rg --hidden over a directory that holds an env file. */
function recursiveSearchHitsEnv(name, args, cwd) {
    const isGrep = ["grep", "egrep", "fgrep", "zgrep"].includes(name);
    if (!isGrep && name !== "rg") return false;

    const flags = args.filter((w) => w.v.startsWith("-")).map((w) => w.v);
    const short = flags.filter((f) => !f.startsWith("--")).join("");
    if (flags.some((f) => /^--exclude(-dir)?=['"]?(\.env|\*)/.test(f))) return false;
    if (args.some((w, k) => EXCLUDE_OPTS.test(args[k - 1]?.v ?? "") && /^!?(\.env|\*)/.test(w.v)))
        return false;

    let recursive;
    let honoursGitignore = false;
    if (isGrep) {
        recursive = /[rR]/.test(short) || flags.some((f) => /^--(dereference-)?recursive$/.test(f));
    } else {
        const hidden = flags.includes("--hidden") || short.includes(".") || /uu/.test(short);
        const noIgnore = flags.some((f) => f.startsWith("--no-ignore")) || short.includes("u");
        recursive = hidden;
        honoursGitignore = !noIgnore;
    }
    if (!recursive) return false;

    // Operands: drop flags and the values of flags that take one; the first
    // remaining operand is the pattern unless -e/-f/--regexp gave it.
    const operands = [];
    let patternGiven = false;
    for (let k = 0; k < args.length; k++) {
        const v = args[k].v;
        if (/^(-e|-f|--regexp|--file)$/.test(v)) {
            patternGiven = true;
            k++;
        } else if (
            /^(-[ABCm]|--context|--max-count|-g|--glob|--iglob|-t|--type|-T|--type-not)$/.test(v) ||
            EXCLUDE_OPTS.test(v)
        ) {
            k++;
        } else if (!v.startsWith("-")) {
            operands.push(v);
        }
    }
    const dirs = (patternGiven ? operands : operands.slice(1)).filter((d) =>
        isDir(path.resolve(cwd, d))
    );
    if (!dirs.length && (patternGiven ? operands : operands.slice(1)).length === 0) dirs.push(".");

    return dirs.some((d) =>
        envFilesUnder(path.resolve(cwd, d)).some((f) => !honoursGitignore || !gitIgnored(f))
    );
}

/** The code an interpreter or shell runs: -c/-e strings and stdin bodies. */
function interpreterCode(name, args, bodies) {
    const code = [...bodies];
    for (let k = 0; k < args.length; k++) {
        const v = args[k].v;
        const shellC = SHELLS.has(name) && /^-[a-z]*c[a-z]*$/.test(v);
        if ((shellC || (!SHELLS.has(name) && CODE_FLAGS.has(v))) && args[k + 1])
            code.push(args[k + 1].v);
    }
    return code;
}

/** Returns a reason string when the tokens read an env file, else null. */
export function checkTokens(tokens, cwd) {
    let dir = cwd;
    for (const cmd of splitCommands(tokens)) {
        for (const sub of cmd.subs) {
            const why = checkTokens(sub, dir);
            if (why) return why;
        }
        if (cmd.inputs.some((w) => namesEnvFile(w, dir))) return "input redirect from an env file";

        const words = commandWords(cmd.words);
        if (!words.length) continue;
        const name = path.basename(words[0].v);
        const args = words.slice(1);

        if (name === "cd") {
            dir = path.resolve(dir, args[0]?.v ?? process.env.HOME ?? dir);
            continue;
        }
        if (name === "eval") {
            const why = checkCommand(args.map((w) => w.v).join(" "), dir);
            if (why) return why;
            continue;
        }
        if (SHELLS.has(name) || INTERPRETERS.has(name)) {
            for (const code of interpreterCode(name, args, cmd.bodies)) {
                const why = SHELLS.has(name)
                    ? checkCommand(code, dir)
                    : ENV_IN_CODE.test(code) && "interpreter code reads an env file";
                if (why) return why;
            }
        }
        if (NON_READING.has(name)) continue;
        if (args.some((w, k) => !EXCLUDE_OPTS.test(args[k - 1]?.v ?? "") && namesEnvFile(w, dir))) {
            return `\`${name}\` with an env file argument`;
        }
        if (recursiveSearchHitsEnv(name, args, dir)) {
            return `recursive \`${name}\` would read an env file (add --exclude='.env*', or use the Grep tool)`;
        }
    }
    return null;
}

/** Returns a reason string when the shell command reads an env file, else null. */
export function checkCommand(command, cwd = process.cwd()) {
    try {
        return checkTokens(lex(command).tokens, cwd);
    } catch {
        // Unparseable: fall back to the strict text check.
        return ENV_IN_CODE.test(command) ? "command names an env file" : null;
    }
}

/** Returns a reason string when the tool call reads an env file, else null. */
export function check(input) {
    const { tool_name: tool, tool_input: args = {} } = input;
    const cwd = input.cwd ?? process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
    if (tool === "Read") {
        return isEnvPath(args.file_path ?? "") ? "Read of an env file" : null;
    }
    if (tool === "Grep") {
        const target = path.resolve(cwd, args.path ?? ".");
        if (isEnvPath(target)) return "Grep of an env file";
        if (/(^|[/{,])\.env/.test(args.glob ?? "")) return "Grep glob matches env files";
        if (isDir(target) && !args.glob && !args.type) {
            const exposed = envFilesUnder(target).filter((f) => !gitIgnored(f));
            if (exposed.length)
                return `Grep would search ${path.relative(cwd, exposed[0])} (not git-ignored); pass a glob or path that leaves it out`;
        }
        return null;
    }
    if (tool === "Bash") return checkCommand(args.command ?? "", cwd);
    return null;
}

async function main() {
    const input = JSON.parse(
        await new Promise((resolve) => {
            let data = "";
            process.stdin.on("data", (chunk) => (data += chunk));
            process.stdin.on("end", () => resolve(data || "{}"));
        })
    );
    const why = check(input);
    if (why) {
        console.error(`${MESSAGE} (${why})`);
        process.exit(2);
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    await main();
}
