// Mazo de cartas (animations/mazo.js): export, Firefox real (ratón, dedo, botones, enlaces, sin JS, reducir movimiento) e inspector.
// Ejecutar: npm run build && node tests/mazo.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Builder, By, Origin } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { normalizarAnimacion } from '../src/animations/normalizar.js';
import { scriptMazo } from '../src/animations/mazo.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';

const M = (x = {}) => ({ effect: 'abajo', ancho: '320', rebote: 'medio', botones: 'si', ...x });
const carta = (i, s = {}) => n('container', { name: `K${i}`, styles: { padding: '30px', background: '#24a', color: '#fff', minHeight: '220px', ...s }, children: [n('button', { name: `E${i}`, content: { text: `Enlace ${i}`, href: `#k${i}` }, styles: { display: 'inline-block', color: '#fff' } })] });
const pagina = (m, { total = 5, mas = {}, hijos = null, content = {} } = {}) => {
  const p = n('page', { name: 'P', content: { title: 'T', ...content } });
  p.children.push(n('section', { name: 'S', styles: { padding: '40px' }, children: [
    Object.assign(n('container', { name: 'M', styles: { display: 'flex', flexDirection: 'column', gap: '20px', ...mas }, children: hijos ?? Array.from({ length: total }, (_, i) => carta(i + 1)) }), { animation: { mazo: m } }),
    n('text', { name: 'Debajo', content: { text: 'debajo' }, styles: { margin: '0' } })] }));
  return p;
};

// ---- Export ----
const html = exportHTML(pagina(M()));
v(html.includes('data-mz="abajo|medio|si"') && html.includes(scriptMazo('es')), 'export: atributo y script');
v(exportHTML(pagina(M(), { content: { lang: 'en-US' } })).includes('"Previous","Next"'), 'export: textos según el idioma');
v(!/mz-|data-mz/.test(exportHTML(pagina(null))), 'export: sin mazo no viaja nada');
v(!/<\/script/i.test(scriptMazo('es')) && scriptMazo('es').length < 9000, `el script es corto (${scriptMazo('es').length} bytes)`);
v(exportHTML(pagina(M({ rebote: '"><b>', botones: 'x', effect: 'zz' }))).includes('data-mz="abajo|medio|si"'), 'export: un valor raro no llega al HTML');
{ const m = pagina(M()); m.children[0].children[0].animation.carrusel = { effect: 'tarjeta' }; v(!/data-mz/.test(exportHTML(m)), 'un carrusel no puede ser también mazo'); }
igual(normalizarAnimacion({ mazo: { effect: 'abanico', ancho: '999', botones: 'no' } }, 'container'), { mazo: { effect: 'abanico', botones: 'no' } }, 'se guarda y se valida al abrir');

const dir = mkdtempSync(join(tmpdir(), 'mazo-'));
const f = join(dir, 'x.html');
const cargar = async (d, p) => { writeFileSync(f, exportHTML(p)); await d.get('data:text/html,x'); await d.get(pathToFileURL(f).href); await esperar(300); };
/** Texto del enlace de la carta de arriba (la que no es inerte). */
const arriba = (d) => d.executeScript(`const l=[...document.querySelectorAll('[data-mz]>:not(.mz-n)')].filter(e=>!e.inert);return l.map(e=>e.textContent.trim().replace('Enlace ','')).join()`);
const lanzar = async (d, pasos, { ms = 40, pausa = 0, sel = '[data-mz]>:not([inert]):not(.mz-n)' } = {}) => { const e = await d.findElement(By.css(sel)); let a = d.actions({ async: false }).move({ origin: e }).press(); for (const [x, y] of pasos) a = a.move({ origin: Origin.POINTER, x, y, duration: ms }); if (pausa) a = a.pause(pausa); await a.release().perform(); };
const boton = async (d, i) => { await d.executeScript(`document.querySelectorAll('.mz-n button')[${i}].click()`); await esperar(900); };

let d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1200, height: 900 });
  await cargar(d, pagina(M()));
  igual(await arriba(d), '1', 'empieza con la primera arriba y las demás inertes');
  const geo = () => d.executeScript(`return [...document.querySelectorAll('[data-mz]>:not(.mz-n)')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.left+r.width/2),Math.round(r.top),+getComputedStyle(e).opacity]})`);
  const g0 = await geo();
  v(new Set(g0.map((x) => x[0])).size === 1 && g0[1][1] > g0[0][1] && g0[4][2] === 0, 'apiladas y centradas; asoman por abajo y la quinta no se ve');
  igual(await d.executeScript(`const s=document.querySelector('[data-mz]>*').style;return [s.translate,s.rotate,s.scale]`), ['', '', ''], 'la de arriba está sin transformar (letras nítidas)');
  igual(await d.executeScript(`return Math.round(document.querySelector('[data-mz]>*').getBoundingClientRect().width)`), 320, 'el ancho de las cartas');
  v(await d.executeScript(`const n=document.querySelector('.mz-n').getBoundingClientRect(),l=[...document.querySelectorAll('[data-mz]>:not(.mz-n)')].map(e=>e.getBoundingClientRect().bottom),t=document.querySelector('section>:last-child').getBoundingClientRect();return n.top>=Math.max(...l)-30&&t.top>=n.bottom-1`), 'los botones quedan debajo de las cartas y no pisan lo siguiente');
  // Botones
  const cuenta = () => d.executeScript(`return document.querySelector('.mz-n span').textContent`);
  await boton(d, 1); igual([await arriba(d), await cuenta()], ['2', '2 / 5'], 'Siguiente pasa una');
  await boton(d, 0); igual([await arriba(d), await cuenta()], ['1', '1 / 5'], 'Anterior la devuelve');
  await boton(d, 0); igual([await arriba(d), await cuenta()], ['5', '5 / 5'], 'Anterior desde la primera va a la última');
  await boton(d, 1); igual(await arriba(d), '1', 'y Siguiente da la vuelta');
  await d.executeScript(`const b=document.querySelectorAll('.mz-n button')[1];b.click();b.click()`); await esperar(1000); igual(await arriba(d), '2', 'dos clics a la vez no rompen el orden');
  await cargar(d, pagina(M())); igual(await d.executeScript(`document.querySelectorAll('.mz-n button')[1].click();return document.querySelector('.mz-n span').textContent`), '2 / 5', 'el número cambia al instante con Siguiente');
  await esperar(900); igual(await d.executeScript(`document.querySelectorAll('.mz-n button')[0].click();return document.querySelector('.mz-n span').textContent`), '1 / 5', 'y con Anterior'); await esperar(900);
  // Lanzar
  await cargar(d, pagina(M())); await lanzar(d, [[120, 0], [120, 10]]); await esperar(900); igual(await arriba(d), '2', 'lanzada a la derecha pasa la siguiente');
  await lanzar(d, [[-120, 0], [-120, -10]]); await esperar(900); igual(await arriba(d), '3', 'y a la izquierda también');
  await lanzar(d, [[30, 0], [40, 5]], { ms: 200, pausa: 200 }); await esperar(700); igual([await arriba(d), await d.executeScript(`return document.querySelector('[data-mz]>:not([inert])').style.translate`)], ['3', ''], 'si la mueves poco, vuelve a su sitio');
  await lanzar(d, [[25, 0], [35, 0]], { ms: 30 }); await esperar(900); igual(await arriba(d), '4', 'un golpe corto y rápido también la lanza');
  await lanzar(d, [[0, 120]], { ms: 200, pausa: 200 }); await esperar(700); igual(await arriba(d), '4', 'hacia abajo no pasa');
  v(await d.executeScript('return document.documentElement.scrollWidth<=document.documentElement.clientWidth'), 'lo lanzado no ensancha la página');
  igual(await d.executeScript(`return [...document.querySelectorAll('[data-mz]>:not(.mz-n)')].every(e=>!e.style.transition||e.style.transition==='none')`), true, 'en reposo no deja transiciones puestas');
  // Volver por donde se fue: primera posición lejana de la carta al pulsar Anterior
  const desde = async (hacer) => { await cargar(d, pagina(M({ rebote: 'mucho' }))); await hacer(); await d.executeScript(`window.tr=[];window.go=1;{const e=document.querySelector('[data-mz]>*');(function f(){tr.push(parseFloat(getComputedStyle(e).translate)||0);if(go)requestAnimationFrame(f)})()}`); await boton(d, 0); const tr = await d.executeScript('window.go=0;return tr'); const lejos = tr.filter((x) => Math.abs(x) > 60), lado = Math.sign(lejos[0] ?? 0); return { lado, pasa: Math.max(0, ...tr.slice(tr.indexOf(lejos[0])).map((x) => -x * lado)), fin: tr.at(-1) }; };
  { const x = await desde(() => boton(d, 1)); igual([x.lado, x.fin], [1, 0], 'se fue por la derecha: vuelve por la derecha'); v(x.pasa < 40, `y casi no se pasa de largo (${Math.round(x.pasa)} px)`); }
  { const x = await desde(async () => { await lanzar(d, [[-120, 0], [-120, 0]]); await esperar(900); }); igual([x.lado, x.fin], [-1, 0], 'se fue por la izquierda: vuelve por la izquierda'); }
  // Enlaces
  await cargar(d, pagina(M())); await lanzar(d, [[120, 0], [120, 0]], { sel: '[data-mz]>:not([inert]) a' }); await esperar(700);
  v(!(await d.getCurrentUrl()).includes('#k'), 'arrastrar desde un enlace no lo abre');
  await cargar(d, pagina(M())); await (await d.findElement(By.css('[data-mz]>:not([inert]) a'))).click(); await esperar(200);
  v((await d.getCurrentUrl()).includes('#k1'), 'un clic en el enlace sí lo abre');
  // Formas
  for (const [forma, que] of [['lado', (g) => g[1][0] > g[0][0] && g[1][1] >= g[0][1]], ['abanico', null]]) {
    await cargar(d, pagina(M({ effect: forma })));
    if (que) v(que(await geo()), `forma: ${forma}`);
    else v(await d.executeScript(`return parseFloat(document.querySelectorAll('[data-mz]>*')[1].style.rotate)!==0`), `forma: ${forma}`);
  }
  await cargar(d, pagina(M({ ancho: 'propio' }), { hijos: [carta(1, { width: '250px' }), carta(2, { width: '300px' })] }));
  igual(await d.executeScript(`return [...document.querySelectorAll('[data-mz]>:not(.mz-n)')].map(e=>e.offsetWidth)`), [250, 300], 'cada carta su ancho');
  await cargar(d, pagina(M({ botones: 'no' }))); igual(await d.executeScript(`return document.querySelectorAll('.mz-n').length`), 0, 'sin botones');
  await cargar(d, pagina(M(), { total: 1 })); igual(await d.executeScript(`return document.querySelector('.mz-js')`), null, 'con una sola carta no hace nada');
  // Dentro: una pieza arrastrable no lanza la carta; una carta con Arrastrar propio no choca
  const conDrag = pagina(M()); conDrag.children[0].children[0].children[0].animation = { drag: { effect: 'iman' } }; conDrag.children[0].children[0].children[0].children[0].animation = { drag: { effect: 'iman' } };
  await cargar(d, conDrag); await lanzar(d, [[120, 0], [100, 0]], { sel: '[data-mz]>:not([inert]) a' }); await esperar(900); igual(await arriba(d), '1', 'una pieza arrastrable dentro no lanza la carta');
  await lanzar(d, [[120, 0], [120, 0]]); await esperar(900); igual(await arriba(d), '2', 'y la carta se sigue lanzando');
  // Dedo
  await cargar(d, pagina(M()));
  igual(await d.executeScript(`const e=document.querySelector('[data-mz]>*'),r=e.getBoundingClientRect(),c=e.setPointerCapture;e.setPointerCapture=()=>{};const ev=(t,x)=>e.dispatchEvent(new PointerEvent(t,{bubbles:true,isPrimary:true,pointerId:5,pointerType:'touch',clientX:r.left+50+x,clientY:r.top+50}));ev('pointerdown',0);ev('pointermove',80);ev('pointermove',200);ev('pointerup',200);e.setPointerCapture=c;return getComputedStyle(e).touchAction`), 'pan-y', 'dedo: de lado es de la carta; hacia abajo sigue siendo la página');
  await esperar(900); igual(await arriba(d), '2', 'dedo: la lanza');
  const ifr = async (fn) => { await d.executeScript(`document.body.innerHTML='<iframe style="border:0;width:360px;height:700px"></iframe>';const i=document.body.firstChild;i.src=location.href.split('#')[0];return new Promise(r=>i.onload=r)`); await d.switchTo().frame(0); await esperar(300); const r = await d.executeScript(fn); await d.switchTo().defaultContent(); return r; };
  igual(await ifr(`const c=document.querySelector('[data-mz]');return [document.documentElement.scrollWidth<=innerWidth, c.children[0].offsetWidth<=c.clientWidth]`), [true, true], 'teléfono: cabe y no desborda');

  // ---- Inspector ----
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const pg = pagina(null); pg.children[0].children[0].animation = null;
  const ids = {}; walk(pg, (x) => { ids[x.name] = x.id; });
  await d.manage().window().setRect({ width: 1500, height: 900 });
  await d.get(url); await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo');localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pg)); await d.get(url); await esperar(900);
  await d.executeScript(`document.querySelector('#preview [data-id="${ids.M}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(300);
  await d.executeScript(`const s=document.querySelector('[data-a="mazo.effect"]');s.value='abanico';s.dispatchEvent(new Event('input',{bubbles:true}))`); await esperar(700);
  { let r; walk(JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)), (x) => { if (x.name === 'M') r = x; }); igual([r.animation.mazo.effect, r.animation.mazo.ancho], ['abanico', '320'], 'inspector: se guarda con sus valores'); }
  igual(await d.executeScript(`return [...document.querySelectorAll('[data-a^="mazo."]')].map(s=>s.dataset.a.slice(5)).join()`), 'effect,ancho,rebote,botones', 'inspector: sus opciones');
  v(await d.executeScript(`const l=[...document.querySelectorAll('#preview [data-id="${ids.M}"]>*')].map(e=>e.getBoundingClientRect().top);return l[1]>l[0]+200`), 'en el lienzo las cartas se ven separadas, para editarlas');
} finally { await d.quit(); }

for (const [pref, val, que] of [['javascript.enabled', false, 'nojs'], ['ui.prefersReducedMotion', 1, 'quieto']]) {
  const op = opcionesFirefox(); op.setPreference(pref, val);
  d = await new Builder().forBrowser('firefox').setFirefoxOptions(op).build();
  try {
    await d.manage().window().setRect({ width: 1200, height: 900 });
    await cargar(d, pagina(M()));
    if (que === 'nojs') v(await d.executeScript(`const l=[...document.querySelectorAll('[data-mz]>*')].map(e=>e.getBoundingClientRect().top);return l.every((y,i)=>!i||y>l[i-1]+100)`), 'sin JS: las cartas salen una tras otra, sin perder ninguna');
    else { await d.executeScript(`document.querySelectorAll('.mz-n button')[1].click()`); await esperar(60); igual(await arriba(d), '2', 'reducir movimiento: pasa al instante'); }
  } finally { await d.quit(); }
}
rmSync(dir, { recursive: true, force: true });
console.log(`\n${ok} comprobaciones OK`);
