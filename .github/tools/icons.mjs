// Renders the install icons and the link-preview image (icons/*.png) from favicon.svg and the
// self-hosted font. Run after changing the logo or the tagline. The preview text names no game
// count on purpose, so adding a game never makes it stale.
// Usage (repo root): node .github/tools/icons.mjs   (needs the check tools: see README)
import fs from "node:fs";
import { launchBrowser } from "../checks/lib.mjs";

const TAGLINE = "Puzzles, board games, cards.";
const PROMPT = "no logins, no ads, offline.";

const svg = fs.readFileSync("favicon.svg", "utf8");
const b64 = (f) => fs.readFileSync("fonts/" + f).toString("base64");
const browser = await launchBrowser();
const page = await browser.newPage();

async function shot([w, h], html, file) {
  await page.setViewport({ width: w, height: h });
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "icons/" + file });
}

const plain = (s) => '<body style="margin:0;background:#0f1115">' + svg.replace("<svg ", '<svg width="' + s + '" height="' + s + '" style="display:block" ') + "</body>";
// Maskable: full-bleed background, tiles inside the 80% safe circle.
const mask = (s) => '<body style="margin:0;background:#0f1115;display:grid;place-items:center;width:' + s + "px;height:" + s + 'px">' +
  svg.replace('<rect width="64" height="64" rx="13" fill="#0f1115"/>', "").replace("<svg ", '<svg width="' + Math.round(s * 0.62) + '" height="' + Math.round(s * 0.62) + '" style="display:block" ') + "</body>";

await shot([192, 192], plain(192), "icon-192.png");
await shot([512, 512], plain(512), "icon-512.png");
await shot([512, 512], mask(512), "maskable-512.png");
await shot([180, 180], mask(180), "apple-touch-icon.png");
await shot([1200, 630], `<style>
  @font-face{font-family:F;font-weight:700;src:url(data:font/woff2;base64,${b64("fira-mono-700-latin.woff2")})}
  @font-face{font-family:F;font-weight:400;src:url(data:font/woff2;base64,${b64("fira-mono-400-latin.woff2")})}
  body{margin:0;width:1200px;height:630px;background:#0a0a0a;color:#e8e8e6;font-family:F;display:flex;align-items:center;gap:70px;padding:0 90px;box-sizing:border-box}
  h1{font-size:120px;margin:0;letter-spacing:-0.03em} p{font-size:34px;color:#8a8a85;margin:18px 0 0;line-height:1.35;white-space:nowrap} b{color:#f5c542;font-weight:400}
</style>${svg.replace("<svg ", '<svg width="300" height="300" ')}<div><h1>games</h1><p>${TAGLINE}<br><b>$</b> ${PROMPT}</p></div>`, "og.png");

await browser.close();
console.log("icons/ written.");
