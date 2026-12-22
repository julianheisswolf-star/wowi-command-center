/**
 * Baut die App als eine einzige HTML-Datei zum Ausprobieren im Browser: node scripts/vorschau.mjs [Ordner des Web-Exports] [Zieldatei]
 * Vorher `npm run build:web` ausführen. Der nachladbare Barcode-Teil der Kamera bleibt weg, die Vorschau nutzt keine Kamera.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [quelle = 'dist', ziel = 'dist/vorschau.html'] = process.argv.slice(2);
const js = join(quelle, '_expo/static/js/web'), datei = readdirSync(js).find((n) => n.startsWith('entry-'));
const TYP = { ttf: 'font/ttf', png: 'image/png' };
const code = readFileSync(join(js, datei), 'utf8')
  .replace(/"(\/assets\/[^"\\]+\.(ttf|png))"/g, (_, pfad, art) => JSON.stringify(`data:${TYP[art]};base64,${readFileSync(join(quelle, pfad)).toString('base64')}`))
  .replace(/<\/script/gi, '<\\/script');
const html = readFileSync(join(quelle, 'index.html'), 'utf8')
  .replace(/<script src="[^"]+" defer><\/script>/, () => `<script>${code}</script>`)
  .replace('initial-scale=1, shrink-to-fit=no', 'initial-scale=1')
  .replace('</title>', '</title><meta name="claude:search" content="WOWI SALES: Vorschau einer Vertriebs-App mit Beispieldaten. Zeigt Umsatzziel als Ring, Provision, Kalender, Aufgaben und Kennzahlen im dunklen iPhone-Design.">')
  .replace('</style>', 'body{background:#000}</style>');
if (/(?:src|href)="\//.test(html.slice(0, 3000))) throw new Error('Es ist noch ein externer Verweis übrig.');
writeFileSync(ziel, html);
console.log(`${ziel}: ${(html.length / 1e6).toFixed(1)} MB`);
