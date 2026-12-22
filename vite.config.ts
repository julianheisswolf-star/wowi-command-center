import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { configDefaults, defineConfig } from 'vitest/config';

/**
 * Bettet src/data/markt.json als <script type="application/json" id="markt-data"> ein.
 * Die tägliche Aktualisierung ersetzt nur diesen Block im fertigen HTML, ohne neu zu bauen.
 */
const marktDaten = (): Plugin => ({
  name: 'markt-daten',
  transformIndexHtml(html) {
    const json = readFileSync(new URL('./src/data/markt.json', import.meta.url), 'utf8').trim().replace(/</g, '\\u003c');
    return html.replace('<!--MARKT-DATA-->', `<script type="application/json" id="markt-data">${json}</script>`);
  },
});

// Ein einziges HTML ohne externe Dateien: läuft als claude.ai-Artifact, lokal oder auf jedem Webspace.
export default defineConfig({ plugins: [marktDaten(), viteSingleFile()], build: { outDir: 'dist' }, test: { exclude: [...configDefaults.exclude, 'apps/**'] } });
