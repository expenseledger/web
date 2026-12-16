// Tests for block-env-read.mjs. Run: yarn test:hooks
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { check } from "./block-env-read.mjs";

// Fixture: a git repo with ignored env files, a template and a subfolder.
const root = mkdtempSync(path.join(tmpdir(), "env-hook-"));
const write = (rel, text = "") => {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), text);
};
write(".env", "SECRET=dummy\n");
write(".env.local", "SECRET=dummy\n");
write(".sample.env", "SECRET=\n");
write(".gitignore", ".env\n.env.local\n");
write("src/a.ts", "export const a = import.meta.env.VITE_X;\n");
write("sub/.env", "SECRET=dummy\n");
write("exposed/.env.staging", "SECRET=dummy\n"); // not git-ignored
write("clean/b.ts", "export {};\n");
spawnSync("git", ["init", "-q"], { cwd: root });
after(() => rmSync(root, { recursive: true, force: true }));

const bash = (command, cwd = root) => check({ tool_name: "Bash", tool_input: { command }, cwd });

describe("Bash: reads of env files are blocked", () => {
    const blocked = [
        "cat .env",
        "cat ./.env.local",
        `head -3 "${root}/.env"`,
        "source .env && yarn start",
        "set -a; . ./.env; set +a",
        "grep VITE .env",
        "cp .env /tmp/x",
        "less<.env",
        "wc -l < .env",
        "cat .env*",
        "cat .*",
        "cat .e*",
        "node --env-file=.env x.js",
        `python3 -c "print(open('.env').read())"`,
        `node -e "require('fs').readFileSync('.env', 'utf8')"`,
        'bash -c "cat .env"',
        "sh -lc 'cat .env'",
        "python3 - <<'EOF'\nprint(open('.env').read())\nEOF",
        "node <<EOF\nconsole.log(require('fs').readFileSync('.env.local', 'utf8'))\nEOF",
        "echo $(cat .env)",
        "X=$(cat .env) && echo $X",
        "echo `cat .env`",
        'eval "cat .env"',
        "sudo cat .env",
        "env FOO=1 cat .env",
        "timeout 5 cat .env",
        "grep -r SECRET .",
        "grep -rn SECRET",
        "cd sub && grep -R SECRET .",
        "rg --hidden --no-ignore SECRET",
        "rg -uu SECRET",
        "git diff --no-index .env x",
        "awk 1 .env",
        "diff .env .sample.env",
        "base64 .env",
        "cat <(cat .env)",
        "while read l; do echo $l; done < .env",
    ];
    for (const command of blocked) {
        it(command, () => assert.ok(bash(command), "expected a block"));
    }
});

describe("Bash: mentions and other files are allowed", () => {
    const allowed = [
        'git commit -m "Block .env reads"',
        "git commit -m \"$(cat <<'EOF'\nBlock .env reads (don't read anything in .env)\nEOF\n)\"",
        "cat > notes.md <<'EOF'\nNever read .env or .env.local\nEOF",
        "tee notes.md <<EOF\nsee .env\nEOF",
        'echo "see .env"',
        "printf '%s\\n' .env",
        "ls -a .env",
        "test -f .env && echo yes",
        "[ -f .env ] && echo yes",
        "touch .env",
        "cat .sample.env",
        "cat .envrc",
        'grep -rn "import.meta.env" src',
        "grep -r SECRET --exclude='.env*' .",
        "grep -r --exclude=.env --exclude=.env.local SECRET src",
        "rg SECRET",
        'node -e "console.log(process.env.HOME)"',
        `python3 -c "import os; print(os.environ['HOME'])"`,
        "python3 - <<'EOF'\nimport dotenv\nprint('ok')\nEOF",
        "yarn lint",
        "env | grep PATH",
        "dotenv --help",
        'gh api repos/o/r/issues -f body="never commit .env"',
        "bash scripts/build.sh",
    ];
    for (const command of allowed) {
        it(command, () => assert.equal(bash(command), null));
    }

    it("rg --hidden where every env file is git-ignored", () =>
        assert.equal(bash("rg --hidden SECRET", path.join(root, "sub")), null));
    it("rg --hidden blocked where an env file is not git-ignored", () =>
        assert.ok(bash("rg --hidden SECRET", path.join(root, "exposed"))));

    it("grep -r in a folder with no env file", () =>
        assert.equal(bash("grep -r X .", path.join(root, "clean")), null));
});

describe("Read and Grep tools", () => {
    const tool = (tool_name, tool_input) => check({ tool_name, tool_input, cwd: root });

    it("blocks Read of .env", () =>
        assert.ok(tool("Read", { file_path: path.join(root, ".env") })));
    it("blocks Read of .env.local", () => assert.ok(tool("Read", { file_path: ".env.local" })));
    it("allows Read of .sample.env", () =>
        assert.equal(tool("Read", { file_path: ".sample.env" }), null));
    it("blocks Grep of an env file", () => assert.ok(tool("Grep", { pattern: "S", path: ".env" })));
    it("blocks a Grep glob for env files", () =>
        assert.ok(tool("Grep", { pattern: "S", glob: ".env*" })));
    it("blocks Grep over a folder with an un-ignored env file", () =>
        assert.ok(tool("Grep", { pattern: "S", path: "exposed" })));
    it("allows Grep over a folder whose env files are git-ignored", () =>
        assert.equal(tool("Grep", { pattern: "S", path: "sub" }), null));
    it("allows Grep in src", () => assert.equal(tool("Grep", { pattern: "S", path: "src" }), null));
});
