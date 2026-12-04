// AUDITORÍA DEL PANEL DERECHO (ronda de diseño del 2026-12-04, docs/ronda-panel-derecho.html). Abre el editor compilado en un
// Firefox de prueba, en modo Esencial (o Completo con --completo), con una página que tiene cada bloque (su primera variante y
// las 3 historias), y apunta qué enseña el panel al seleccionar la sección, sus cajas con papel propio y un elemento de cada
// tipo: grupos, campos, tarjetas de animación y recetas. Solo lee. Sirve para medir antes/después de tocar el inspector.
// Uso: npm run build && node tools/auditoria-panel.mjs [--completo]   → tests/out/auditoria-panel[-completo].json + resumen
import { writeFileSync, mkdirSync } from 'node:fs';
import { Builder, By } from 'selenium-webdriver';
import { createPage, normalizePage, walk } from '../src/core/tree.js';
import { BLOCKS, createBlock } from '../src/blocks/index.js';
import { opcionesFirefox } from './lib-tests.mjs';
import { abrirEditor, seleccionarNodo } from './inventario-inspector.mjs';

const completo = process.argv.includes('--completo');
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const secciones = [];
for (const b of BLOCKS) {
  const claves = Object.keys(b.variants).filter((k) => !b.variants[k].retirada);
  for (const k of b.id === 'scene' ? claves : [claves[0]]) secciones.push({ bloque: b.id, variante: k, nodo: createBlock(b.id, k) });
}
// orden de una página típica: aviso y navbar arriba, el pie al final
const peso = (s) => ({ aviso: 0, navbar: 1, footer: 3 }[s.bloque] ?? 2);
secciones.sort((a, b) => peso(a) - peso(b));
const pagina = normalizePage({ ...createPage(), children: secciones.map((s) => s.nodo) });

const casos = [];
pagina.children.forEach((sec, i) => {
  const { bloque, variante } = secciones[i];
  casos.push({ bloque, variante, papel: 'sección', nodo: sec });
  const vistos = new Set();
  walk(sec, (n) => {
    if (n === sec) return;
    if (n.type === 'container') {
      const anim = Object.keys(n.animation ?? {});
      const clave = n.name.replace(/\s*\d+$/, '') + ':' + anim.join(',');
      if (vistos.has(clave)) return;
      vistos.add(clave);
      casos.push({ bloque, variante, papel: `caja «${n.name}»${anim.length ? ' [' + anim.join(', ') + ']' : ''}`, nodo: n });
    } else if (!vistos.has(n.type)) { vistos.add(n.type); casos.push({ bloque, variante, papel: `${n.type} «${n.name}»`, nodo: n }); }
  });
});

const LEER = `
  const vis = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const grupos = [...document.querySelectorAll('#inspector details.grupo, #inspector .grupo')].filter(vis).map((g) => ({
    nivel: g.closest('[data-nivel]')?.dataset.nivel ?? '', titulo: (g.querySelector('h3')?.textContent ?? '').trim(),
    campos: [...g.querySelectorAll('label')].filter(vis).map((l) => l.textContent.trim()).filter(Boolean) }));
  const recetas = [...document.querySelectorAll('#inspector section.receta h3')].filter(vis).map((x) => x.textContent.trim());
  const anims = [...document.querySelectorAll('#inspector section.anim')].filter(vis).map((x) => ({ titulo: x.querySelector('h3').textContent.trim(), on: x.classList.contains('on') }));
  return { grupos, recetas, anims, visibles: [...document.querySelectorAll('#inspector input, #inspector select, #inspector textarea, #inspector button')].filter(vis).length };`;

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
const out = [];
try {
  await abrirEditor(d, pagina);
  await d.executeScript(`localStorage.setItem('editor-landings:modo', '${completo ? 'completo' : 'esencial'}')`);
  await d.navigate().refresh(); await esperar(1200);
  for (const c of casos) {
    // un clic de script en un enlace del lienzo navegaría (uno de verdad no): se quitan los href antes de seleccionar
    await d.executeScript(`document.querySelectorAll('#preview a[href]').forEach((a) => a.removeAttribute('href'))`);
    await seleccionarNodo(d, pagina, c.nodo);
    const todo = await d.findElements(By.css('#inspector [data-tab="todo"]'));
    if (todo.length) { await todo[0].click(); await esperar(120); }
    out.push({ bloque: c.bloque, variante: c.variante, papel: c.papel, ...(await d.executeScript(LEER)) });
  }
} finally { await d.quit(); }

mkdirSync('tests/out', { recursive: true });
const archivo = `tests/out/auditoria-panel${completo ? '-completo' : ''}.json`;
writeFileSync(archivo, JSON.stringify(out, null, 1));
const media = Math.round(out.reduce((s, c) => s + c.visibles, 0) / out.length);
const con = (f) => out.filter(f).length;
console.log(`${out.length} piezas (${completo ? 'Completo' : 'Esencial'}) → ${archivo}`);
console.log(`  controles a la vista: media ${media}, mín ${Math.min(...out.map((c) => c.visibles))}, máx ${Math.max(...out.map((c) => c.visibles))}`);
console.log(`  con "Fijo al hacer scroll": ${con((c) => c.grupos.some((g) => g.titulo === 'Fijo al hacer scroll'))}`);
console.log(`  con Carrusel: ${con((c) => c.anims.some((g) => g.titulo === 'Carrusel'))}   con Escena por scroll: ${con((c) => c.anims.some((g) => g.titulo === 'Escena por scroll'))}   con Parallax: ${con((c) => c.anims.some((g) => /Parallax/.test(g.titulo)))}`);
console.log(`  tarjetas de animación por pieza (media): ${(out.reduce((s, c) => s + c.anims.length, 0) / out.length).toFixed(1)}`);
