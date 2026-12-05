// Después del build: dist/index.html -> dist/editor.html (nombre más claro).
// Y copia las guías de la IA a dist/: el botón "Copiar instrucción con enlace" las pide al dominio (core/guiaia.js).
import { renameSync, existsSync, copyFileSync } from 'node:fs';
if (existsSync('dist/index.html')) renameSync('dist/index.html', 'dist/editor.html');
for (const f of ['guia-ia.md', 'guia-ia.en.md']) copyFileSync(`docs/${f}`, `dist/${f}`);
console.log('dist/editor.html listo');
