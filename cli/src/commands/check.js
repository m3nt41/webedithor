// webedithor check <page.json> [--json] [--strict]
// Dice qué haría el editor con un JSON escrito a mano o por una IA: qué se abre tal cual, qué se descartaría y por qué,
// con el sitio exacto ("page.children[1].animation.tresd.effect") y lo que sí vale. Usa el MISMO validador que el editor
// (src/core/validar.js, que compara la entrada con lo que deja normalizePage). Los mensajes salen en español, como la
// guía y la referencia (docs/referencia-json.md).
import { readFileSync } from 'node:fs';
import { validarPagina } from '../lib/editor.js';
import { CliError } from '../lib/errors.js';
import { rojo, amarillo, gris, negrita, verde } from '../lib/fmt.js';

export default {
  name: 'check',
  summary: 'Validate a page JSON written by hand or by an AI (what would be dropped and why)',
  usage: 'check <page.json> [--json] [--strict]',
  options: {
    json: { type: 'boolean' },
    strict: { type: 'boolean' },
  },
  help: `Options:
  --json     Print the result as JSON (for agents, CI and scripts)
  --strict   Treat warnings as failures (exit code 1)

Exit code: 0 = the page opens as written, 1 = errors (or warnings with --strict), 2 = bad usage.

Errors stop the page from opening (wrong structure, repeated ids). Warnings are things the editor would
silently drop or that would have no effect (unknown styles, invalid animation options, a deck with one card…).
Each one says where it is and what is valid instead. Messages are in Spanish, like the AI guide.
Format reference: docs/referencia-json.md in the repository.`,
  run(values, [archivo, extra]) {
    if (extra !== undefined) throw new CliError('expected one <page.json>. Usage: webedithor check <page.json> [--json] [--strict]', 2);
    if (!archivo) throw new CliError('missing <page.json>. Usage: webedithor check <page.json>', 2);
    let texto, datos;
    try { texto = readFileSync(archivo, 'utf8'); } catch (e) { throw new CliError(`cannot read "${archivo}": ${e.code === 'ENOENT' ? 'file not found' : e.message}`); }
    texto = texto.replace(/^\uFEFF/, ''); // algunos editores guardan UTF-8 con BOM
    try { datos = JSON.parse(texto); } catch (e) {
      if (values.json) { console.log(JSON.stringify({ file: archivo, ok: false, errores: [{ donde: '', ruta: '', mensaje: `JSON inválido: ${e.message}` }], avisos: [] }, null, 2)); return 1; }
      throw new CliError(`"${archivo}" is not valid JSON: ${e.message}`);
    }
    const r = validarPagina(datos);
    const fallo = r.errores.length > 0 || (values.strict && r.avisos.length > 0);
    if (values.json) { console.log(JSON.stringify({ file: archivo, ...r }, null, 2)); return fallo ? 1 : 0; }

    console.log(negrita(`WebEdiThor check — ${archivo}`));
    if (!r.errores.length && !r.avisos.length) { console.log(verde('\nTodo bien: la página se abre tal cual, sin descartar nada.')); return 0; }
    const linea = (p, etiqueta) => `  ${etiqueta}  ${p.ruta}\n         ${p.mensaje}\n         ${gris(p.donde)}`;
    for (const p of r.errores) console.log(linea(p, rojo('ERROR')));
    for (const p of r.avisos) console.log(linea(p, amarillo('AVISO')));
    console.log(`\n${r.errores.length} error(es), ${r.avisos.length} aviso(s)`);
    return fallo ? 1 : 0;
  },
};
