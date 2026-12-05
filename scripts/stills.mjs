// Draws the home page's still phones: the page's own model (src/phone/phone.js), rendered in a
// headless Chrome with each screenshot on its screen. Run it after the model, a pose or a
// screenshot the home page shows changes: npm run stills.
import { createServer } from "node:http";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { openBrowser, TYPES } from "./chrome.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const OUT = "src/assets/phone";
// The screens the home page shows, in its order.
const SCREENS = ["today", "new-program", "logging", "muscles", "progress", "check-in"];
const [WIDTH, HEIGHT] = [720, 1200];
// The screenshots' size, which the fingerprints' mask has too.
const [SCREEN_WIDTH, SCREEN_HEIGHT] = [640, 1428];

/**
 * The CSS transform that lays a screen-sized box, with its origin at the top left, onto the four
 * `corners` (top left, top right, bottom right, bottom left) in perspective.
 */
function perspective(corners) {
  // The homography from the unit square to the corners (Heckbert's square-to-quad).
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners;
  const [sx, sy] = [x0 - x1 + x2 - x3, y0 - y1 + y2 - y3];
  const [dx1, dy1, dx2, dy2] = [x1 - x2, y1 - y2, x3 - x2, y3 - y2];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  const [a, b, c] = [x1 - x0 + g * x1, x3 - x0 + h * x3, x0];
  const [d, e, f] = [y1 - y0 + g * y1, y3 - y0 + h * y3, y0];
  // Then scaled from the unit square to the screen's size.
  const [wide, high] = [SCREEN_WIDTH, SCREEN_HEIGHT];
  const column = [a / wide, d / wide, 0, g / wide, b / high, e / high, 0, h / high, 0, 0, 1, 0, c, f, 0, 1];
  return `matrix3d(${column.map((n) => Number(n.toPrecision(8))).join(",")})`;
}

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/**
 * How strongly the still's fingerprints show across the screen, as a CSS mask over the same box:
 * faintly everywhere and most in the window's pane, which lies where the live phone's shaders put
 * it (phone.js, WINDOW) for a screen `turned` so. Like the live phone's, they are at most 1.8
 * times the mask's grey.
 */
function paneMask(turned) {
  // `across` runs from the screen's lower left corner to its upper right, as in the shaders.
  const start = -(0.882 - 0.401 * turned);
  const length = 0.8 + 0.45;
  const angle = (Math.atan2(0.8 / SCREEN_WIDTH, 0.45 / SCREEN_HEIGHT) * 180) / Math.PI;
  const shown = (across) => 1.8 * (0.04 + 0.3 * smooth(-0.08, 0, across) * (1 - smooth(0.13, 0.2, across)));
  const stops = [-0.08, -0.04, 0, 0.13, 0.165, 0.2].map(
    (across) => `rgb(0 0 0 / ${shown(across).toFixed(3)}) ${(((across - start) / length) * 100).toFixed(2)}%`,
  );
  return `linear-gradient(${angle.toFixed(2)}deg, ${stops.join(", ")})`;
}

const server = createServer((request, response) => {
  const path = normalize(decodeURI(new URL(request.url, "http://site").pathname)).slice(1);
  const served = /^(scripts\/stills\.html|src\/phone\/|src\/assets\/shots\/|node_modules\/three\/)/.test(path);
  if (!served || !existsSync(join(ROOT, path))) return response.writeHead(404).end();
  response.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" });
  response.end(readFileSync(join(ROOT, path)));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const browser = await openBrowser();
try {
  await browser.visit(`http://127.0.0.1:${server.address().port}/scripts/stills.html`);
  const draw = async (name, pose, theme, shot) => {
    const { url, ...place } = await browser.run((...args) => window.still(...args), pose, theme, WIDTH, HEIGHT, shot);
    writeFileSync(join(ROOT, OUT, `${name}.png`), Buffer.from(url.split(",")[1], "base64"));
    console.log(`${OUT}/${name}.png`);
    return place;
  };
  for (const screen of SCREENS) {
    // Today is what the page opens on, and holds the live phone's place: it stands as the model
    // does then.
    const pose = screen === "today" ? "open" : "front";
    const { corners, turned } = await draw(`phone-${screen}-dark`, pose, "dark", `/src/assets/shots/shot-${screen}-dark.png`);
    // Where Today's still puts its screen, in the still's pixels, for the fingerprints that
    // Home.astro lays over it.
    if (screen === "today") {
      writeFileSync(join(ROOT, OUT, "screen-open.json"), `${JSON.stringify({ transform: perspective(corners), mask: paneMask(turned) }, null, 2)}\n`);
      console.log(`${OUT}/screen-open.json`);
    }
  }
} finally {
  await browser.close();
  server.close();
}
