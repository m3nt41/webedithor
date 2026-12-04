// "Este bloque" (P2 de docs/ronda-panel-derecho.html, m3nt41 2026-12-04): al pinchar la SECCIÓN de una historia, unas preguntas,
// unas pestañas o una galería con filtro, arriba del panel sale una tarjeta con los mandos que la definen aunque vivan en una
// caja de dentro (el imán de la historia vivía en la caja «Historia» y no se encontraba). Escribe en esa caja (nada duplicado),
// "Añadir otro" pone un paso más sin salir de la sección (un Ctrl+Z lo quita) e "Ir a" selecciona la caja. En Esencial, en el
// editor real.
// Ejecutar: npm run build && node tests/este-bloque.mjs
import assert from 'node:assert/strict';
import { Builder } from 'selenium-webdriver';
import { createPage, normalizePage, walk } from '../src/core/tree.js';
import { createBlock } from '../src/blocks/index.js';
import { cajasDelBloque } from '../src/core/contexto.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
import { abrirEditor, seleccionarNodo, LS } from '../tools/inventario-inspector.mjs';

let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK  ', m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- Sin navegador: qué cajas definen cada bloque ----
const grupos = (s) => cajasDelBloque(s).map((x) => x.grupo).join(',');
v(grupos(createBlock('scene', 'fija')) === 'historia', 'historia: la caja «Historia»');
v(grupos(createBlock('faq')) === 'acordeon' && grupos(createBlock('tabs')) === 'pestanas' && grupos(createBlock('gallery', 'filtro')) === 'filtro', 'preguntas, pestañas y galería con filtro');
v(grupos(createBlock('navbar')) === '' && grupos(createBlock('hero')) === '' && grupos(createBlock('gallery')) === '', 'navbar, hero y galería sin efecto: sin tarjeta');
v(cajasDelBloque(cajasDelBloque(createBlock('faq'))[0].caja).length === 0, 'solo en secciones');

// ---- En el editor ----
const pagina = normalizePage({ ...createPage(), children: [createBlock('navbar'), createBlock('scene', 'fija'), createBlock('faq')] });
const [nav, hist, faq] = pagina.children;
let caja = cajasDelBloque(hist)[0].caja;
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
const guardada = async () => JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`));
const nodoEn = (pg, id) => { let r = null; walk(pg, (n) => { if (n.id === id) r = n; }); return r; };
const poner = (css, valor) => d.executeScript(`const s = document.querySelector(arguments[0]); s.value = arguments[1]; s.dispatchEvent(new Event('input', { bubbles: true }))`, css, valor);
const tarjeta = () => d.executeScript(`const c = document.querySelector('#inspector .este-bloque');
  return c && { grupo: c.dataset.grupoBloque, destino: c.dataset.destino, titulo: c.querySelector('h3').textContent, campos: [...c.querySelectorAll('[data-a]')].map((x) => x.dataset.a + '=' + x.value), visible: c.getClientRects().length > 0 }`);
const seleccionado = () => d.executeScript(`return document.querySelector('#inspector [data-name]')?.value`);
try {
  await abrirEditor(d, pagina);
  await d.executeScript(`localStorage.setItem('editor-landings:modo', 'esencial')`); await d.navigate().refresh(); await esperar(1000);

  await seleccionarNodo(d, pagina, hist);
  let t = await tarjeta();
  v(t && t.grupo === 'historia' && t.destino === caja.id && t.visible && t.campos.includes('historia.effect=fija') && t.campos.includes('historia.iman=si'), `la sección de la historia enseña "Este bloque" con el efecto y el imán: ${JSON.stringify(t)}`);
  for (const tab of ['estilo', 'movimiento']) {
    await d.executeScript(`document.querySelector('#inspector [data-tab="${tab}"]')?.click()`); await esperar(150);
    v((await tarjeta())?.visible, `se ve también en la pestaña ${tab}`);
  }

  // escribir: en la caja, no en la sección
  const antesSeccion = JSON.stringify(nodoEn(await guardada(), hist.id).animation ?? {});
  await poner('#inspector .este-bloque [data-a="historia.iman"]', 'no'); await esperar(700);
  let pg = await guardada();
  v(nodoEn(pg, caja.id).animation.historia.iman === 'no' && JSON.stringify(nodoEn(pg, hist.id).animation ?? {}) === antesSeccion, 'el imán se apaga en la caja «Historia» y la sección no cambia');
  await poner('#inspector .este-bloque [data-a="historia.effect"]', 'destapa'); await esperar(700);
  pg = await guardada();
  // desde F1 (core/bloque.js) cambiar cómo se cuenta cambia la forma del bloque entero: la caja es otra (se busca de nuevo)
  caja = cajasDelBloque(nodoEn(pg, hist.id))[0].caja;
  v(caja.animation.historia.effect === 'destapa' && caja.animation.historia.iman === 'no', 'cambiar cómo se cuenta (Se destapa) desde la sección; el imán apagado sigue apagado');
  v((await tarjeta())?.campos.includes('historia.effect=destapa'), 'la tarjeta se redibuja con lo nuevo');

  // añadir otro paso sin salir de la sección; un Ctrl+Z lo quita
  const nombreSec = await seleccionado();
  await d.executeScript(`document.querySelector('#inspector [data-anadir-igual]').click()`); await esperar(700);
  pg = await guardada();
  const pasos = nodoEn(pg, caja.id).children;
  v(pasos.length === 5 && pasos[4].name === pasos[3].name && pasos[4].id !== pasos[3].id, `"Añadir otro igual": 5 pasos, se llama como los demás (${pasos.map((p) => p.name).join(', ')})`);
  v(await seleccionado() === nombreSec, 'sigue seleccionada la sección');
  v(/5/.test(await d.executeScript(`return document.querySelector('#inspector .este-pie span').textContent`)), 'el contador dice 5');
  await d.executeScript(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }))`); await esperar(700);
  v(nodoEn(await guardada(), caja.id).children.length === 4, 'un Ctrl+Z quita el paso añadido');

  // ir a la caja
  await d.executeScript(`document.querySelector('#inspector .este-pie [data-sel]').click()`); await esperar(500);
  v(await seleccionado() === caja.name && !(await tarjeta()), `"Ir a su caja" selecciona «${caja.name}» (y en la caja no se repite la tarjeta)`);

  // preguntas sí; navbar no
  await seleccionarNodo(d, pagina, faq);
  t = await tarjeta();
  v(t?.grupo === 'acordeon' && t.campos.length >= 1, `preguntas: ${JSON.stringify(t?.campos)}`);
  await seleccionarNodo(d, pagina, nav);
  v(!(await tarjeta()), 'el navbar no tiene tarjeta (lo suyo, Fijo y Menú, ya está en su propio panel)');
  const errores = await d.executeScript('return window.__err ?? []');
  v(!errores.length, 'sin errores de JS');
} finally { await d.quit(); }

console.log(`\n${ok} comprobaciones OK`);
