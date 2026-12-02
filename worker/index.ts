// Cloudflare Static Assets answers Range requests with the whole file, which breaks Safari video playback.
// Media paths hit this Worker first (`run_worker_first` in wrangler.jsonc) to serve proper 206 byte ranges.

interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 200 || request.method !== "GET") return asset;
    const file = await asset.blob();
    const headers = new Headers(asset.headers);
    headers.set("Accept-Ranges", "bytes");
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    const range = byteRange(request.headers.get("Range"), file.size);
    if (range === "whole") return new Response(file, { headers });
    if (range === "outside") {
      headers.set("Content-Range", `bytes */${file.size}`);
      return new Response(null, { status: 416, headers });
    }
    const [start, end] = range;
    headers.set("Content-Range", `bytes ${start}-${end}/${file.size}`);
    return new Response(file.slice(start, end + 1), { status: 206, headers });
  },
};

export function byteRange(
  header: string | null,
  size: number,
): [number, number] | "whole" | "outside" {
  const { first = "", last = "" } =
    header?.match(/^bytes=(?<first>\d*)-(?<last>\d*)$/)?.groups ?? {};
  if (first === "" && last === "") return "whole";
  if (first === "") {
    const suffix = Number(last);
    return suffix === 0 ? "outside" : [Math.max(size - suffix, 0), size - 1];
  }
  const start = Number(first);
  if (start >= size) return "outside";
  const end = last === "" ? size - 1 : Math.min(Number(last), size - 1);
  return end < start ? "whole" : [start, end];
}
