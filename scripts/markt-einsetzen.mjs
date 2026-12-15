// Ersetzt den eingebetteten Marktdaten-Block in einem fertigen HTML (ohne neu zu bauen).
// Aufruf: node scripts/markt-einsetzen.mjs <html-datei> <markt.json>
import { readFileSync, writeFileSync } from 'node:fs';
const [html, json] = process.argv.slice(2);
if (!html || !json) { console.error('Aufruf: node scripts/markt-einsetzen.mjs <html> <markt.json>'); process.exit(1); }
const daten = JSON.parse(readFileSync(json, 'utf8'));
if (!Array.isArray(daten.firmen) || !daten.stand) throw new Error('markt.json braucht "stand" und "firmen"');
const s = readFileSync(html, 'utf8');
const re = /(<script type="application\/json" id="markt-data">)[\s\S]*?(<\/script>)/;
if (!re.test(s)) throw new Error('Block id="markt-data" nicht gefunden');
writeFileSync(html, s.replace(re, (_, a, b) => a + JSON.stringify(daten, null, 1).replace(/</g, '\\u003c') + b));
console.log(`OK: ${daten.firmen.length} Firmen, Stand ${daten.stand}`);
