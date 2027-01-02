// Pestañas (animations/pestanas.js): export, Firefox real (cambiar, alto suave, regla de no escalar, primer pintado = final,
// teclado, #ancla, sin JS, reducir movimiento, teléfono), inspector y lienzo.
// Ejecutar: npm run build && node tests/pestanas.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Builder, By, Key } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { normalizarAnimacion } from '../src/animations/normalizar.js';
import { SCRIPT_PESTANAS } from '../src/animations/pestanas.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';

const P = (x = {}) => ({ effect: 'linea', vel: 'medio', ...x });
// pestañas de alturas distintas: 1 línea, 6 líneas, 3 líneas
const LINEAS = [1, 6, 3];
const panel = (i) => n('container', { name: `P${i}`, styles: { display: 'flex', flexDirection: 'column', gap: '8px' }, children: [
  n('heading', { name: `N${i}`, content: { text: `Pestaña ${i}`, level: 3 }, styles: { margin: '0' } }),
  n('text', { name: `C${i}`, content: { text: Array.from({ length: LINEAS[i - 1] }, (_, k) => `Línea ${k + 1} de la pestaña ${i}`).join('\n') }, styles: { margin: '0', opacity: '0.8' } }),
  ...(i === 3 ? [Object.assign(n('text', { name: 'Ancla', content: { text: 'aquí', anchor: 'dentro' } }), {})] : [])] });
const pagina = (p, { content = {}, hijos = null } = {}) => {
  const pg = n('page', { name: 'P', content: { title: 'T', ...content } });
  pg.children.push(n('section', { name: 'S', styles: { display: 'flex', flexDirection: 'column', padding: '40px' }, children: [
    Object.assign(n('container', { name: 'TB', styles: { display: 'flex', flexDirection: 'column', gap: '20px' }, children: hijos ?? [1, 2, 3].map(panel) }), { animation: p ? { pestanas: p } : null }),
    n('text', { name: 'Debajo', content: { text: 'debajo' }, styles: { margin: '0' } })] }));
  return pg;
};

// ---- Export ----
const html = exportHTML(pagina(P()));
v(html.includes('data-tb="linea|medio"') && html.includes(SCRIPT_PESTANAS) && html.includes('data-tp="a"'), 'export: atributo, script y la primera marcada');
v(/<div class="tb-b"><button type="button" class="tb-o on">Pestaña 1<\/button><button type="button" class="tb-o">Pestaña 2<\/button><button type="button" class="tb-o">Pestaña 3<\/button><\/div>/.test(html), 'export: la barra va en el HTML con el nombre de cada pestaña (su primer hijo)');
v(exportHTML(pagina(P({ effect: 'pildoras' }))).includes('class="tb-b pi"'), 'export: estilo píldoras');
v(!/tb-b|data-tb|data-tp/.test(exportHTML(pagina(null))), 'export: sin pestañas no viaja nada');
v(!/<\/script/i.test(SCRIPT_PESTANAS) && SCRIPT_PESTANAS.replace(/\r/g, '').length < 7000, `el script es corto (${SCRIPT_PESTANAS.replace(/\r/g, '').length} bytes)`);
v(exportHTML(pagina(P({ effect: '"><b>', vel: 'y' }))).includes('data-tb="linea|medio"'), 'export: un valor raro no llega al HTML');
{ const h = [panel(1), panel(2)]; h[0].children[0].content.text = '<img src=x onerror=alert(1)>'; v(exportHTML(pagina(P(), { hijos: h })).includes('&lt;img'), 'export: el nombre de la pestaña va escapado'); }
{ const m = pagina(P()); m.children[0].children[0].animation.acordeon = { effect: 'una' }; v(!/data-tb/.test(exportHTML(m)), 'un acordeón no puede tener también pestañas'); }
igual(normalizarAnimacion({ pestanas: { effect: 'pildoras', cambio: 'sube', vel: 'lento' } }, 'container'), { pestanas: { effect: 'pildoras', vel: 'lento' } }, 'se guarda y se valida al abrir (la opción vieja "Al cambiar" se descarta)');

const dir = mkdtempSync(join(tmpdir(), 'pestanas-'));
const f = join(dir, 'x.html');
const cargar = async (d, p) => { writeFileSync(f, exportHTML(p)); await d.get('data:text/html,x'); await d.get(pathToFileURL(f).href); await esperar(300); };
/** Qué pestaña se ve (1-based), qué botón está activo y si se ven los títulos. */
const estado = (d) => d.executeScript(`const c=document.querySelector('[data-tb]'),ps=[...c.querySelectorAll(':scope>[data-tp]')];return [ps.map((p,i)=>getComputedStyle(p).display!=='none'?i+1:0).filter(Boolean).join(),[...c.querySelectorAll('.tb-o')].map((b,i)=>b.getAttribute('aria-selected')==='true'?i+1:0).filter(Boolean).join(),ps.some(p=>getComputedStyle(p.firstElementChild).display!=='none')]`);
const pulsar = (d, i) => d.executeScript(`document.querySelectorAll('.tb-o')[${i}].click()`);

// #50: la página inicial cabe en la ventana; el ancla sólo aparece al abrir un panel mucho más alto.
const paginaAncla = () => {
  const p = panel(3);
  p.children.splice(2, 0, n('container', { styles: { height: '1600px', minHeight: '1600px' } }));
  const pg = pagina(P(), { hijos: [panel(1), p] });
  pg.children[0].children.unshift(n('button', { content: { text: 'Ir al ancla', href: '#dentro' } }));
  return pg;
};
const comprobarAnclaProfunda = async (d, modo) => {
  await d.findElement(By.css('a[href="#dentro"]')).click();
  await d.wait(() => d.executeScript(`return !document.querySelector('[data-tb]').tbAn &&
    document.querySelectorAll('.tb-o')[1].getAttribute('aria-selected')==='true'`), 2000);
  await d.wait(() => d.executeScript(`const r=document.getElementById('dentro').getBoundingClientRect();
    return r.height>0 && r.top>=0 && r.bottom<=innerHeight`), 2000, modo + ': el ancla quedó fuera de la ventana');
  v(true, modo + ': abre la pestaña y desplaza hasta el ancla profunda');
};
const probarAnclasProfundas = async (d, movimiento) => {
  await d.manage().window().setRect({ width: 1366, height: 700 });
  const pg = paginaAncla();
  await cargar(d, pg);
  await comprobarAnclaProfunda(d, 'export (' + movimiento + ')');
  // Misma URL tras cerrar el panel: un nuevo clic debe volver a abrirlo.
  await pulsar(d, 0); await esperar(500);
  await comprobarAnclaProfunda(d, 'export, mismo hash (' + movimiento + ')');
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript(`localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pg));
  await d.get(url); await esperar(700);
  const antes = await d.executeScript(`return localStorage.getItem('${LS}')`);
  await d.findElement(By.css('#btn-vista-previa')).click();
  await d.switchTo().frame(await d.findElement(By.css('#vp-frame')));
  try {
    await comprobarAnclaProfunda(d, 'Vista previa (' + movimiento + ')');
    v((await d.executeScript('return location.href')).startsWith('about:srcdoc'), 'el ancla no sale del iframe');
  } finally { await d.switchTo().defaultContent(); }
  v((await d.getCurrentUrl()) === url, 'el ancla no cambia la URL del editor');
  igual(await d.executeScript(`return localStorage.getItem('${LS}')`), antes, 'el ancla no modifica la página guardada');
  await d.findElement(By.css('#vp-ojo')).click();
};
const limpio = (d) => d.executeScript(`const c=document.querySelector('[data-tb]');return !c.getAnimations({subtree:true}).filter(a=>a.constructor.name!=='CSSTransition').length&&!c.style.cssText&&[...c.querySelectorAll('[data-tp]')].every(p=>!p.style.cssText)`);

let d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1200, height: 900 });
  await cargar(d, pagina(P()));
  igual(await estado(d), ['1', '1', false], 'al cargar: se ve la primera, su botón activo y los títulos ocultos (van en la barra)');
  v(await d.executeScript(`const b=document.querySelector('.tb-o'),p=document.querySelector('[data-tp]');return document.querySelector('.tb-b').getAttribute('role')==='tablist'&&b.getAttribute('role')==='tab'&&p.getAttribute('role')==='tabpanel'&&b.getAttribute('aria-controls')===p.id&&p.getAttribute('aria-labelledby')===b.id`), 'roles y enlaces del patrón oficial (tablist, tab, tabpanel)');
  // Primer pintado = estado final: la misma página sin el script (con JS activado) mide lo mismo y se ve igual
  { const con = await d.executeScript(`return Math.round(document.querySelector('[data-tb]').getBoundingClientRect().height)`);
    writeFileSync(f, exportHTML(pagina(P())).replace(/<script>[\s\S]*?<\/script>/g, '')); await d.get('data:text/html,x'); await d.get(pathToFileURL(f).href); await esperar(300);
    const sin = await d.executeScript(`return Math.round(document.querySelector('[data-tb]').getBoundingClientRect().height)`);
    igual(sin, con, `primer pintado = estado final: mide lo mismo sin el script (${con} px), sin saltos al cargar`);
    igual((await estado(d)).slice(0, 1).concat((await estado(d))[2]), ['1', false], 'y se ve lo mismo: la primera, sin títulos'); }
  await cargar(d, pagina(P()));
  // Cambiar a la 2 (más alta): a medio camino el alto va creciendo, nada escala (salvo la rayita) y el texto mide lo mismo
  const h0 = await d.executeScript(`return document.querySelector('[data-tb]').getBoundingClientRect().height`);
  const medio = await d.executeScript(`
    const c = document.querySelector('[data-tb]');
    const t = c.querySelectorAll(':scope>[data-tp]')[1].children[1];
    document.querySelectorAll('.tb-o')[1].click();
    const animaciones = c.getAnimations({ subtree: true }).filter(a => a.constructor.name !== 'CSSTransition');
    // Muestrea el mismo instante aunque Firefox tarde en ejecutar el siguiente temporizador.
    for (const a of animaciones) { a.pause(); a.currentTime = 90; }
    const muestra = {
      h: c.getBoundingClientRect().height,
      escala: animaciones.filter(a => a.effect.pseudoElement !== '::after').flatMap(a => a.effect.getKeyframes())
        .filter(k => 'scale' in k || 'rotate' in k || 'transform' in k).length,
      mueve: animaciones.filter(a => a.effect.target.matches('[data-tp]')).flatMap(a => a.effect.getKeyframes())
        .filter(k => 'translate' in k).length,
      rayita: animaciones.some(a => a.effect.pseudoElement === '::after'),
      lh: t.getBoundingClientRect().height
    };
    for (const a of animaciones) a.play();
    return muestra;
  `);
  await esperar(500);
  const h1 = await d.executeScript(`return document.querySelector('[data-tb]').getBoundingClientRect().height`);
  medio.lh0 = await d.executeScript(`return document.querySelectorAll('[data-tb]>[data-tp]')[1].children[1].getBoundingClientRect().height`);
  v(medio.h > h0 + 2 && medio.h < h1 - 2, `el alto cambia suave (${Math.round(h0)} → ${Math.round(medio.h)} → ${Math.round(h1)} px)`);
  v(medio.escala === 0 && medio.rayita, 'regla: nada escala ni gira (solo la rayita, que es una línea) y la rayita viaja');
  v(medio.mueve === 0, 'regla: el texto nuevo no se mueve, solo se funde');
  v(Math.abs(medio.lh - medio.lh0) < 2, `el texto nuevo no se deforma a medio camino (${Math.round(medio.lh)} px = ${Math.round(medio.lh0)} px al terminar)`);
  igual(await estado(d), ['2', '2', false], 'al final: la 2 visible y su botón activo');
  v(await limpio(d), 'al final no queda nada puesto');
  // Interrumpir: a la 3 y, a medias, a la 1
  await pulsar(d, 2); await esperar(80); await pulsar(d, 0); await esperar(600);
  v((await estado(d))[0] === '1' && await limpio(d), 'interrumpido a medias: acaba en la última pulsada y sin nada puesto');
  v(await d.executeScript(`return getComputedStyle(document.querySelector('[data-tp]').children[1]).opacity`) === '0.8', 'el contenido acaba con SU opacidad (0,8), no con 1');
  // Un clic de ratón no muestra el marco de teclado
  v(!(await d.executeScript(`return document.querySelector('.tb-o.on').matches(':focus-visible')`)), 'tras un clic no sale el marco de foco de teclado');
  // Teclado: flechas, Inicio y Fin
  await d.executeScript(`document.querySelector('.tb-o.on').focus()`);
  await d.switchTo().activeElement().sendKeys(Key.ARROW_RIGHT); await esperar(500);
  igual((await estado(d))[0], '2', 'teclado: → pasa a la siguiente');
  await d.switchTo().activeElement().sendKeys(Key.END); await esperar(500);
  igual((await estado(d))[0], '3', 'teclado: Fin va a la última');
  await d.switchTo().activeElement().sendKeys(Key.ARROW_RIGHT); await esperar(500);
  igual((await estado(d))[0], '1', 'teclado: desde la última, → vuelve a la primera');
  v(await d.executeScript(`return document.activeElement.classList.contains('on')&&document.activeElement.tabIndex===0&&[...document.querySelectorAll('.tb-o:not(.on)')].every(b=>b.tabIndex===-1)`), 'teclado: el foco va con la pestaña activa (Tab entra solo en ella)');
  // Un enlace a algo de dentro de una pestaña la abre
  await d.executeScript(`location.hash='dentro'`); await esperar(600);
  igual((await estado(d))[0], '3', '#ancla: un enlace a algo de dentro de la 3 la abre');
  // Teléfono: cabe
  const ifr = async (fn) => { await d.executeScript(`document.body.innerHTML='<iframe style="border:0;width:320px;height:700px"></iframe>';const i=document.body.firstChild;i.src=location.href.split('#')[0];return new Promise(r=>i.onload=r)`); await d.switchTo().frame(0); await esperar(300); const r = await d.executeScript(fn); await d.switchTo().defaultContent(); return r; };
  v(await ifr(`return document.documentElement.scrollWidth<=innerWidth`), 'teléfono: la página no se desborda (la barra se desliza de lado si no cabe)');

  // ---- Inspector y lienzo ----
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const pg = pagina(null);
  const ids = {}; walk(pg, (x) => { ids[x.name] = x.id; });
  await d.manage().window().setRect({ width: 1500, height: 900 });
  await d.get(url); await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo');localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pg)); await d.get(url); await esperar(900);
  await d.executeScript(`document.querySelector('#preview [data-id="${ids.TB}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(300);
  await d.executeScript(`const s=document.querySelector('[data-a="pestanas.effect"]');s.value='pildoras';s.dispatchEvent(new Event('input',{bubbles:true}))`); await esperar(700);
  igual(await d.executeScript(`return [...document.querySelectorAll('[data-a^="pestanas."]')].map(s=>s.dataset.a.slice(9)).join()`), 'effect,vel', 'inspector: sus opciones');
  { let r; walk(JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)), (x) => { if (x.name === 'TB') r = x; }); igual(r.animation.pestanas, { effect: 'pildoras', vel: 'medio' }, 'inspector: se guarda con sus valores'); }
  igual(await d.executeScript(`return [...document.querySelectorAll('#preview .tb-b .tb-o')].map(e=>e.textContent).join()`), 'Pestaña 1,Pestaña 2,Pestaña 3', 'lienzo: la barra se ve con los nombres');
  v(await d.executeScript(`return [...document.querySelectorAll('#preview [data-id="${ids.TB}"] [data-type=heading],#preview [data-id="${ids.TB}"] [data-type=text]')].every(e=>e.offsetHeight>0)`), 'lienzo: todas las pestañas y sus nombres se ven, para editarlos');
  await probarAnclasProfundas(d, 'normal');
} finally { await d.quit(); }

for (const [pref, val, que] of [['javascript.enabled', false, 'nojs'], ['ui.prefersReducedMotion', 1, 'quieto']]) {
  const op = opcionesFirefox(); op.setPreference(pref, val);
  d = await new Builder().forBrowser('firefox').setFirefoxOptions(op).build();
  try {
    await d.manage().window().setRect({ width: 1200, height: 900 });
    await cargar(d, pagina(P()));
    if (que === 'nojs') {
      const r = await d.executeScript(`const c=document.querySelector('[data-tb]');return [getComputedStyle(c.querySelector('.tb-b')).display,[...c.querySelectorAll('[data-tp]')].every(p=>p.offsetHeight>0&&p.firstElementChild.offsetHeight>0)]`);
      igual(r, ['none', true], 'sin JS: no hay barra y se ven todas las pestañas con su título');
    } else {
      await pulsar(d, 1); await esperar(40);
      v((await estado(d))[0] === '2' && await limpio(d), 'reducir movimiento: cambia al instante, sin animaciones');
      await probarAnclasProfundas(d, 'reducido');
    }
  } finally { await d.quit(); }
}
rmSync(dir, { recursive: true, force: true });
console.log(`\n${ok} comprobaciones OK`);
