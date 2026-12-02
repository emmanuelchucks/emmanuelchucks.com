// Generates the pre-blurred four-pane window light mask used by room.astro.
import { Buffer } from "node:buffer";
import sharp from "sharp";

const [w, h, gap, bleed, blur] = [780, 920, 26, 66, 22];
const pw = (w - gap) / 2,
  ph = (h - gap) / 2;
const panes = [
  [0, 0],
  [pw + gap, 0],
  [0, ph + gap],
  [pw + gap, ph + gap],
]
  .map(
    ([x, y]) =>
      `<rect x="${x + bleed}" y="${y + bleed}" width="${pw}" height="${ph}" rx="6" fill="#fff"/>`,
  )
  .join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w + 2 * bleed}" height="${h + 2 * bleed}">
<filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${blur}"/></filter>
<g filter="url(#b)">${panes}</g></svg>`;
await sharp(Buffer.from(svg))
  .resize(Math.round((w + 2 * bleed) / 4))
  .webp({ quality: 80, alphaQuality: 70 })
  .toFile("src/assets/daylight.webp");
console.info(
  "src/assets/daylight.webp",
  (w + 2 * bleed) / w,
  (h + 2 * bleed) / h,
  bleed / w,
  bleed / h,
);
