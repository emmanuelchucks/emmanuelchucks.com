# emmanuelchucks.com

Personal site at [emmanuelchucks.com](https://emmanuelchucks.com) — a static [Astro](https://astro.build) site served via Cloudflare Workers static assets, with a small Worker (`worker/index.ts`) handling HTTP byte-range requests for video and audio clips.

## Requirements

- Node.js 26 (`devEngines` in `package.json`, `.node-version`)
- pnpm 12 (`packageManager` in `package.json`)

## Scripts

```sh
pnpm install
pnpm dev             # Astro dev server
pnpm build           # build static site to dist/
pnpm check           # Vite+ lint, format, and TypeScript
pnpm test            # Playwright tests against wrangler dev (Chromium, Firefox, WebKit)
pnpm lighthouse      # Lighthouse CI against dist/
pnpm deploy          # build and deploy with Wrangler
```

## License

Code is licensed under the [MIT License](LICENSE). Personal writing, images, videos, portrait, and CV (`public/cv.pdf`) are all rights reserved.
