#!/usr/bin/env node
/**
 * UI check: starts the dev server on the in-memory API v3 with a mock signed-in
 * user, opens each screen in headless Chromium at phone size, saves a
 * screenshot per screen and fails on page errors or console errors.
 *
 *   yarn ui-check                     # every main screen
 *   yarn ui-check /report /more       # only these routes
 *   yarn ui-check --base http://localhost:3000   # use a server you started
 *                                     # (it must run with the mock env below)
 *
 * Screenshots go to .ui-check/ (git-ignored). Set CHROMIUM_PATH to use a
 * Chromium other than Playwright's own (run `npx playwright install chromium`
 * once otherwise).
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const DEFAULT_ROUTES = [
    "/",
    "/more",
    "/report",
    "/account/setting",
    "/category/setting",
    "/page/setting",
    // "/account/:id/transactionList" is added with the first mock account.
];
const PORT = 3100;
const OUT = ".ui-check";

const args = process.argv.slice(2);
const baseIdx = args.indexOf("--base");
const givenBase = baseIdx >= 0 ? args.splice(baseIdx, 2)[1] : undefined;
const routes = args.length ? args : DEFAULT_ROUTES;

async function startServer() {
    // Run vite directly: killing yarn would leave vite running on the port.
    const vite = ["node_modules/vite/bin/vite.js", "--port", String(PORT), "--strictPort"];
    const server = spawn(process.execPath, vite, {
        env: {
            ...process.env,
            BROWSER: "none",
            VITE_MOCK_AUTH: "true",
            VITE_SERVER_URL: "/mock/graphql",
        },
        stdio: ["ignore", "pipe", "pipe"],
    });
    process.on("exit", () => server.kill()); // also when startup fails
    let log = "";
    const ready = new Promise((resolve, reject) => {
        const onData = (chunk) => {
            log += chunk;
            if (log.includes(`localhost:${PORT}`)) resolve();
        };
        server.stdout.on("data", onData);
        server.stderr.on("data", onData);
        server.on("exit", (code) => reject(new Error(`vite exited (${code}):\n${log}`)));
        setTimeout(() => reject(new Error(`vite did not start in 60s:\n${log}`)), 60_000);
    });
    await ready;
    return server;
}

async function firstAccountRoute(base) {
    try {
        const res = await fetch(`${base}/mock/graphql`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: "{ accounts(first: 1) { edges { node { id } } } }" }),
        });
        const id = (await res.json()).data?.accounts?.edges?.[0]?.node?.id;
        return id ? `/account/${id}/transactionList` : undefined;
    } catch {
        return undefined;
    }
}

const server = givenBase ? undefined : await startServer();
const base = givenBase ?? `http://localhost:${PORT}`;
let failed = false;

try {
    if (!args.length) {
        const route = await firstAccountRoute(base);
        if (route) routes.push(route);
    }

    mkdirSync(OUT, { recursive: true });
    const browser = await chromium.launch(
        process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
    );
    const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        serviceWorkers: "block",
    });

    for (const route of routes) {
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
        page.on("console", (msg) => {
            if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
        });

        await page.goto(base + route, { waitUntil: "networkidle", timeout: 30_000 });
        await page
            .getByText("Loading...", { exact: true })
            .waitFor({ state: "detached", timeout: 10_000 })
            .catch(() => errors.push("still showing Loading... after 10s"));
        await page.waitForTimeout(500); // let page transitions settle

        const landed = new URL(page.url()).pathname;
        if (landed !== route) errors.push(`redirected to ${landed}`);

        const file = path.join(
            OUT,
            `${route.replace(/\W+/g, "_").replace(/^_|_$/g, "") || "home"}.png`
        );
        await page.screenshot({ path: file, fullPage: true });

        failed ||= errors.length > 0;
        console.log(`${errors.length ? "FAIL" : "ok  "} ${route} -> ${file}`);
        errors.forEach((e) => console.log(`     ${e}`));
        await page.close();
    }

    await browser.close();
} catch (err) {
    failed = true;
    console.error(err);
} finally {
    server?.kill();
}

console.log(failed ? "\nUI check failed." : "\nUI check passed.");
process.exit(failed ? 1 : 0);
