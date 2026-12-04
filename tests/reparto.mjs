// "Dónde: la caja entera o cada uno" (2026-12-04, m3nt41): un Tinte en la caja de enlaces del navbar pintaba la caja entera.
// En las tarjetas de ratón (Al pasar el mouse, Al presionar, 3D) de una caja con una fila o lista de cosas iguales sale
// "Dónde": por defecto "Cada botón o enlace (4)", que escribe en todos los hijos a la vez (UN paso de deshacer); "La caja
// entera" escribe en la caja. Elegir "Dónde" no escribe nada. En Esencial (el modo de m3nt41), en el editor real.
// Ejecutar: npm run build && node tests/reparto.mjs
import assert from 'node:assert/strict';
import { Builder } from 'selenium-webdriver';
import { createPage, normalizePage, walk } from '../src/core/tree.js';
import { createBlock } from '../src/blocks/index.js';
import { exportHTML } from '../src/export/exporter.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
import { abrirEditor, seleccionarNodo, LS } from '../tools/inventario-inspector.mjs';

let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK  ', m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const pagina = normalizePage({ ...createPage(), children: [createBlock('navbar'), createBlock('hero')] });
let enlaces = null; walk(pagina, (n) => { if (!enlaces && n.type === 'container' && n.children.filter((h) => h.type === 'button').length >= 2) enlaces = n; });
const ids = enlaces.children.map((h) => h.id);

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
const guardada = async () => JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`));
const hoverDe = (pg) => { const r = {}; walk(pg, (n) => { if (n.id === enlaces.id || ids.includes(n.id)) r[n.id] = n.animation?.hover?.effect ?? null; }); return r; };
const poner = (css, valor) => d.executeScript(`const s = document.querySelector(arguments[0]); s.value = arguments[1]; s.dispatchEvent(new Event('input', { bubbles: true }))`, css, valor);
try {
  await abrirEditor(d, pagina);
  await d.executeScript(`localStorage.setItem('editor-landings:modo', 'esencial')`); await d.navigate().refresh(); await esperar(1000);
  await seleccionarNodo(d, pagina, enlaces);
  await d.executeScript(`document.querySelector('#inspector [data-tab="movimiento"]').click()`); await esperar(200);
  const panel = await d.executeScript(`const c = document.querySelector('#inspector section.anim[data-grupo="hover"]'); const s = c?.querySelector('[data-donde]');
    return c && { opciones: [...s.options].map((o) => o.textContent), elegido: s.value, reparto: c.dataset.reparto?.split(',').length ?? 0 }`);
  v(panel && panel.elegido === 'cada' && /4/.test(panel.opciones[0]) && panel.reparto === 4, `la caja de enlaces ofrece "Dónde" con "cada uno" por defecto: ${JSON.stringify(panel)}`);

  // Tinte en "cada enlace": los 4 enlaces, la caja no
  await poner('#inspector [data-a="hover.effect"]', 'tint'); await esperar(700);
  let h = hoverDe(await guardada());
  v(ids.every((id) => h[id] === 'tint') && h[enlaces.id] === null, `Tinte en cada enlace y no en la caja: ${JSON.stringify(Object.values(h))}`);
  v(await d.executeScript(`return document.querySelector('#inspector section.anim[data-grupo="hover"]').classList.contains('on') && document.querySelector('#inspector [data-a="hover.effect"]').value === 'tint'`), 'la tarjeta lee lo de los enlaces (encendida, Tinte)');

  // un solo deshacer quita los 4
  await d.executeScript(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }))`); await esperar(700);
  h = hoverDe(await guardada());
  v(Object.values(h).every((x) => x === null), `un Ctrl+Z quita el efecto de los 4 a la vez: ${JSON.stringify(Object.values(h))}`);

  // "La caja entera": elegirlo no escribe; poner el efecto sí, solo en la caja
  await seleccionarNodo(d, pagina, enlaces);
  await d.executeScript(`document.querySelector('#inspector [data-tab="movimiento"]').click()`); await esperar(200);
  const antes = JSON.stringify(await guardada());
  await poner('#inspector [data-donde="hover"]', 'caja'); await esperar(500);
  v(JSON.stringify(await guardada()) === antes, 'elegir "Dónde" no escribe nada');
  await poner('#inspector [data-a="hover.effect"]', 'tint'); await esperar(700);
  h = hoverDe(await guardada());
  v(h[enlaces.id] === 'tint' && ids.every((id) => h[id] === null), 'con "La caja entera", solo la caja');
  const errores = await d.executeScript('return window.__err ?? []');
  v(!errores.length, 'sin errores de JS');
} finally { await d.quit(); }

// El export de "cada enlace": cada enlace lleva su hover (la caja, nada)
const pg = JSON.parse(JSON.stringify(pagina));
walk(pg, (n) => { if (ids.includes(n.id)) n.animation = { hover: { effect: 'tint', duration: 0.15 } }; });
const html = exportHTML(normalizePage(pg));
v((html.match(/:hover/g) ?? []).length >= 4, 'export: los 4 enlaces llevan su hover');

console.log(`\n${ok} comprobaciones OK`);
