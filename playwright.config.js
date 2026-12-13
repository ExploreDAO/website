import { defineConfig } from '@playwright/test';

export default defineConfig({
  testMatch: '**/tests/*.spec.js',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:8264' },
  webServer: { command: 'python3 -m http.server 8264 --bind 127.0.0.1 --directory public', port: 8264 },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 950 } } },
    { name: 'mobile', use: { browserName: 'webkit', isMobile: true, hasTouch: true, viewport: { width: 375, height: 812 } } }
  ]
});
