const { chromium } = require("@playwright/test");

module.exports = {
  ci: {
    collect: {
      staticDistDir: "./dist",
      url: [
        "http://localhost/index.html",
        "http://localhost/work/staff-chat.html",
        "http://localhost/work/kontena.html",
        "http://localhost/work/celebrant-and-vendors.html",
        "http://localhost/work/groqdictate.html",
        "http://localhost/work/datameter.html",
        "http://localhost/work/terminal-call.html",
        "http://localhost/writing/benchmarking-ui-taste.html",
        "http://localhost/writing/assistant-evals.html",
        "http://localhost/writing/groqdictate.html",
      ],
      chromePath: process.env.CHROME_PATH ?? chromium.executablePath(),
      numberOfRuns: 3,
      settings: { chromeFlags: "--headless=new --no-sandbox" },
    },
    assert: {
      assertMatrix: [
        {
          matchingUrlPattern: ".*",
          assertions: {
            "categories:performance": ["error", { minScore: 1, aggregationMethod: "median" }],
            "categories:accessibility": ["error", { minScore: 1, aggregationMethod: "median" }],
            "categories:best-practices": ["error", { minScore: 1, aggregationMethod: "median" }],
            "categories:seo": ["error", { minScore: 1, aggregationMethod: "median" }],
            "cumulative-layout-shift": [
              "error",
              { maxNumericValue: 0, aggregationMethod: "median" },
            ],
          },
        },
        {
          matchingUrlPattern: String.raw`/index\.html$`,
          assertions: {
            "resource-summary:script:size": ["error", { maxNumericValue: 0 }],
            "resource-summary:total:size": ["error", { maxNumericValue: 51_200 }],
          },
        },
      ],
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci" },
  },
};
