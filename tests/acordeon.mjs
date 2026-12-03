// Acordeón / FAQ (animations/acordeon.js): export, Firefox real (abrir, cerrar, solo una, interrumpir, teclado, sin JS,
// reducir movimiento, teléfono), inspector y lienzo.
// Ejecutar: npm run build && node tests/acordeon.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Builder, Key } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { normalizarAnimacion } from '../src/animations/normalizar.js';
import { SCRIPT_ACORDEON } from '../src/animations/acordeon.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';

const A = (x = {}) => ({ effect: 'una', primera: 'si', icono: 'flecha', vel: 'medio', ...x });
const item = (i) => n('container', { name: `I${i}`, styles: { display: 'flex', flexDirection: 'column', gap: '10px', padding: '16px 0' }, children: [
  n('heading', { name: `P${i}`, content: { text: `Pregunta ${i}`, level: 3 }, styles: { margin: '0' } }),
  n('text', { name: `R${i}`, content: { text: `Respuesta ${i}\nsegunda línea\ntercera línea` }, styles: { margin: '0', opacity: '0.8' } })] });
const pagina = (a, { hijos = null, content = {} } = {}) => {
  const p = n('page', { name: 'P', content: { title: 'T', ...content } });
  p.children.push(n('section', { name: 'S', styles: { display: 'flex', flexDirection: 'column', padding: '40px' }, children: [
    Object.assign(n('container', { name: 'AC', styles: { display: 'flex', flexDirection: 'column' }, children: hijos ?? [1, 2, 3, 4].map(item) }), { animation: a ? { acordeon: a } : null }),
    n('text', { name: 'Debajo', content: { text: 'debajo' }, styles: { margin: '0' } })] }));
  return p;
};

// ---- Export ----
const html = exportHTML(pagina(A()));
v(html.includes('data-ac="una|si|flecha|medio"') && html.includes(SCRIPT_ACORDEON) && (html.match(/<\w+[^>]*\sdata-ai[\s=>]/g) || []).length === 4, 'export: atributo, script y los 4 ítems marcados');
v(!/ac-|data-ac|data-ai/.test(exportHTML(pagina(null))), 'export: sin acordeón no viaja nada');
v(!/<\/script/i.test(SCRIPT_ACORDEON) && SCRIPT_ACORDEON.length < 5000, `el script es corto (${SCRIPT_ACORDEON.length} bytes)`);
v(exportHTML(pagina(A({ effect: 'zz', icono: '"><b>', vel: 'x' }))).includes('data-ac="una|si|flecha|medio"'), 'export: un valor raro no llega al HTML');
{ // un título suelto (aunque vaya partido en letras), una imagen de pregunta o un botón de pregunta no son ítems
  const raros = [Object.assign(n('heading', { content: { text: 'Título' } }), { animation: { text: { mode: 'chars' } } }), n('container', { children: [n('image', {}), n('text', {})] }), n('container', { children: [n('button', {}), n('text', {})] }), item(1)];
  v((exportHTML(pagina(A(), { hijos: raros })).match(/<\w+[^>]*\sdata-ai[\s=>]/g) || []).length === 1, 'solo son ítems las cajas con pregunta (título, texto o caja) y respuesta');
}
{ const m = pagina(A()); m.children[0].children[0].animation.carrusel = { effect: 'tarjeta' }; v(!/data-ac/.test(exportHTML(m)), 'un carrusel no puede ser también acordeón'); }
igual(normalizarAnimacion({ acordeon: { effect: 'varias', icono: 'nope', vel: 'lento' } }, 'container'), { acordeon: { effect: 'varias', vel: 'lento' } }, 'se guarda y se valida al abrir');

const dir = mkdtempSync(join(tmpdir(), 'acordeon-'));
const f = join(dir, 'x.html');
const cargar = async (d, p) => { writeFileSync(f, exportHTML(p)); await d.get('data:text/html,x'); await d.get(pathToFileURL(f).href); await esperar(300); };
/** Qué respuestas se ven (1-based) y qué dice aria-expanded. */
const estado = (d) => d.executeScript(`const it=[...document.querySelectorAll('[data-ai]')];return [it.map((e,i)=>getComputedStyle(e.children[1]).display!=='none'?i+1:0).filter(Boolean).join(),it.map(e=>e.querySelector('.ac-b').getAttribute('aria-expanded')).join()]`);
const pulsar = (d, i) => d.executeScript(`document.querySelectorAll('.ac-b')[${i}].click()`);
const limpio = (d) => d.executeScript(`return [...document.querySelectorAll('[data-ai],[data-ai]>*')].every(e=>!e.getAnimations().filter(a=>a.constructor.name!=='CSSTransition').length&&!e.style.cssText)`);

let d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1200, height: 900 });
  await cargar(d, pagina(A()));
  igual(await estado(d), ['1', 'true,false,false,false'], 'empieza con la primera abierta');
  // Sin salto al cargar: ANTES de que corra el script (aquí, la misma página sin él) ya se ve igual y mide lo mismo.
  // Si nacía con todo abierto y encogía después, Firefox se descolocaba al volver a tu sitio tras un F5 (lo vio m3nt41).
  for (const primera of ['si', 'no']) {
    const p = pagina(A({ primera }));
    writeFileSync(f, exportHTML(p)); await d.get(pathToFileURL(f).href); await esperar(300);
    const con = await d.executeScript(`return [Math.round(document.querySelector('[data-ac]').getBoundingClientRect().height), [...document.querySelectorAll('[data-ai]>:nth-child(2)')].map(e=>getComputedStyle(e).display!=='none'?1:0).join('')]`);
    writeFileSync(f, exportHTML(p).replace(/<script>[\s\S]*?<\/script>/g, '')); await d.get('data:text/html,x'); await d.get(pathToFileURL(f).href); await esperar(300);
    const sin = await d.executeScript(`return [Math.round(document.querySelector('[data-ac]').getBoundingClientRect().height), [...document.querySelectorAll('[data-ai]>:nth-child(2)')].map(e=>getComputedStyle(e).display!=='none'?1:0).join('')]`);
    igual(sin, con, `primer pintado = estado final (${primera === 'si' ? 'la primera abierta' : 'todas cerradas'}): mismo alto (${con[0]} px) y mismas respuestas a la vista`);
  }
  await cargar(d, pagina(A()));
  v(await d.executeScript(`const h=document.querySelector('[data-ai] h3');return h.firstElementChild.matches('button.ac-b')&&h.textContent.trim()==='Pregunta 1'&&!!h.querySelector('svg.ac-i')&&document.querySelector('.ac-b').getAttribute('aria-controls')===document.querySelector('[data-ai]').children[1].id`), 'la pregunta sigue siendo un h3 con un botón dentro (aria-controls apunta a la respuesta)');
  // Abrir la 3 (solo una: se cierra la 1). A medio camino crece el alto y lo de debajo aún no ha llegado
  const it3 = () => d.executeScript(`return document.querySelectorAll('[data-ai]')[2].getBoundingClientRect().height`);
  const h0 = await it3();
  await pulsar(d, 2); await esperar(110);
  const hm = await it3();
  await esperar(600);
  const h1 = await it3();
  v(hm > h0 + 2 && hm < h1 - 2, `el alto crece suave (${Math.round(h0)} → ${Math.round(hm)} → ${Math.round(h1)})`);
  igual(await estado(d), ['3', 'false,false,true,false'], 'solo una: al abrir la 3 se cierra la 1');
  v(await limpio(d), 'al final no queda nada puesto (ni animaciones ni estilos inline)');
  // Interrumpir: cerrar la 3 y volver a abrirla a medias
  await pulsar(d, 2); await esperar(90); await pulsar(d, 2); await esperar(700);
  igual(await estado(d), ['3', 'false,false,true,false'], 'interrumpido a medias: acaba abierta y visible');
  v(await d.executeScript(`return getComputedStyle(document.querySelectorAll('[data-ai]')[2].children[1]).opacity`) === '0.8', 'la respuesta reabierta se ve entera (su opacidad, 0,8)');
  v(await limpio(d), 'interrumpido: tampoco queda nada puesto');
  // Fotograma a fotograma: el texto se funde sin saltos ni parpadeos, sin moverse, y acaba en SU opacidad (0,8), no en 1
  const grabar = (i) => d.executeScript(`const e=document.querySelectorAll('[data-ai]')[${i}].children[1],l=[];document.querySelectorAll('.ac-b')[${i}].click();
    return new Promise(r=>{const t0=performance.now();(function f(){const cs=getComputedStyle(e);if(cs.display!=='none')l.push([+(+cs.opacity).toFixed(3),cs.translate]);if(performance.now()-t0<700)requestAnimationFrame(f);else r(l)})()})`);
  for (const [i, abre] of [[1, true], [1, false]]) {
    const l = await grabar(i), o = l.map((x) => x[0]);
    const quieto = l.every((x) => x[1] === 'none'), sube = o.every((x, k) => !k || (abre ? x >= o[k - 1] - 0.001 : x <= o[k - 1] + 0.001));
    const salto = Math.max(...o.slice(1).map((x, k) => Math.abs(x - o[k])));
    v(quieto && sube && salto < 0.35 && (abre ? o.at(-1) === 0.8 && Math.max(...o) <= 0.8 : true), `${abre ? 'abrir' : 'cerrar'}: ${o.length} fotogramas, opacidad ${abre ? 'sube' : 'baja'} sin saltos (máx. ${salto.toFixed(2)} por fotograma)${abre ? ', acaba en 0,8 sin pasarse' : ''} y el texto no se mueve`);
  }
  // REGLA: nada se escala ni gira (el texto escalado se redibuja feo en Firefox y Chrome); la flecha es un icono, no texto
  igual(await d.executeScript(`document.querySelectorAll('.ac-b')[2].click();return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(document.getAnimations().filter(a=>a.constructor.name!=='CSSTransition').flatMap(a=>a.effect.getKeyframes()).filter(k=>'scale' in k||'rotate' in k||'transform' in k).length))))`), 0, 'regla: al abrir, ninguna animación escala ni gira');
  await esperar(600); // deja abierta la 3, como antes
  // Teclado: el botón es un botón de verdad (Enter y Espacio)
  await d.executeScript(`document.querySelectorAll('.ac-b')[1].focus()`);
  await d.switchTo().activeElement().sendKeys(Key.ENTER); await esperar(600);
  igual((await estado(d))[0], '2', 'teclado: Enter abre');
  await d.switchTo().activeElement().sendKeys(Key.SPACE); await esperar(600);
  igual((await estado(d))[0], '', 'teclado: Espacio cierra');
  // Varias a la vez y todas cerradas
  await cargar(d, pagina(A({ effect: 'varias', primera: 'no', icono: 'mas' })));
  igual((await estado(d))[0], '', 'todas cerradas al cargar');
  await pulsar(d, 0); await pulsar(d, 3); await esperar(600);
  igual((await estado(d))[0], '1,4', 'varias: se quedan abiertas a la vez');
  // Teléfono: cabe
  const ifr = async (fn) => { await d.executeScript(`document.body.innerHTML='<iframe style="border:0;width:360px;height:700px"></iframe>';const i=document.body.firstChild;i.src=location.href.split('#')[0];return new Promise(r=>i.onload=r)`); await d.switchTo().frame(0); await esperar(300); const r = await d.executeScript(fn); await d.switchTo().defaultContent(); return r; };
  v(await ifr(`return document.documentElement.scrollWidth<=innerWidth`), 'teléfono: cabe');

  // ---- Inspector y lienzo ----
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const pg = pagina(null);
  const ids = {}; walk(pg, (x) => { ids[x.name] = x.id; });
  await d.manage().window().setRect({ width: 1500, height: 900 });
  await d.get(url); await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo');localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pg)); await d.get(url); await esperar(900);
  await d.executeScript(`document.querySelector('#preview [data-id="${ids.AC}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(300);
  await d.executeScript(`const s=document.querySelector('[data-a="acordeon.effect"]');s.value='varias';s.dispatchEvent(new Event('input',{bubbles:true}))`); await esperar(700);
  igual(await d.executeScript(`return [...document.querySelectorAll('[data-a^="acordeon."]')].map(s=>s.dataset.a.slice(9)).join()`), 'effect,primera,icono,vel', 'inspector: sus opciones');
  { let r; walk(JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)), (x) => { if (x.name === 'AC') r = x; }); igual(r.animation.acordeon, { effect: 'varias', primera: 'si', icono: 'flecha', vel: 'medio' }, 'inspector: se guarda con sus valores'); }
  v(await d.executeScript(`return [...document.querySelectorAll('#preview [data-id="${ids.AC}"] [data-type=text]')].every(e=>e.offsetHeight>0)`), 'lienzo: todas las respuestas se ven, para editarlas');
} finally { await d.quit(); }

for (const [pref, val, que] of [['javascript.enabled', false, 'nojs'], ['ui.prefersReducedMotion', 1, 'quieto']]) {
  const op = opcionesFirefox(); op.setPreference(pref, val);
  d = await new Builder().forBrowser('firefox').setFirefoxOptions(op).build();
  try {
    await d.manage().window().setRect({ width: 1200, height: 900 });
    await cargar(d, pagina(A()));
    if (que === 'nojs') v(await d.executeScript(`return [...document.querySelectorAll('[data-ai]>:nth-child(2)')].every(e=>e.offsetHeight>0)`), 'sin JS: todas las respuestas se ven');
    else {
      await pulsar(d, 2); await esperar(40);
      igual((await estado(d))[0], '3', 'reducir movimiento: cambia al instante');
      v(await limpio(d), 'reducir movimiento: sin animaciones');
    }
  } finally { await d.quit(); }
}
rmSync(dir, { recursive: true, force: true });
console.log(`\n${ok} comprobaciones OK`);
