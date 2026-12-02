import type { ImageMetadata } from "astro";
import { resolve } from "node:path";

const files = import.meta.glob<string>("../assets/clips/*.mp4", {
  eager: true,
  query: "?url",
  import: "default",
});
const firstFrames = import.meta.glob<ImageMetadata>("../assets/clips/*.first.png", {
  eager: true,
  import: "default",
});
const lastFrames = import.meta.glob<ImageMetadata>("../assets/clips/*.last.png", {
  eager: true,
  import: "default",
});
const dir = resolve("src/assets/clips");

export interface ClipMode {
  mode: "light" | "dark" | undefined;
  hevc: string;
  h264: string;
  first: string;
  firstImage: ImageMetadata;
  last: ImageMetadata;
}

function mode(name: string, which?: "light" | "dark"): ClipMode | undefined {
  const file = which === undefined ? name : `${name}-${which}`;
  const h264 = files[`../assets/clips/${file}.mp4`];
  const hevc = files[`../assets/clips/${file}.hevc.mp4`];
  const firstImage = firstFrames[`../assets/clips/${file}.first.png`];
  const last = lastFrames[`../assets/clips/${file}.last.png`];
  if (h264 === undefined) return undefined;
  if (hevc === undefined || firstImage === undefined || last === undefined) {
    throw new Error(`${file} is incomplete: run scripts/encode-clips.sh ${file}`);
  }
  return { mode: which, hevc, h264, first: `${dir}/${file}.first.png`, firstImage, last };
}

export function clip(name: string): ClipMode[] {
  const light = mode(name, "light");
  const dark = mode(name, "dark");
  if (light && dark) return [light, dark];
  const single = mode(name);
  if (!single) throw new Error(`No clip called ${name}: add it to scripts/clips.tsv`);
  return [single];
}
