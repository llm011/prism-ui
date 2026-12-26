import { defineConfig } from '@playwright/test';

// PRISM_E2E_PORT lets a local run pick another port when 4173 is busy (for
// example while another worktree's dev server is running); CI keeps 4173.
const port = process.env.PRISM_E2E_PORT ?? '4173';
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests/e2e',
  // Use the installed Google Chrome rather than downloading a browser.
  use: { baseURL, channel: 'chrome' },
  webServer: {
    command: `npx --yes http-server dist-examples -p ${port} -c-1 --silent`,
    url: `${baseURL}/vanilla-html/`,
    reuseExistingServer: true,
  },
});
