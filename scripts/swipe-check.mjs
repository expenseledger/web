#!/usr/bin/env node
/**
 * Swipe check: starts the dev server on the in-memory API v3, opens Home at
 * phone size and swipes the account carousel. Each swipe must move exactly
 * one account: forward (finger to the left) to the next one, back to the
 * previous one, wrapping around. Runs with 2 accounts, then 3, because
 * Swiper's loop mode misbehaves with few slides.
 *
 *   yarn swipe-check
 *   yarn swipe-check --base http://localhost:3000   # a server you started
 *                                                   # with the mock env
 *
 * The jsdom tests replace Swiper with a plain list, so only a real browser
 * shows swipe behavior. On failure a screenshot goes to .ui-check/.
 * CHROMIUM_PATH works as in scripts/ui-check.mjs.
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const PORT = 3101;
const OUT = ".ui-check";
const SWIPES = 4;

const args = process.argv.slice(2);
const baseIdx = args.indexOf("--base");
const givenBase = baseIdx >= 0 ? args[baseIdx + 1] : undefined;

async function startServer() {
    const server = spawn("yarn", ["vite", "--port", String(PORT), "--strictPort"], {
        env: {
            ...process.env,
            BROWSER: "none",
            VITE_MOCK_AUTH: "true",
            VITE_SERVER_URL: "/mock/graphql",
        },
        stdio: ["ignore", "pipe", "pipe"],
        // Its own process group, so stopServer also ends vite, not just yarn.
        detached: true,
    });
    let log = "";
    await new Promise((resolve, reject) => {
        const onData = (chunk) => {
            log += chunk;
            if (log.includes(`localhost:${PORT}`)) resolve();
        };
        server.stdout.on("data", onData);
        server.stderr.on("data", onData);
        server.on("exit", (code) => reject(new Error(`vite exited (${code}):\n${log}`)));
        setTimeout(() => reject(new Error(`vite did not start in 60s:\n${log}`)), 60_000);
    });
    return server;
}

function stopServer(server) {
    try {
        process.kill(-server.pid, "SIGTERM");
    } catch {
        // already gone
    }
}

async function gql(base, query, variables) {
    const res = await fetch(`${base}/mock/graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables }),
    });
    const json = await res.json();
    if (json.errors) throw new Error(JSON.stringify(json.errors));
    return json.data;
}

const accountIds = async (base) =>
    (await gql(base, "{ accounts(first: 50) { edges { node { id } } } }")).accounts.edges.map(
        (e) => e.node.id
    );

/** Deletes or adds THB accounts until the mock has exactly `count`. */
async function setAccountCount(base, count) {
    let ids = await accountIds(base);
    for (const id of ids.slice(count)) {
        await gql(base, "mutation ($id: ID!) { deleteAccount(id: $id) }", { id });
    }
    for (let i = ids.length; i < count; i++) {
        await gql(
            base,
            "mutation ($name: String!, $balance: MoneyInput!) { createAccount(name: $name, balance: $balance) { id } }",
            { name: `Swipe ${i + 1}`, balance: { amount: 0, currency: "THB" } }
        );
    }
    ids = await accountIds(base);
    if (ids.length !== count) throw new Error(`wanted ${count} accounts, have ${ids.length}`);
}

/** The carousel's selected account: its position and the name on its card. */
const selected = (page) =>
    page.evaluate(() => {
        const swiper = document.querySelector(".swiper")?.swiper;
        const card = document.querySelector(".swiper-slide-active");
        return { idx: swiper?.realIndex, name: card?.innerText.split("\n")[0] };
    });

/** Drags across the carousel; direction -1 moves the finger left (next account). */
async function swipe(page, box, direction) {
    const y = box.y + box.height / 2;
    const start = box.x + box.width / 2 - direction * 120;
    await page.mouse.move(start, y);
    await page.mouse.down();
    await page.mouse.move(start + direction * 240, y, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(700); // the slide transition is 300ms
}

async function checkCarousel(browser, base, count) {
    const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        serviceWorkers: "block",
    });
    const page = await context.newPage();
    const errors = [];

    await page.goto(base + "/", { waitUntil: "networkidle", timeout: 30_000 });
    await page.getByText("Loading...", { exact: true }).waitFor({ state: "detached" });
    await page.locator(".swiper-slide-active").waitFor();
    await page.waitForTimeout(500); // let the page transition settle

    const box = await page.locator(".swiper").boundingBox();
    let current = await selected(page);
    const seen = [current.name];

    for (const [label, direction, step] of [
        ["forward", -1, 1],
        ["back", 1, -1],
    ]) {
        for (let i = 0; i < SWIPES; i++) {
            await swipe(page, box, direction);
            const next = await selected(page);
            const want = (current.idx + step + count) % count;
            if (next.idx !== want) {
                errors.push(
                    `${label} swipe ${i + 1}: from ${current.name} (#${current.idx}) ` +
                        `landed on ${next.name} (#${next.idx}), wanted #${want}`
                );
            }
            current = next;
            seen.push(current.name);
        }
    }

    if (errors.length) {
        mkdirSync(OUT, { recursive: true });
        await page.screenshot({ path: `${OUT}/swipe-${count}-accounts.png` });
    }
    await context.close();
    console.log(`${errors.length ? "FAIL" : "ok  "} ${count} accounts: ${seen.join(" → ")}`);
    errors.forEach((e) => console.log(`     ${e}`));
    return errors.length === 0;
}

const server = givenBase ? undefined : await startServer();
const base = givenBase ?? `http://localhost:${PORT}`;
let failed = false;

try {
    const browser = await chromium.launch(
        process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
    );
    for (const count of [2, 3]) {
        await setAccountCount(base, count);
        failed = !(await checkCarousel(browser, base, count)) || failed;
    }
    await browser.close();
} catch (err) {
    failed = true;
    console.error(err);
} finally {
    if (server) stopServer(server);
}

console.log(failed ? "\nSwipe check failed." : "\nSwipe check passed.");
process.exit(failed ? 1 : 0);
