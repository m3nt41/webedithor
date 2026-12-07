// Carrusel (animations/carrusel.js): export, Firefox real (ratón, flechas, puntos, teclado, dedo nativo, sin JS, reducir movimiento),
// lienzo e inspector. Ejecutar: npm run build && node tests/carrusel.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Builder, By, Key, Origin } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { normalizarAnimacion } from '../src/animations/normalizar.js';
import { anchoHijo, scriptCarrusel } from '../src/animations/carrusel.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';

const C = (x = {}) => ({ effect: 'tarjeta', ver: '3', asoma: 'no', verMovil: '1', flechas: 'si', puntos: 'si', ...x });
const tarjeta = (i, s = {}) => n('container', { name: `T${i}`, styles: { display: 'flex', flexDirection: 'column', padding: '20px', background: '#eee', minHeight: '120px', ...s }, children: [n('button', { name: `E${i}`, content: { text: `Enlace ${i}`, href: `#t${i}` }, styles: { display: 'inline-block', width: 'fit-content' } })] });
const pagina = (carr, { total = 7, mas = {}, hijos = null, content = {} } = {}) => {
  const p = n('page', { name: 'P', content: { title: 'T', ...content } });
  p.children.push(n('section', { name: 'S', styles: { display: 'flex', flexDirection: 'column', padding: '40px 50px', minHeight: '500px' }, children: [
    Object.assign(n('container', { name: 'C', styles: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', ...mas }, children: hijos ?? Array.from({ length: total }, (_, i) => tarjeta(i + 1)) }), { animation: { carrusel: carr } }),
    n('text', { name: 'Debajo', content: { text: 'debajo' }, styles: { margin: '0' } })] }));
  return p;
};

// ---- Lógica y export ----
igual([anchoHijo(C(), { gap: '20px' }), anchoHijo(C({ asoma: 'si' }), {}), anchoHijo(C(), {}, true), anchoHijo(C({ ver: 'propio' }), {})], ['calc((100% - 2 * 20px) / 3)', 'calc((100% - 3 * 16px) / 3.15)', 'calc((100% - 0 * 16px) / 1)', null], 'ancho de cada tarjeta');
const html = exportHTML(pagina(C()));
v(html.includes('data-cr="tarjeta|si|si"') && html.includes('class="cr-p" tabindex="0" role="region" aria-label="Carrusel"') && html.includes(scriptCarrusel('es')), 'export: pista, atributo y script');
v(exportHTML(pagina(C(), { content: { lang: 'en' } })).includes('"Previous","Next"'), 'export: textos según el idioma de la página');
v(!/cr-p|data-cr/.test(exportHTML(pagina(null))), 'export: sin carrusel no viaja nada');
v(!/<\/script/i.test(scriptCarrusel('es')) && scriptCarrusel('es').length < 9000, `el script es corto (${scriptCarrusel('es').length} bytes)`);
v(exportHTML(pagina(C({ flechas: '"><b>', puntos: 'x', effect: 'zz' }))).includes('data-cr="tarjeta|si|si"'), 'export: un valor raro no llega al HTML');
{ const m = pagina(C()); m.children[0].children[0].content.marquesina = {}; v(!/data-cr/.test(exportHTML(m)), 'una marquesina no puede ser carrusel'); }
igual(normalizarAnimacion({ carrusel: { effect: 'libre', ver: '9', flechas: 'no' } }, 'container'), { carrusel: { effect: 'libre', flechas: 'no' } }, 'se guarda y se valida al abrir');
igual(normalizarAnimacion({ carrusel: { effect: 'libre' } }, 'section'), null, 'solo en contenedores');

const dir = mkdtempSync(join(tmpdir(), 'carrusel-'));
const f = join(dir, 'x.html');
const cargar = async (d, p) => { writeFileSync(f, exportHTML(p)); await d.get(pathToFileURL(f).href); await esperar(300); };
const pos = (d) => d.executeScript(`return Math.round(document.querySelector('.cr-p').scrollLeft)`);
/** Índice de la primera tarjeta alineada a la izquierda (o -1 si ninguna). */
const prim = (d) => d.executeScript(`const p=document.querySelector('.cr-p'),x=p.getBoundingClientRect().left;return [...p.children].findIndex(h=>Math.abs(h.getBoundingClientRect().left-x)<2)`);
const lanzar = async (d, pasos, { ms = 40, pausa = 0, sel = '.cr-p>:nth-child(2)' } = {}) => { const e = await d.findElement(By.css(sel)); let a = d.actions({ async: false }).move({ origin: e }).press(); for (const x of pasos) a = a.move({ origin: Origin.POINTER, x, y: 0, duration: ms }); if (pausa) a = a.pause(pausa); await a.release().perform(); };
const asentar = async (d) => { let a = -1; for (let i = 0; i < 40; i++) { const b = await pos(d); if (a === b) { await esperar(150); if (await pos(d) === b) return; } a = b; await esperar(120); } };

let d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1300, height: 800 });
  await cargar(d, pagina(C()));
  const anchos = await d.executeScript(`const p=document.querySelector('.cr-p');return [p.clientWidth,...[...p.children].map(h=>h.getBoundingClientRect().width)].map(Math.round)`);
  v(anchos.slice(1).every((w) => Math.abs(w - (anchos[0] - 40) / 3) <= 1), 'se ven 3 tarjetas justas');
  igual(await d.executeScript(`return [document.documentElement.scrollWidth<=document.documentElement.clientWidth, document.querySelectorAll('.cr-d button').length, document.querySelectorAll('.cr-f').length]`), [true, 5, 2], 'nada se sale; 5 paradas (7 tarjetas de 3 en 3) y 2 flechas');
  v(await d.executeScript(`const c=document.querySelector('[data-cr]').getBoundingClientRect(),t=document.querySelector('section>:last-child').getBoundingClientRect(),n=document.querySelector('.cr-n').getBoundingClientRect();return n.bottom<=c.bottom+1&&t.top>=c.bottom-1`), 'flechas y puntos quedan dentro del contenedor, sin pisar lo de abajo');
  // Flechas
  const flecha = async (i) => { await (await d.findElements(By.css('.cr-f')))[i].click(); await asentar(d); };
  const marcado = () => d.executeScript(`return [...document.querySelectorAll('.cr-d button')].findIndex(b=>b.getAttribute('aria-current')==='true')`);
  const apagadas = () => d.executeScript(`return [...document.querySelectorAll('.cr-f')].map(b=>b.disabled)`);
  igual([await apagadas(), await marcado()], [[true, false], 0], 'al principio, la flecha de atrás está apagada');
  await flecha(1); igual([await prim(d), await marcado()], [1, 1], 'Siguiente pasa una tarjeta');
  await flecha(1); await flecha(0); igual(await prim(d), 1, 'Anterior vuelve');
  await (await d.findElements(By.css('.cr-d button')))[4].click(); await asentar(d);
  igual([await prim(d), await apagadas()], [4, [false, true]], 'un punto salta a su sitio; al final se apaga Siguiente');
  await (await d.findElements(By.css('.cr-d button')))[0].click(); await asentar(d);
  await d.executeScript(`const b=document.querySelectorAll('.cr-f')[1];b.click();b.click();b.click()`); await asentar(d);
  igual(await prim(d), 3, 'tres clics rápidos pasan tres');
  // Teclado
  await d.executeScript(`document.querySelector('.cr-p').focus()`); await d.actions().sendKeys(Key.ARROW_LEFT).perform(); await asentar(d);
  v((await prim(d)) >= 0 && (await prim(d)) < 3, 'con el foco en la pista, las flechas del teclado la mueven y para en una tarjeta');

  // Ratón
  await cargar(d, pagina(C())); await lanzar(d, [-60, -100, -120]); await asentar(d);
  v((await prim(d)) >= 1, `lanzado: avanza y para justo en una tarjeta (${await prim(d)})`);
  await cargar(d, pagina(C())); await lanzar(d, [-30], { ms: 200, pausa: 200 }); await asentar(d); igual(await prim(d), 0, 'un arrastre corto y quieto vuelve');
  await lanzar(d, [-40, -50], { ms: 40 }); await asentar(d); v((await prim(d)) >= 1, 'un gesto corto pero decidido pasa una');
  await cargar(d, pagina(C())); await lanzar(d, [100, 150]); await asentar(d); igual(await pos(d), 0, 'al principio no se va hacia atrás');
  await cargar(d, pagina(C({ effect: 'libre' }))); await lanzar(d, [-133], { ms: 250, pausa: 250 }); await asentar(d); v(Math.abs((await pos(d)) - 133) <= 3, 'Libre: se queda donde lo sueltas');
  igual(await d.executeScript(`return document.querySelector('.cr-p').style.scrollSnapType`), '', 'al acabar no deja restos');
  // Enlaces
  await cargar(d, pagina(C())); await lanzar(d, [-60, -80], { sel: '.cr-p>:nth-child(2) a' }); await asentar(d);
  v(!(await d.getCurrentUrl()).includes('#t'), 'arrastrar desde un enlace no lo abre');
  await cargar(d, pagina(C())); await (await d.findElement(By.css('.cr-p>:nth-child(2) a'))).click(); await esperar(200);
  v((await d.getCurrentUrl()).includes('#t2'), 'un clic en el enlace sí lo abre');
  // Cabe todo / sin flechas
  await cargar(d, pagina(C(), { total: 3 })); igual(await d.executeScript(`return getComputedStyle(document.querySelector('.cr-n')).display`), 'none', 'si cabe todo, no hay flechas ni puntos');
  await cargar(d, pagina(C({ flechas: 'no', puntos: 'no' }))); igual(await d.executeScript(`return document.querySelectorAll('.cr-n').length`), 0, 'sin flechas ni puntos no añade nada');
  await cargar(d, pagina(C({ ver: 'propio' }), { hijos: [1, 2, 3, 4, 5, 6].map((i) => tarjeta(i, { width: `${200 + i * 30}px` })) }));
  igual(await d.executeScript(`return [...document.querySelector('.cr-p').children].map(h=>Math.round(h.getBoundingClientRect().width))`), [230, 260, 290, 320, 350, 380], 'cada una su ancho');
  await cargar(d, pagina(C({ asoma: 'si' }))); v(await d.executeScript(`const p=document.querySelector('.cr-p').getBoundingClientRect(),h=document.querySelector('.cr-p>:nth-child(4)').getBoundingClientRect();return h.left<p.right-20&&h.right>p.right+20`), 'asoma la siguiente');
  // 1 en el centro: con su tamaño, centrada (también la primera y la última) y con las vecinas a los lados
  await cargar(d, pagina(C({ ver: 'centro' }), { total: 3 }));
  const enMedio = () => d.executeScript(`const p=document.querySelector('.cr-p').getBoundingClientRect(),m=p.left+p.width/2;return [...document.querySelector('.cr-p').children].findIndex(h=>{const r=h.getBoundingClientRect();return Math.abs(r.left+r.width/2-m)<2})`);
  igual([await enMedio(), await d.executeScript(`return Math.round(document.querySelector('.cr-p').children[0].getBoundingClientRect().width)`)], [0, 520], 'centro: la primera en medio y sin estirar');
  await flecha(1); igual(await enMedio(), 1, 'centro: Siguiente centra la segunda');
  v(await d.executeScript(`const p=document.querySelector('.cr-p').getBoundingClientRect(),c=document.querySelector('.cr-p').children;return c[0].getBoundingClientRect().right>p.left+40&&c[2].getBoundingClientRect().left<p.right-40`), 'centro: asoman las dos vecinas');
  await flecha(1); igual([await enMedio(), await apagadas()], [2, [false, true]], 'centro: la última también queda en medio');
  await lanzar(d, [60, 100, 100], { sel: '.cr-p>:nth-child(3)' }); await asentar(d); v([0, 1].includes(await enMedio()), 'centro: lanzada, para justo en medio de una');
  // 3 tarjetas, se ven 3 y asoma: sin hueco a la derecha (caso de m3nt41)
  await cargar(d, pagina(C({ asoma: 'si' }), { total: 3 })); igual(await d.executeScript(`const p=document.querySelector('.cr-p');return Math.round(p.getBoundingClientRect().right-p.lastElementChild.getBoundingClientRect().right)`), 0, 'si caben todas, llenan el ancho aunque asome');
  await cargar(d, pagina(C(), { mas: { maxWidth: '700px' } })); igual(await d.executeScript(`return Math.round(document.querySelector('[data-cr]').getBoundingClientRect().width)`), 700, 'respeta el ancho máximo del contenedor');

  // Teléfono (iframe de 390 px)
  const enMovil = async (p, fn) => { writeFileSync(f, exportHTML(p)); await d.get('data:text/html,x'); await d.get(pathToFileURL(f).href); await d.executeScript(`document.body.innerHTML='<iframe style="border:0;width:390px;height:700px"></iframe>';const i=document.body.firstChild;i.src=location.href;return new Promise(r=>i.onload=r)`); await d.switchTo().frame(0); await esperar(300); const r = await d.executeScript(fn); await d.switchTo().defaultContent(); return r; };
  igual(await enMovil(pagina(C()), `const p=document.querySelector('.cr-p');return [Math.round(p.children[0].getBoundingClientRect().width)===p.clientWidth,document.documentElement.scrollWidth<=innerWidth,getComputedStyle(p).scrollSnapType]`), [true, true, 'x mandatory'], 'teléfono: de una en una, sin desbordar y con parada nativa');
  igual(await enMovil(pagina(C({ verMovil: 'propio' }), { hijos: [1, 2, 3].map((i) => tarjeta(i, { width: '250px' })) }), `return [...document.querySelector('.cr-p').children].map(h=>Math.round(h.getBoundingClientRect().width))`), [250, 250, 250], 'teléfono: cada una su ancho aunque en escritorio no');
  igual(await enMovil(pagina(C({ ver: 'centro', verMovil: '1', asoma: 'no' })), `const p=document.querySelector('.cr-p');return [Math.round(p.children[0].getBoundingClientRect().width)===p.clientWidth,Math.round(p.children[0].getBoundingClientRect().left-p.getBoundingClientRect().left)]`), [true, 0], 'teléfono a todo el ancho aunque en escritorio vaya al centro');
  igual(await enMovil(pagina(C({ verMovil: 'centro' })), `const p=document.querySelector('.cr-p'),r=p.children[0].getBoundingClientRect(),b=p.getBoundingClientRect();return [Math.abs(r.left+r.width/2-b.left-b.width/2)<2,Math.round(r.width/b.width*100),document.documentElement.scrollWidth<=innerWidth]`), [true, 86, true], 'teléfono: en el centro');
  // Dentro de una tarjeta que se arrastra
  const conDrag = pagina(C()); conDrag.children[0].children[0].children[1].animation = { drag: { effect: 'iman' } };
  await cargar(d, conDrag); await lanzar(d, [-60, -80]); await asentar(d); igual(await pos(d), 0, 'una pieza arrastrable dentro no mueve el carrusel');

  // ---- Lienzo e inspector ----
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const pg = pagina(C()); pg.children[0].children[0].animation = null;
  const ids = {}; walk(pg, (x) => { ids[x.name] = x.id; });
  await d.manage().window().setRect({ width: 1500, height: 900 });
  await d.get(url); await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo');localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pg)); await d.get(url); await esperar(900);
  const sel = async (nombre) => { await d.executeScript(`document.querySelector('#preview [data-id="${ids[nombre]}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(300); };
  const poner = async (k, val) => { await d.executeScript(`const s=document.querySelector('[data-a="carrusel.${k}"]');s.value='${val}';s.dispatchEvent(new Event('input',{bubbles:true}))`); await esperar(500); };
  const lienzo = () => d.executeScript(`const c=document.querySelector('#preview [data-id="${ids.C}"]'),s=getComputedStyle(c);return [s.display,s.overflowX,c.scrollWidth>c.clientWidth,Math.round(c.clientWidth/c.children[0].getBoundingClientRect().width)]`);
  await sel('C'); await poner('effect', 'tarjeta'); await poner('asoma', 'no');
  igual(await lienzo(), ['flex', 'auto', true, 3], 'lienzo: una fila con 3 a la vista que se puede desplazar');
  await poner('ver', '2'); igual((await lienzo())[3], 2, 'lienzo: cambia con Se ven a la vez');
  await d.executeScript(`document.querySelector('#preview [data-id="${ids.C}"]').scrollLeft=300`); await sel('T3'); await d.executeScript(`const i=document.querySelector('[data-name]');if(i){i.value='Otra';i.dispatchEvent(new Event('input',{bubbles:true}))}`); await esperar(400);
  v((await d.executeScript(`return document.querySelector('#preview [data-id="${ids.C}"]').scrollLeft`)) > 200, 'lienzo: al editar no vuelve al principio');
  igual(await d.executeScript(`return !!document.querySelector('#inspector [data-rejilla]')`), false, 'sus tarjetas no piden celda de cuadrícula');
  await sel('E3');
  await sel('C'); igual(await d.executeScript(`return document.querySelector('[data-grupo="carrusel"]').innerText.includes('Se ven todas')`), false, 'panel: con 7 tarjetas no avisa');
  await sel('C'); v(await d.executeScript(`return document.querySelector('#inspector section.anim.on[data-grupo="carrusel"] [data-a="carrusel.effect"]')?.value === 'tarjeta'`), 'su tarjeta queda puesta en "Se para en cada tarjeta"');
  { let r; walk(JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)), (x) => { if (x.name === 'C') r = x; }); igual([r.animation.carrusel.ver, r.styles.base.display], ['2', 'grid'], 'se guarda sin tocar su disposición'); }
  await poner('effect', ''); igual((await lienzo())[0], 'grid', 'al quitarlo vuelve su cuadrícula');
  // con 3 tarjetas: nace viendo 2 (algo que pasar); si se ponen 3, avisa
  const pg3 = pagina(C(), { total: 3 }); pg3.children[0].children[0].animation = null; walk(pg3, (x) => { ids[x.name] = x.id; });
  await d.executeScript(`localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pg3)); await d.get(url); await esperar(900);
  await sel('C'); await poner('effect', 'tarjeta');
  const aviso = () => d.executeScript(`return document.querySelector('[data-grupo="carrusel"]').innerText.includes('Se ven todas')`);
  igual([await d.executeScript(`return document.querySelector('[data-a="carrusel.ver"]').value`), (await lienzo())[2], await aviso()], ['2', true, false], 'con 3 tarjetas nace viendo 2');
  await poner('ver', '3'); igual([await aviso(), (await lienzo())[2]], [true, false], 'si se ven todas, el panel avisa y no queda hueco');
} finally { await d.quit(); }

// Sin JS y con reducir movimiento
for (const [pref, val, que] of [['javascript.enabled', false, 'nojs'], ['ui.prefersReducedMotion', 1, 'quieto']]) {
  const op = opcionesFirefox(); op.setPreference(pref, val);
  d = await new Builder().forBrowser('firefox').setFirefoxOptions(op).build();
  try {
    await d.manage().window().setRect({ width: 1300, height: 800 });
    await cargar(d, pagina(C()));
    if (que === 'nojs') {
      igual(await d.executeScript(`const p=document.querySelector('.cr-p');return [!!document.querySelector('.cr-n'),p.scrollWidth>p.clientWidth,getComputedStyle(p).overflowX]`), [false, true, 'auto'], 'sin JS: se desliza con el scroll del navegador');
    } else {
      await d.executeScript(`document.querySelectorAll('.cr-f')[1].click()`);
      igual(await prim(d), 1, 'reducir movimiento: la flecha salta sin animar');
    }
  } finally { await d.quit(); }
}
rmSync(dir, { recursive: true, force: true });
console.log(`\n${ok} comprobaciones OK`);
