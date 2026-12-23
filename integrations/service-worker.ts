/** Writes dist/sw.js: src/sw.ts, with the list of files that the page needs to open without a network. */
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

/**
 * The scene and its words. Screens of the app are saved as the visitor sees them (src/sw.ts), clips
 * never are, and stills are for browsers without WebGL. Help opens in flight too.
 */
const KEPT = [/^(?:en\/)?(?:privacy\/|support\/)?index\.html$/, /^_astro\/[^/]+\.(?:css|js)$/, /^_astro\/fonts\/.+\.woff2$/, /^_astro\/(?:close|near|far)-\w+\..+\.webp$/, /^_astro\/(?:day|night)\..+\.webp$/];

/** A file of dist, as the address that Cloudflare Pages serves it at. */
const address = (file: string) => `/${file.replace(/(^|\/)index\.html$/, '$1')}`;

export default function serviceWorker(): AstroIntegration {
  return {
    name: 'planar:service-worker',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const entries = await readdir(root, { recursive: true, withFileTypes: true });
        const files = entries
          .filter((entry) => entry.isFile())
          .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/'))
          .filter((file) => KEPT.some((pattern) => pattern.test(file)))
          .sort();

        const hash = createHash('sha256');
        let bytes = 0;
        for (const file of files) {
          const content = await readFile(join(root, file));
          bytes += content.length;
          hash.update(file).update(content);
        }
        const source = await readFile(new URL('../src/sw.ts', import.meta.url), 'utf8');
        const code = stripTypeScriptTypes(source).replace(/^\s*\/\/\/ <reference.*$/m, '');
        await writeFile(new URL('sw.js', dir), `const VERSION = ${JSON.stringify(hash.digest('hex').slice(0, 12))};\nconst FILES = ${JSON.stringify(files.map(address))};\n${code}`);
        logger.info(`${files.length} files kept for offline visits, ${Math.round(bytes / 1024)} kB`);
      },
    },
  };
}
