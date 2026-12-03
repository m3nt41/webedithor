// Genera docs/referencia-json.md: el formato JSON de una página, sacado del código (src/core/referencia.js).
// Uso: npm run gen:referencia   (correrlo al añadir o cambiar animaciones, estilos permitidos o iconos;
// tests/referencia.mjs avisa si el archivo se quedó viejo)
import { writeFileSync, mkdirSync } from 'node:fs';
import { referenciaMarkdown, EJEMPLO } from '../src/core/referencia.js';

mkdirSync('docs', { recursive: true });
writeFileSync('docs/referencia-json.md', referenciaMarkdown());
writeFileSync('docs/ejemplo-pagina.json', JSON.stringify(EJEMPLO, null, 2) + '\n');
console.log('docs/referencia-json.md y docs/ejemplo-pagina.json generados');
