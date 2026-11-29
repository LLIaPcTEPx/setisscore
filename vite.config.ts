import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Produces a universal static build in `dist/`:
 * - Relative `./assets/...` paths (works on GitHub Pages, subfolders, Live Server, itch.io)
 * - Classic IIFE script placed at the end of `<body>` with no `type="module"` or `crossorigin`
 *   so opening `dist/index.html` directly via `file://` works in Chrome/Edge/Firefox/Safari!
 */
function universalStaticBuildPlugin(): Plugin {
  return {
    name: 'universal-static-build',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml(html) {
      const scriptSrcs: string[] = [];
      let cleaned = html
        // Remove the dev-only root fallback script from compiled dist/index.html
        .replace(/<script id="sci-dev-fallback">[\s\S]*?<\/script>/gi, '')
        // Extract bundled script tags from <head> so we can place them right before </body>
        .replace(
          /<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/gi,
          (_match, src: string) => {
            scriptSrcs.push(src);
            return '';
          }
        )
        // Strip crossorigin attributes so file:// does not trigger CORS blocks
        .replace(/\s+crossorigin(?:="[^"]*")?/gi, '');

      const bodyScripts = scriptSrcs
        .map((src) => `    <script defer src="${src}"></script>`)
        .join('\n');

      cleaned = cleaned.replace('</body>', `${bodyScripts}\n  </body>`);
      return cleaned;
    },
  };
}

export default defineConfig(({ command }) => ({
  base: command === 'build' ? './' : '/',
  plugins: [react(), universalStaticBuildPlugin()],
  build: {
    target: 'es2020',
    modulePreload: false,
    rollupOptions: {
      output: {
        format: 'iife',
        name: 'SetissCoreIncremental',
        inlineDynamicImports: true,
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: true,
  },
}));
