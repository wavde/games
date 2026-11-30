// Inventory checks: everything that describes the collection agrees with the games that exist.
// The games are the folders holding index.html + game.js; from those, this checks:
//  - the hub has one card per game, section counts match their cards, and the README and hub
//    list the same sections in the same order with the same games
//  - every "<number> games" / "all <n> pages" / "all <n> daily puzzles" claim (hub, README,
//    docs, ROADMAP, manifest) matches the real count
//  - README has one lineup row per game and docs/games.md one build-notes row per game
//  - every page's canonical/og:url, description == og:description, body class, and manual id
//  - each daily puzzle has a play-through plan and each online game an online check
//  - every check script runs in CI and has a README row
//  - no em or en dashes in any tracked text file
//  - the GitHub "About" description states the right count and has no dashes either
//    (set GITHUB_TOKEN to avoid API rate limits; offline runs skip it with a warning)
// Usage (repo root): node .github/checks/inventory.mjs
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const SITE = "https://wavde.github.io/games/";
const REPO = process.env.GITHUB_REPOSITORY || "wavde/games";
const fails = [];
const fail = (m) => fails.push(m);
const read = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
  "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const word = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? "-" + ONES[n % 10] : ""));
const WORDS = new Map(Array.from({ length: 100 }, (_, n) => [word(n), n]));

const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter(Boolean);
const games = fs.readdirSync(".").filter((d) => fs.existsSync(d + "/index.html") && fs.existsSync(d + "/game.js")).sort();
const N = games.length;
const same = (label, got, want) => {
  const a = [...got].sort(), b = [...want].sort();
  const missing = b.filter((x) => !a.includes(x)), extra = a.filter((x) => !b.includes(x));
  const dup = got.filter((x, i) => got.indexOf(x) !== i);
  if (missing.length) fail(label + ": missing " + missing.join(", "));
  if (extra.length) fail(label + ": unknown " + extra.join(", "));
  if (dup.length) fail(label + ": listed twice " + [...new Set(dup)].join(", "));
};

// Hub: sections, cards, counts.
const hub = read("index.html");
const hubSections = [...hub.matchAll(/<section class="group"[\s\S]*?<\/section>/g)].map((m) => {
  const s = m[0], title = /<h2[^>]*>([^<]+?) <span class="count">(\d+)<\/span>/.exec(s);
  return { title: title[1], count: +title[2], games: [...s.matchAll(/<a class="card" href="([\w-]+)\/"/g)].map((x) => x[1]) };
});
for (const s of hubSections) if (s.count !== s.games.length) fail("hub: " + s.title + " says " + s.count + " but has " + s.games.length + " cards");
same("hub cards", hubSections.flatMap((s) => s.games), games);

// README lineup: same sections, order, games, and counts as the hub.
const readme = read("README.md");
const lineup = readme.slice(readme.indexOf("## The lineup"), readme.indexOf("\n## ", readme.indexOf("## The lineup") + 5));
const readmeSections = [...lineup.matchAll(/### (.+?) \((\d+)\)\n[\s\S]*?(?=\n### |$)/g)].map((m) => ({
  title: m[1], count: +m[2], games: [...m[0].matchAll(/^\| [^|]* \| \*\*\[([\w-]+)\]/gm)].map((x) => x[1]),
}));
for (const s of readmeSections) if (s.count !== s.games.length) fail("README: " + s.title + " says " + s.count + " but lists " + s.games.length);
same("README rows", readmeSections.flatMap((s) => s.games), games);
const order = (ss) => ss.map((s) => s.title + ": " + s.games.join(" ")).join("\n");
if (order(readmeSections) !== order(hubSections)) fail("README lineup and hub sections differ (titles, order, or games)");

// docs/games.md: one build-notes row per game.
const docs = read("docs/games.md");
const notes = docs.slice(docs.indexOf("## Build notes"));
same("docs/games.md build notes", [...notes.matchAll(/^\| \*\*([\w-]+)\*\* \|/gm)].map((m) => m[1]), games);
const speed = docs.slice(docs.indexOf("## Generation speed"), docs.indexOf("\n## ", docs.indexOf("## Generation speed") + 5));
same("docs/games.md generation speed table", [...speed.matchAll(/^\| ([\w-]+) \| \d/gm)].map((m) => m[1]),
  games.filter((g) => read(g + "/game.js").includes("Gamekit.puzzlePage(")));

// Count claims in prose. A number before "games" must be a real count: all games, a section,
// the online games, or the daily ones.
const dailyCount = games.filter((g) => read(g + "/game.js").includes("Gamekit.puzzlePage(")).length;
const onlineCount = games.filter((g) => read(g + "/game.js").includes("Net.attach(")).length;
const dailyCards = (hub.match(/<a class="card"[^>]*data-daily/g) || []).length;
const REAL = new Set([N, onlineCount, dailyCount, dailyCards, ...hubSections.map((s) => s.count)]);
const CLAIMS = { "README.md": readme, "ROADMAP.md": read("ROADMAP.md"), "docs/games.md": docs, "index.html": hub, "manifest.json": read("manifest.json") };
const wordRe = new RegExp("\\b(" + [...WORDS.keys()].sort((a, b) => b.length - a.length).join("|") + ")\\b([\\w ,&-]{0,40}?)\\bgames\\b", "gi");
function checkClaims(label, text) {
  for (const m of text.matchAll(wordRe)) {
    const n = WORDS.get(m[1].toLowerCase());
    if (n > 2 && !REAL.has(n)) fail(label + ': says "' + m[0] + '" but no part of the collection has ' + n + " games (there are " + N + ")");
  }
  for (const m of text.matchAll(/\ball (\d+) (pages|games|daily puzzles)\b/gi)) {
    const want = { pages: N + 1, games: N, "daily puzzles": dailyCount }[m[2].toLowerCase()];
    if (+m[1] !== want) fail(label + ': says "' + m[0] + '" but the real number is ' + want);
  }
}
for (const [f, t] of Object.entries(CLAIMS)) checkClaims(f, t);
const lede = /<p class="lede">(.*?)<\/p>/.exec(hub)[1];
for (const [label, text] of [["hub lede", lede], ["manifest", JSON.parse(read("manifest.json")).description], ["README intro", readme.split("\n").find((l) => /games built with/.test(l)) || ""]]) {
  if (!new RegExp("\\b" + word(N) + "\\b", "i").test(text)) fail(label + ' should say "' + word(N) + '" games: ' + text.slice(0, 90));
}

// Pages.
const meta = (html, attr, key) => (new RegExp("<meta " + attr + '="' + key + '" content="([^"]*)"').exec(html) || [])[1];
for (const page of ["", ...games]) {
  const f = (page ? page + "/" : "") + "index.html", html = read(f), url = SITE + (page ? page + "/" : "");
  const canon = (/<link rel="canonical" href="([^"]+)"/.exec(html) || [])[1];
  if (canon !== url) fail(f + ": canonical " + canon + " should be " + url);
  if (meta(html, "property", "og:url") !== url) fail(f + ": og:url should be " + url);
  if (!meta(html, "name", "description") || meta(html, "name", "description") !== meta(html, "property", "og:description")) fail(f + ": description and og:description differ");
  if (page && !new RegExp('<body class="g-' + page + '"').test(html)) fail(f + ": body class should be g-" + page);
  if (page && !html.includes('<template id="man-' + page + '">')) fail(f + ": no manual template man-" + page);
}

// Test coverage for features that have a dedicated check.
const plays = read(".github/checks/play.mjs"), online = read(".github/checks/online.mjs");
const hasKey = (src, g) => new RegExp("^\\s+(\"" + g + "\"|" + g + "):", "m").test(src) || new RegExp("BANKED = \\{[^}]*\\b" + g + ":").test(src);
for (const g of games) {
  const js = read(g + "/game.js");
  if (js.includes("Gamekit.puzzlePage(") && !hasKey(plays, g)) fail(g + ": daily puzzle with no play-through plan in play.mjs");
  if (js.includes("Net.attach(") && !hasKey(online, g)) fail(g + ": online play with no entry in online.mjs");
}

// Every check script runs in CI and is documented in the README's checks table.
const workflow = read(".github/workflows/checks.yml");
for (const f of fs.readdirSync(".github/checks").filter((f) => f.endsWith(".mjs") && f !== "lib.mjs" && !f.startsWith("eslint"))) {
  if (!workflow.includes("node .github/checks/" + f)) fail(".github/workflows/checks.yml doesn't run " + f);
  if (!readme.includes("| `" + f + "` |")) fail("README checks table has no row for " + f);
}

// No em or en dashes in tracked text.
for (const f of tracked) {
  if (/\.(png|woff2|ico)$/.test(f) || !fs.existsSync(f)) continue;
  const lines = fs.readFileSync(f, "utf8").split("\n");
  lines.forEach((l, i) => { if (/[\u2013\u2014]/.test(l)) fail(f + ":" + (i + 1) + ": em/en dash: " + l.trim().slice(0, 80)); });
}

// GitHub repository description (lives in GitHub settings, not in a file).
try {
  const headers = { "User-Agent": "games-inventory-check", Accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
  // INVENTORY_DESCRIPTION stands in for the live description when testing this check.
  let desc = process.env.INVENTORY_DESCRIPTION;
  if (desc === undefined) {
    const res = await fetch("https://api.github.com/repos/" + REPO, { headers });
    if (!res.ok) throw new Error("HTTP " + res.status);
    desc = (await res.json()).description || "";
  }
  if (/[\u2013\u2014]/.test(desc)) fail("GitHub description has an em/en dash: " + desc);
  checkClaims("GitHub description", desc);
  if (!new RegExp("\\b" + word(N) + "\\b", "i").test(desc)) fail('GitHub description should say "' + word(N) + '" games: ' + desc);
} catch (e) {
  if (process.env.CI) fail("couldn't read the GitHub description: " + e.message);
  else console.warn("warning: skipped the GitHub description check (" + e.message + ")");
}

if (fails.length) {
  console.error(fails.length + " inventory problem(s):\n" + fails.join("\n"));
  process.exit(1);
}
console.log("Inventory: " + N + " games in " + hubSections.length + " sections; hub, README, docs, manifest, pages, tests, and GitHub description agree.");
