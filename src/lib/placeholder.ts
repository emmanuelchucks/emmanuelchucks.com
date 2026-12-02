import type { ImageMetadata } from "astro";
import sharp from "sharp";

const made = new Map<string, Promise<string>>();

export function placeholderOf(path: string): Promise<string> {
  let url = made.get(path);
  if (url === undefined) {
    url = (async () => {
      const buf = await sharp(path)
        .resize(16, 16, { fit: "inside" })
        .webp({ quality: 25 })
        .toBuffer();
      return `data:image/webp;base64,${buf.toString("base64")}`;
    })();
    made.set(path, url);
  }
  return url;
}

/** Astro records an imported image's source file on it, not enumerable; without one there's no placeholder. */
export async function placeholderFor(image: ImageMetadata): Promise<string | undefined> {
  const path = (image as ImageMetadata & { fsPath?: string }).fsPath;
  if (path === undefined) return undefined;
  return placeholderOf(path.split("?")[0] ?? path);
}
