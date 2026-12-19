import { defineConfig } from '@playwright/test';
export default defineConfig({testDir:'tests',testMatch:'e2e.spec.ts',use:{baseURL:'http://127.0.0.1:4173/Gridlock/'},webServer:{command:'npm run build && node scripts/serve-dist.mjs',port:4173,timeout:120000,reuseExistingServer:false}});
