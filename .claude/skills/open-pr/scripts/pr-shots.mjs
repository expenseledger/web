#!/usr/bin/env node
/**
 * Takes PR screenshots by running a scenario against the app on the mock
 * backend, in headless Chromium at phone size (500x667 @2x, touch).
 *
 *   node .claude/skills/open-pr/scripts/pr-shots.mjs <scenario.mjs> <topic>
 *
 * Run it from the worktree root. Images go to <main checkout>/.git/pr-shots/<topic>/.
 * The scenario's default export gets { page, base, shot, hold, drag }.
 * It may also export `accounts`: [{ name, amount, currency }] to add first.
 */
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createServer } from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const TIMEOUT_MS = 90_000;
const [scenarioPath, topic] = process.argv.slice(2);

if (!scenarioPath || !/^[\w.-]+$/.test(topic ?? "") || /^\.+$/.test(topic)) {
    console.error("usage: pr-shots.mjs <scenario.mjs> <topic>  (topic: letters, digits, . _ -)");
    process.exit(2);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const freePort = () =>
    new Promise((resolve, reject) => {
        const probe = createServer();
        probe.on("error", reject);
        probe.listen(0, () => {
            const { port } = probe.address();
            probe.close(() => resolve(port));
        });
    });

const scenario = await import(pathToFileURL(path.resolve(scenarioPath)).href);
const gitDir = execFileSync("git", ["rev-parse", "--git-common-dir"], { encoding: "utf8" }).trim();
const out = path.resolve(gitDir, "pr-shots", topic);
mkdirSync(out, { recursive: true });

const port = await freePort();
const base = `http://localhost:${port}`;
// Run vite directly, not through yarn, so killing it leaves no child behind.
const server = spawn(
    process.execPath,
    ["node_modules/vite/bin/vite.js", "--port", String(port), "--strictPort"],
    {
        env: {
            ...process.env,
            BROWSER: "none",
            VITE_MOCK_AUTH: "true",
            VITE_SERVER_URL: "/mock/graphql",
        },
        stdio: ["ignore", "ignore", "inherit"],
    }
);
const watchdog = setTimeout(() => {
    console.error(`Timed out after ${TIMEOUT_MS / 1000}s.`);
    server.kill();
    process.exit(1);
}, TIMEOUT_MS);

async function waitForServer() {
    for (;;) {
        if (server.exitCode !== null) throw new Error(`vite exited (${server.exitCode})`);
        try {
            await fetch(base);
            return;
        } catch {
            await sleep(200);
        }
    }
}

async function addAccount({ name, amount = 0, currency = "THB" }) {
    const res = await fetch(`${base}/mock/graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            query: "mutation($n: String!, $b: MoneyInput!) { createAccount(name: $n, balance: $b) { id } }",
            variables: { n: name, b: { amount, currency } },
        }),
    });
    const { errors } = await res.json();
    if (errors) throw new Error(`cannot add account ${name}: ${JSON.stringify(errors)}`);
}

const problems = [];
let browser;

try {
    await waitForServer();
    for (const account of scenario.accounts ?? []) await addAccount(account);

    browser = await chromium.launch(
        process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
    );
    const context = await browser.newContext({
        viewport: { width: 500, height: 667 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        serviceWorkers: "block",
    });
    const page = await context.newPage();
    page.on("pageerror", (err) => problems.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => msg.type() === "error" && problems.push(`console: ${msg.text()}`));

    const cdp = await context.newCDPSession(page);
    const touch = (type, point) =>
        cdp.send("Input.dispatchTouchEvent", { type, touchPoints: point ? [point] : [] });
    const centre = async (locator) => {
        await locator.waitFor();
        const box = await locator.boundingBox();
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };

    await scenario.default({
        page,
        base,
        /** Saves <name>.png once animations have had `settle` ms to finish. */
        shot: async (name, { settle = 2500 } = {}) => {
            await page.waitForTimeout(settle);
            const file = path.join(out, `${name}.png`);
            await page.screenshot({ path: file });
            console.log(file);
        },
        /** Presses and holds an element for `ms`. */
        hold: async (locator, ms = 700) => {
            await touch("touchStart", await centre(locator));
            await page.waitForTimeout(ms);
            await touch("touchEnd");
        },
        /** Holds `from`, then drags it to `to`. `midway` runs before the drop. */
        drag: async (from, to, { holdMs = 400, midway } = {}) => {
            const a = await centre(from);
            const b = await centre(to);
            const steps = 12;
            await touch("touchStart", a);
            await page.waitForTimeout(holdMs);
            for (let i = 1; i <= steps; i++) {
                const t = i / steps;
                await touch("touchMove", { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
                await page.waitForTimeout(25);
                if (i === steps / 2) await midway?.();
            }
            await page.waitForTimeout(300);
            await touch("touchEnd");
        },
    });
} catch (err) {
    problems.push(err.stack);
} finally {
    await browser?.close();
    server.kill();
    clearTimeout(watchdog);
}

problems.forEach((p) => console.error(p));
console.log(problems.length ? "\nPR shots failed." : "\nPR shots done.");
process.exit(problems.length ? 1 : 0);
