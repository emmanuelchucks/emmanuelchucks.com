// Lint and format settings for `vp check`. Astro builds with its own Vite config (astro.config.mjs).
import {
  baseToolingConfig,
  browserRuntimeConfig,
  composeConfig,
  playwrightTestLint,
  TEST_FILES,
} from "@kasoa/vite-plus-config";

export default composeConfig(baseToolingConfig, browserRuntimeConfig, {
  lint: {
    overrides: [
      { files: [...TEST_FILES], ...playwrightTestLint },
      { files: ["**/*.astro"], globals: { Astro: "readonly" } },
    ],
  },
});
