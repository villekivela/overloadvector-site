// Bakes the fingerprints on the home page's phone screen into src/assets/phone/smudges.webp, from
// ambientCG's Fingerprints003 (CC0 1.0, https://ambientcg.com/view?id=Fingerprints003). Give it
// the roughness map of the 2K JPG download:
//
//   npm run smudges -- Fingerprints003_2K-JPG_Roughness.jpg
//
// The mask is the screen's size, 640 by 1428 like the screenshots, in grey: white is a print.
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const [source] = process.argv.slice(2);
if (!source) {
  console.error("usage: npm run smudges -- <Fingerprints003_2K-JPG_Roughness.jpg>");
  process.exit(1);
}
const OUT = fileURLToPath(new URL("../src/assets/phone/smudges.webp", import.meta.url));

const [W, H] = [640, 1428];
const MM = W / 65.6; // pixels per millimetre of screen
const RADIUS = 7.3 * MM; // the screen's corner
// One tile is about 80 mm across, so each print comes out fingertip sized.
const TILE = Math.round(80 * MM);

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const tile = await sharp(source).greyscale().resize(TILE, TILE, { kernel: "lanczos3" }).raw().toBuffer();
const mask = Buffer.alloc(W * H);
for (let y = 0; y < H; y++) {
  // More where a thumb works the screen, the lower two thirds, less near the top.
  const where = 0.35 + 0.65 * smooth(0.15, 0.6, y / H);
  for (let x = 0; x < W; x++) {
    let v = where * smooth(0.12, 0.85, tile[(y % TILE) * TILE + (x % TILE)] / 255);
    // Nothing past the screen's rounded corners.
    const cx = Math.min(Math.max(x, RADIUS), W - RADIUS);
    const cy = Math.min(Math.max(y, RADIUS), H - RADIUS);
    const d = Math.hypot(x - cx, y - cy);
    if (d > RADIUS - 1) v *= Math.max(0, RADIUS - d);
    mask[y * W + x] = Math.round(Math.min(1, v) * 255);
  }
}
const { size } = await sharp(mask, { raw: { width: W, height: H, channels: 1 } })
  .webp({ quality: 80, effort: 6 })
  .toFile(OUT);
console.log(`${OUT}: ${(size / 1024).toFixed(0)} KB`);
