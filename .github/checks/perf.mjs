// Performance checks: every daily puzzle builds its board fast enough for a phone. For each
// game using Gamekit.puzzlePage, this times generate() on the next DAYS days of real daily
// seeds plus RANDOM random-board seeds, at every level, and fails if any single board takes
// longer than BUDGET_MS. Phones run about 4x slower than CI, so the budget leaves room.
// Usage (repo root): node .github/checks/perf.mjs [game ...]
import { startServer, launchBrowser } from "./lib.mjs";
import fs from "node:fs";

const DAYS = 60, RANDOM = 40, BUDGET_MS = 600;
const only = process.argv.slice(2);
const games = fs.readdirSync(".").filter((d) => fs.existsSync(d + "/game.js") && fs.readFileSync(d + "/game.js", "utf8").includes("Gamekit.puzzlePage(")).sort();

const { server, base } = await startServer();
const browser = await launchBrowser();
const failures = [];

for (const game of games) {
  if (only.length && !only.includes(game)) continue;
  const page = await browser.newPage();
  // Catch the options each page hands to the shell, so its generate() can be called directly.
  await page.evaluateOnNewDocument((g) => {
    localStorage.setItem("man:seen:" + g, "1");
    let kit;
    Object.defineProperty(window, "Gamekit", {
      configurable: true,
      get: () => kit,
      set: (v) => { kit = v; const real = v.puzzlePage; v.puzzlePage = (opts) => { window.__opts = opts; return real(opts); }; },
    });
  }, game);
  await page.goto(base + "/" + game + "/", { waitUntil: "load" });
  await page.waitForFunction(() => window.__opts && !document.querySelector('[aria-busy="true"]'), { timeout: 60000 });
  const res = await page.evaluate((DAYS, RANDOM) => {
    const o = window.__opts, K = window.Gamekit, levels = o.levels || ["easy", "medium", "hard"], out = {};
    const t0 = Date.parse(K.todayISO() + "T00:00:00Z");
    for (const level of levels) {
      const times = [];
      let worst = null;
      const time = (label, fn) => { const s = performance.now(); fn(); const ms = performance.now() - s; times.push(ms); if (!worst || ms > worst.ms) worst = { ms, label }; };
      for (let d = 0; d < DAYS; d++) {
        const date = new Date(t0 + d * 864e5).toISOString().slice(0, 10);
        const seed = K.hashStr(date + "|" + level + "|" + o.id);
        time(date, () => o.generate(level, seed, Math.floor(Date.parse(date) / 864e5)));
      }
      for (let k = 1; k <= RANDOM; k++) { const seed = Math.imul(k, 2654435761) >>> 0; time("seed " + seed, () => o.generate(level, seed)); }
      times.sort((a, b) => a - b);
      out[level] = { median: times[times.length >> 1], max: worst.ms, worst: worst.label };
    }
    return out;
  }, DAYS, RANDOM);
  const parts = [];
  for (const [level, r] of Object.entries(res)) {
    parts.push(level + " " + Math.round(r.median) + "/" + Math.round(r.max) + " ms");
    if (r.max > BUDGET_MS) failures.push(game + " " + level + ": " + Math.round(r.max) + " ms for " + r.worst + " (budget " + BUDGET_MS + " ms)");
  }
  const slow = Object.values(res).some((r) => r.max > BUDGET_MS);
  console.log((slow ? "FAIL " : "ok   ") + game.padEnd(14) + " median/max: " + parts.join(", "));
  await page.close();
}

await browser.close();
server.close();
if (failures.length) {
  console.error("\n" + failures.length + " board(s) over budget:\n" + failures.join("\n"));
  process.exit(1);
}
