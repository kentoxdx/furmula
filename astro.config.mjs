// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// SITE_URL is set per environment in Vercel (Production: https://f1guide.site).
// Preview falls back to its own deploy URL (pages are noindex there anyway); local builds use localhost.
// canonical / sitemap / OG URLs must derive from Astro.site — never hard-code the domain.
const site =
  process.env.SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:4321');

// Files kept in public/ on purpose (the user decides whether to delete them) but which the
// site must not ship: an unused 45 MB model and the old logo that resembled the official one.
const UNSHIPPED_PUBLIC_FILES = ['models/main.glb', 'F1logo.png'];

/** @returns {import('astro').AstroIntegration} */
function stripUnusedPublicFiles() {
  return {
    name: 'strip-unused-public-files',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const outDir = fileURLToPath(dir);
        await Promise.all(UNSHIPPED_PUBLIC_FILES.map((file) => rm(`${outDir}/${file}`, { force: true })));
      },
    },
  };
}

export default defineConfig({
  site,
  base: '/',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never' },
  server: { port: 4321 },
  // No Markdown code blocks on this site; Shiki's inline styles would conflict with the CSP.
  markdown: { syntaxHighlight: false },
  integrations: [
    sitemap({
      filter: (page) => !/\/404\/?$/.test(page),
    }),
    stripUnusedPublicFiles(),
  ],
  security: {
    csp: {
      algorithm: 'SHA-256',
      directives: [
        "default-src 'self'",
        "img-src 'self' data: blob:",
        "font-src 'self'",
        "connect-src 'self' blob:",
        "media-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "manifest-src 'self'",
      ],
      scriptDirective: { resources: ["'self'"] },
      styleDirective: { resources: ["'self'"] },
    },
  },
  vite: {
    plugins: [tailwindcss()],
    build: {
      // three.module.js (~680 kB) is a lazily imported chunk used only by the 3D scenes.
      chunkSizeWarningLimit: 800,
    },
  },
});
