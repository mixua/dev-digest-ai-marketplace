import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const CSP =
  "default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'";

// Build-only: Vite dev injects an inline React-refresh preamble that the CSP would block.
const csp = (): Plugin => ({
  name: 'catalog-csp',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
  ],
});

export default defineConfig({
  base: '/dev-digest-ai-marketplace/',
  plugins: [react(), csp()],
  build: { assetsInlineLimit: 0 },
  test: { environment: 'jsdom' },
});
