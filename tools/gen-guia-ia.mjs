// Genera docs/guia-ia.md (la misma guía que copia el botón "Copiar guía para IA"), su versión en inglés
// docs/guia-ia.en.md (a esas dos apunta el botón "Copiar instrucción con enlace", desde GitHub) y docs/plan-ejemplo.json.
// Uso: node tools/gen-guia-ia.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { guiaIA } from '../src/core/guiaia.js';
import { ejemplosPlan } from '../src/core/guiaia-ejemplos.js';

mkdirSync('docs', { recursive: true });
writeFileSync('docs/guia-ia.md', guiaIA());

// En inglés: proceso aparte, porque el idioma se decide una sola vez al cargar (se finge un navegador en inglés)
const codigo = `globalThis.window = { localStorage: { getItem: () => 'en' }, navigator: { language: 'en' } };
  const { guiaIA } = await import('./src/core/guiaia.js'); process.stdout.write(guiaIA());`;
const en = spawnSync(process.execPath, ['--input-type=module', '-e', codigo], { encoding: 'utf8' });
if (en.status !== 0) throw new Error(en.stderr);
writeFileSync('docs/guia-ia.en.md', en.stdout);

// Plan de ejemplo: el primero de la guía (cafetería, landing completa con efectos y todos los textos propios).
writeFileSync('docs/plan-ejemplo.json', JSON.stringify(ejemplosPlan()[0], null, 2) + '\n');
console.log('docs/guia-ia.md, docs/guia-ia.en.md y docs/plan-ejemplo.json generados');
