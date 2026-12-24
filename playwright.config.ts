import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  // Use the installed Google Chrome rather than downloading a browser.
  use: { baseURL: 'http://127.0.0.1:4173', channel: 'chrome' },
  webServer: {
    command: 'npx --yes http-server dist-examples -p 4173 -c-1 --silent',
    url: 'http://127.0.0.1:4173/vanilla-html/',
    reuseExistingServer: true,
  },
});
