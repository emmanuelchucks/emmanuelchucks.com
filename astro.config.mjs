import { defineConfig, sharpImageService } from "astro/config";

export default defineConfig({
  site: "https://emmanuelchucks.com",
  output: "static",
  // Emit flat .html files so Cloudflare serves extensionless paths without trailing-slash redirects.
  build: { format: "file" },
  trailingSlash: "never",
  // Keep 4:4:4 chroma for sharp UI text in WebP and faster AVIF encodes in dev.
  image: { service: sharpImageService({ webp: { smartSubsample: true }, avif: { effort: 2 } }) },
});
