// BLOQUE = CONTENIDO + FORMA (ronda del modelo, F0 + F1: docs/ronda-modelo.html, m3nt41 2026-12-04).
// F0: cada sección nueva sabe de qué bloque y forma salió (content.bloque) y las viejas se reconocen por su forma.
// F1: cambiar de forma conserva lo escrito (por papeles), los retoques y lo que no cabe (vuelve al regresar). En el editor,
// elegir cómo se cuenta una historia cambia la forma del bloque entero: el caso de m3nt41 (Foto fija → Se apilan dejaba los
// pasos con forma de foto fija y el texto no se veía). Un solo Ctrl+Z.
// Ejecutar: npm run build && node tests/bloque.mjs
import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder } from 'selenium-webdriver';
import { BLOCKS, createBlock } from '../src/blocks/index.js';
import { createPage, normalizePage, walk } from '../src/core/tree.js';
import { bloqueDe, cambiarForma, formasDe, formaDeHistoria } from '../src/core/bloque.js';
import { exportHTML } from '../src/export/exporter.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
import { abrirEditor, seleccionarNodo, LS } from '../tools/inventario-inspector.mjs';

let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK  ', m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const textos = (s) => { const r = []; walk(s, (n) => { if (n.type !== 'section' && typeof n.content?.text === 'string') r.push(n.content.text); }); return r; };
const buscar = (raiz, f) => { let r = null; walk(raiz, (n) => { if (!r && f(n)) r = n; }); return r; };

// ---------------- Node ----------------
v(JSON.stringify(createBlock('scene', 'fija').content.bloque) === '{"id":"scene","forma":"fija","estilo":"editorial"}', 'F0: un bloque nuevo apunta de dónde sale');
v(createBlock('faq', 'no-existe').content.bloque.forma === 'claro', 'una forma desconocida se crea (y se apunta) como la primera');
{
  const pg = normalizePage({ ...createPage(), children: [
    { ...createBlock('faq'), content: { bloque: { id: 'faq<x>', forma: 'claro' } } },
    { ...createBlock('faq'), content: { bloque: { id: 'faq', forma: 'claro', sobra: [{ tipo: 'button', text: 'a', href: 'javascript:alert(1)' }, { tipo: 'script', text: 'b' }, { tipo: 'image', src: 'https://x.com/a.jpg' }] } } },
  ] });
  v(!pg.children[0].content.bloque, 'un bloque con un id raro se descarta al abrir');
  const sobra = pg.children[1].content.bloque.sobra;
  v(sobra.length === 2 && !sobra[0].href && sobra[1].src, `lo guardado pasa los mismos filtros que un botón o una foto: ${JSON.stringify(sobra)}`);
  v(!exportHTML(pg).includes('"bloque"') && !exportHTML(pg).includes('sobra'), 'no viaja al HTML exportado');
}

let total = 0, reconocidas = 0, pares = 0;
const fallos = [];
for (const b of BLOCKS) {
  const fs = formasDe(b.id).map((f) => f.forma);
  for (const f of fs) { total++; const s = createBlock(b.id, f); delete s.content.bloque; if (bloqueDe(s)?.id === b.id) reconocidas++; else fallos.push(`${b.id}/${f}`); }
  for (const a of fs) for (const z of fs) {
    if (a === z) continue;
    pares++;
    const s = createBlock(b.id, a); let i = 0;
    walk(s, (n) => { if (typeof n.content?.text === 'string') n.content.text = `M${i++}`; });
    const antes = textos(s);
    const n = cambiarForma(s, z, 'editorial');
    const ids = new Set(); let dup = false; walk(n, (x) => { if (ids.has(x.id)) dup = true; ids.add(x.id); });
    const guardados = (x) => (x.content.bloque.sobra ?? []).map((y) => y.text);
    const vuelta = cambiarForma(n, a, 'editorial');
    const perdidos = antes.filter((t) => ![...textos(n), ...guardados(n)].includes(t));
    const noVuelven = antes.filter((t) => ![...textos(vuelta), ...guardados(vuelta)].includes(t));
    normalizePage({ ...createPage(), children: [n, vuelta].map((x, k) => ({ ...x, id: x.id + k })) });
    if (perdidos.length || noVuelven.length || dup || n.id !== s.id || n.content.bloque.forma !== z) fallos.push(`${b.id} ${a}→${z}: perdidos ${perdidos} / no vuelven ${noVuelven} / ids repetidos ${dup}`);
  }
}
v(reconocidas === total, `F0: las ${total} formas sin marca se reconocen por su forma (${fallos.filter((x) => !x.includes(' ')).join(', ')})`);
v(!fallos.some((x) => x.includes(' ')), `F1: ${pares} cambios de forma (todas las parejas de los ${BLOCKS.length} bloques) sin perder un texto, de ida y de vuelta, ids únicos y página válida`);

{
  const s = createBlock('scene', 'fija');
  const caja = buscar(s, (n) => n.animation?.historia);
  caja.animation.historia.iman = 'no';
  const titulo = buscar(caja.children[0], (n) => n.type === 'heading');
  titulo.content.text = 'Compramos en Tarrazú'; titulo.styles.base.color = '#a33';
  caja.children[2].animation = { hover: { effect: 'tint' } };
  const n = cambiarForma(s, formaDeHistoria('apila'), 'editorial');
  const c2 = buscar(n, (x) => x.animation?.historia);
  v(n.content.bloque.forma === 'apiladas' && c2.animation.historia.effect === 'apila', 'historia: Se apilan es la forma «apiladas»');
  v(c2.children.every((p) => p.styles.base.display === 'grid' && p.styles.base.background), 'los pasos toman la forma de tarjeta (rejilla y fondo propio)');
  const t2 = buscar(c2.children[0], (x) => x.type === 'heading');
  v(t2.content.text === 'Compramos en Tarrazú' && t2.styles.base.color === '#a33', 'lo escrito y el color retocado viajan');
  v(c2.animation.historia.iman === 'no' && c2.children[2].animation?.hover?.effect === 'tint', 'el imán apagado y el efecto de ratón del paso 3 también');
  s.name = 'Cómo trabajamos'; s.content.anchor = 'proceso';
  const n2 = cambiarForma(s, 'destapa', 'editorial');
  v(n2.name === 'Cómo trabajamos' && n2.content.anchor === 'proceso' && n2.id === s.id, 'la sección se queda con su id, su nombre y su ancla');
}
{ // lo que no cabe se guarda y vuelve: servicios (3 cajas de 2 piezas) → lista (3 de 3) y al revés
  const s = createBlock('hero', 'foto'); let i = 0;
  walk(s, (n) => { if (typeof n.content?.text === 'string') n.content.text = `H${i++}`; });
  const corto = cambiarForma(s, 'oscuro', 'editorial');
  const vuelta = cambiarForma(corto, 'foto', 'editorial');
  v(corto.content.bloque.sobra?.length > 0 && JSON.stringify(textos(vuelta)) === JSON.stringify(textos(s)), `hero foto → oscuro guarda ${corto.content.bloque.sobra?.length} textos que no caben y vuelven al regresar`);
}

// ---------------- Firefox: el editor (Esencial) ----------------
const pagina = normalizePage({ ...createPage(), children: [createBlock('navbar'), createBlock('scene', 'fija'), createBlock('faq')] });
const hist = pagina.children[1];
const caja0 = buscar(hist, (n) => n.animation?.historia);
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
const guardada = async () => JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`));
const poner = (css, valor) => d.executeScript(`const s = document.querySelector(arguments[0]); s.value = arguments[1]; s.dispatchEvent(new Event('input', { bubbles: true }))`, css, valor);
try {
  await abrirEditor(d, pagina);
  await d.executeScript(`localStorage.setItem('editor-landings:modo', 'esencial')`); await d.navigate().refresh(); await esperar(1000);
  const antes = await guardada();
  await seleccionarNodo(d, pagina, hist);
  await poner('#inspector .este-bloque [data-a="historia.effect"]', 'apila'); await esperar(800);
  let pg = await guardada();
  let sec = pg.children.find((x) => x.id === hist.id);
  let caja = buscar(sec, (n) => n.animation?.historia);
  v(sec.content.bloque.forma === 'apiladas' && caja.animation.historia.effect === 'apila' && caja.children.every((p) => p.styles.base.display === 'grid'), 'editor: «Tarjetas que se apilan» desde la sección cambia la forma entera');
  v(JSON.stringify(textos(sec)) === JSON.stringify(textos(antes.children[1])), 'con los mismos textos');
  v(await d.executeScript(`return document.querySelector('#inspector [data-name]').value`) === hist.name && await d.executeScript(`return document.querySelector('#inspector .este-bloque [data-a="historia.effect"]').value`) === 'apila', 'sigue seleccionada la sección y la tarjeta dice Se apilan');
  await d.executeScript(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }))`); await esperar(800);
  v(JSON.stringify(await guardada()) === JSON.stringify(antes), 'un Ctrl+Z deja la página exactamente como estaba');

  // desde la caja de la historia (su propia tarjeta en Animación): se sigue en la caja nueva
  await seleccionarNodo(d, pagina, caja0);
  await d.executeScript(`document.querySelector('#inspector [data-tab="movimiento"]')?.click()`); await esperar(200);
  await poner('#inspector section.anim[data-grupo="historia"] [data-a="historia.effect"]', 'destapa'); await esperar(800);
  pg = await guardada(); sec = pg.children.find((x) => x.id === hist.id); caja = buscar(sec, (n) => n.animation?.historia);
  v(sec.content.bloque.forma === 'destapa' && caja.children.every((p) => p.styles.base.apilar === 'si'), 'desde la caja: Se destapa (texto sobre la foto)');
  v(await d.executeScript(`return document.querySelector('#inspector [data-name]').value`) === caja.name && await d.executeScript(`return document.querySelector('#inspector section.anim[data-grupo="historia"] [data-a="historia.effect"]').value`) === 'destapa', 'y queda seleccionada la caja de la historia nueva');
  v(!(await d.executeScript('return window.__err ?? []')).length, 'sin errores de JS');

  // ---- el export del caso de m3nt41: Foto fija → Se apilan, cada tarjeta cabe en la pantalla con su texto ----
  const s = createBlock('scene', 'fija');
  const n = cambiarForma(s, 'apiladas', 'editorial');
  mkdirSync('tests/out', { recursive: true });
  const f = resolve('tests/out/bloque-fija-apila.html');
  writeFileSync(f, exportHTML(normalizePage({ ...createPage(), children: [createBlock('hero'), n, createBlock('faq')] })));
  await d.manage().window().setRect({ width: 1400, height: 900 });
  await d.get(pathToFileURL(f).href); await esperar(800);
  const medida = await d.executeScript(`const c = document.querySelector('[data-hs]'); const ih = innerHeight;
    return [...c.children].map((p) => { const tx = p.children[1]; return { alto: p.offsetHeight, ih, textoDentro: tx.offsetTop + tx.offsetHeight <= p.offsetHeight }; })`);
  v(medida.every((m) => m.alto < m.ih * 0.85 && m.textoDentro), `export: cada tarjeta cabe en la pantalla con su texto dentro (${medida.map((m) => m.alto).join(', ')} px de ${medida[0].ih})`);
} finally { await d.quit(); }

console.log(`\n${ok} comprobaciones OK`);
