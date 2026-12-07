// 3D (animations/tresd.js): export (qué efecto vale en cada tipo, choques), Firefox real (fija, con el ratón, con el scroll,
// entra girando, sin saltos al cargar, sin JS, reducir movimiento), inspector y lienzo.
// Ejecutar: npm run build && node tests/tresd.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Builder, By } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { normalizarAnimacion } from '../src/animations/normalizar.js';
import { SCRIPT_3D } from '../src/animations/tresd.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';

const SVG = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250"><rect width="400" height="250" fill="#4f46e5"/></svg>');
const foto = (name, tresd) => Object.assign(n('image', { name, content: { src: SVG, alt: name }, styles: { width: '400px' } }), { animation: tresd ? { tresd } : null });
const tarjeta = (name, tresd) => Object.assign(n('container', { name, styles: { padding: '24px', background: '#1e3a8a', color: '#fff', width: '400px' }, children: [n('text', { name: `${name}T`, content: { text: 'Plan Pro' } })] }), { animation: tresd ? { tresd } : null });
/** Página: una sección por elemento, con mucho alto entre medias (para el scroll y "entra"). */
const pagina = (elems) => {
  const p = n('page', { name: 'P', content: { title: 'T' } });
  elems.forEach((e, i) => p.children.push(n('section', { name: `S${i}`, styles: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px', minHeight: i ? '900px' : '500px' }, children: [e] })));
  return p;
};

// ---- Export ----
{
  const h = exportHTML(pagina([foto('F', { effect: 'fija', fuerza: 'media', lado: 'izquierda' })]));
  v(/rotate:0\.35 -1 0 16deg/.test(h) && /:has\(>\.n\w+\)\{perspective:1200px\}/.test(h), 'export: la fija es CSS (giro + perspectiva en la caja que la contiene)');
  v(!h.includes(SCRIPT_3D) && !/data-3d/.test(h), 'export: la fija no lleva script ni atributo');
}
{
  const h = exportHTML(pagina([tarjeta('K', { effect: 'raton', fuerza: 'media' }), tarjeta('K2', { effect: 'fija', fuerza: 'media' })]));
  v((h.match(/data-3d="raton\|10"/g) || []).length === 1 && !/rotate:0\.35/.test(h) && h.includes(SCRIPT_3D), 'tarjetas: solo "con el ratón"; una tarjeta "fija" se ignora (el texto se quedaría blando)');
}
{ const f = foto('F', { effect: 'raton' }); f.animation.drag = { effect: 'libre' }; v(!/data-3d/.test(exportHTML(pagina([f]))), 'si se arrastra, el 3D no se aplica (se pisarían)'); }
v(exportHTML(pagina([foto('F', { effect: 'scroll', fuerza: '"><b>' })])).includes('data-3d="scroll|26"'), 'export: un valor raro no llega al HTML');
v(!/data-3d|perspective/.test(exportHTML(pagina([foto('F', null)]))), 'export: sin 3D no viaja nada');
v(!/<\/script/i.test(SCRIPT_3D) && SCRIPT_3D.replace(/\r/g, '').length < 4000, `el script es corto (${SCRIPT_3D.replace(/\r/g, '').length} bytes)`);
igual(normalizarAnimacion({ tresd: { effect: 'entra', fuerza: 'mucha', lado: 'derecha' } }, 'image'), { tresd: { effect: 'entra', lado: 'derecha' } }, 'se guarda y se valida al abrir');

const dir = mkdtempSync(join(tmpdir(), 'tresd-'));
const f = join(dir, 'x.html');
const cargar = async (d, p) => { writeFileSync(f, exportHTML(p)); await d.get('data:text/html,x'); await d.get(pathToFileURL(f).href); await esperar(400); };
const PAG = () => pagina([foto('Fija', { effect: 'fija', fuerza: 'media', lado: 'izquierda' }), tarjeta('Raton', { effect: 'raton', fuerza: 'media' }), foto('Scroll', { effect: 'scroll', fuerza: 'media' }), foto('Entra', { effect: 'entra', fuerza: 'media' })]);
const css = (d, sel, prop) => d.executeScript(`return getComputedStyle(document.querySelector('${sel}'))['${prop}']`);

let d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1200, height: 900 });
  await cargar(d, PAG());
  igual([await css(d, 'section:nth-of-type(1) img', 'rotate'), await css(d, 'section:nth-of-type(1)', 'perspective')], ['0.35 -1 0 16deg', '1200px'], 'fija: girada y con perspectiva en su caja');
  // Sin saltos al cargar: girar no cambia el tamaño de nada (la página mide lo mismo sin el script)
  { const con = await d.executeScript('return document.documentElement.scrollHeight');
    writeFileSync(f, exportHTML(PAG()).replace(/<script>[\s\S]*?<\/script>/g, '')); await d.get('data:text/html,x'); await d.get(pathToFileURL(f).href); await esperar(300);
    igual(await d.executeScript('return document.documentElement.scrollHeight'), con, `sin saltos al cargar: mide lo mismo sin el script (${con} px)`); }
  await cargar(d, PAG());
  // Con el ratón: se inclina y al salir vuelve
  await d.executeScript(`document.querySelectorAll('section')[1].scrollIntoView()`); await esperar(200);
  const k = await d.findElement(By.css('[data-3d^="raton"]'));
  await d.actions().move({ origin: k, x: 120, y: -30 }).perform(); await esperar(400);
  const giro = await d.executeScript(`return document.querySelector('[data-3d^="raton"]').style.rotate`);
  v(/deg$/.test(giro) && !giro.startsWith('0 0'), `con el ratón: se inclina (${giro})`);
  await d.actions().move({ x: 5, y: 5 }).perform(); await esperar(900);
  igual(await css(d, '[data-3d^="raton"]', 'rotate'), 'none', 'con el ratón: al salir vuelve recta');
  // Con el scroll: tumbada abajo, recta a media pantalla
  await d.executeScript(`window.scrollTo(0, document.querySelectorAll('section')[2].offsetTop - innerHeight + 60)`); await esperar(300);
  const q0 = await d.executeScript(`return +document.querySelector('[data-3d^="scroll"]').style.getPropertyValue('--t3q')`);
  await d.executeScript(`document.querySelectorAll('section')[2].scrollIntoView()`); await esperar(300);
  const q1 = await d.executeScript(`return +document.querySelector('[data-3d^="scroll"]').style.getPropertyValue('--t3q')`);
  v(q0 < 0.3 && q1 === 1 && /^(none|x 0deg)$/.test(await css(d, '[data-3d^="scroll"]', 'rotate')), `con el scroll: tumbada al asomar (q=${q0}) y recta al llegar (q=${q1})`);
  // Entra girando: escondida hasta que se ve, luego de frente
  igual(await css(d, '[data-3d^="entra"]', 'opacity'), '0', 'entra girando: escondida hasta que se ve');
  await d.executeScript(`document.querySelectorAll('section')[3].scrollIntoView()`); await esperar(1500);
  igual([await css(d, '[data-3d^="entra"]', 'opacity'), await css(d, '[data-3d^="entra"]', 'rotate')], ['1', 'none'], 'entra girando: al verse queda de frente y visible');

  // ---- Inspector y lienzo ----
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const pg = pagina([foto('Fija', { effect: 'fija', fuerza: 'media', lado: 'izquierda' }), tarjeta('Raton', null), foto('Otra', { effect: 'raton' })]);
  const ids = {}; walk(pg, (x) => { ids[x.name] = x.id; });
  await d.manage().window().setRect({ width: 1500, height: 900 });
  await d.get(url); await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo');localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pg)); await d.get(url); await esperar(900);
  const elegir = async (id) => { await d.executeScript(`document.querySelector('#preview [data-id="${id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(300); };
  igual([await css(d, `#preview [data-id="${ids.Fija}"]`, 'rotate'), await css(d, `#preview [data-id="${ids.S0}"]`, 'perspective'), await css(d, `#preview [data-id="${ids.Otra}"]`, 'rotate')], ['0.35 -1 0 16deg', '1200px', 'none'], 'lienzo: la fija se ve inclinada; la de "con el ratón" está quieta');
  await elegir(ids.Fija);
  igual(await d.executeScript(`return [...document.querySelector('[data-a="tresd.effect"]').options].map(o=>o.value).join()`), ',raton,fija,scroll,entra', 'inspector: en una foto, los cuatro efectos («con el ratón» primero; los otros, en «Más efectos»)');
  igual(await d.executeScript(`return [...document.querySelectorAll('[data-a^="tresd."]')].map(s=>s.dataset.a.slice(6)).join()`), 'effect,fuerza,lado', 'inspector: la fija tiene intensidad y lado');
  await elegir(ids.Raton);
  igual(await d.executeScript(`return [...document.querySelector('[data-a="tresd.effect"]').options].map(o=>o.value).join()`), ',raton', 'inspector: en una tarjeta, solo "con el ratón"');
  await d.executeScript(`const s=document.querySelector('[data-a="tresd.effect"]');s.value='raton';s.dispatchEvent(new Event('input',{bubbles:true}))`); await esperar(700);
  { let r; walk(JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)), (x) => { if (x.name === 'Raton') r = x; }); igual(r.animation.tresd, { effect: 'raton', fuerza: 'media', lado: 'izquierda' }, 'inspector: se guarda'); }
  v(await d.executeScript(`return document.querySelector('[data-grupo="tresd"]').textContent.includes('Firefox')`), 'inspector: en tarjetas avisa de por qué solo hay "con el ratón"');
} finally { await d.quit(); }

for (const [pref, val, que] of [['javascript.enabled', false, 'nojs'], ['ui.prefersReducedMotion', 1, 'quieto']]) {
  const op = opcionesFirefox(); op.setPreference(pref, val);
  d = await new Builder().forBrowser('firefox').setFirefoxOptions(op).build();
  try {
    await d.manage().window().setRect({ width: 1200, height: 900 });
    await cargar(d, PAG());
    const r = [await css(d, '[data-3d^="entra"]', 'opacity'), await css(d, '[data-3d^="scroll"]', 'rotate'), await css(d, 'section:nth-of-type(1) img', 'rotate')];
    if (que === 'nojs') igual([r[0], r[2]], ['1', '0.35 -1 0 16deg'], 'sin JS: "entra girando" se ve (no se queda escondida) y la fija sigue inclinada');
    else igual(r, ['1', 'none', '0.35 -1 0 16deg'], 'reducir movimiento: todo quieto y a la vista (la fija es un estilo, se queda)');
  } finally { await d.quit(); }
}
rmSync(dir, { recursive: true, force: true });
console.log(`\n${ok} comprobaciones OK`);
