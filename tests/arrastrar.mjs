// "Arrastrar" (animations/drag.js + arrastre.js): export, Firefox real con ratón y dedo, enlaces, límites, reducir movimiento, inspector.
// Ejecutar: npm run build && node tests/arrastrar.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Builder, By, Origin } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { normalizarAnimacion } from '../src/animations/normalizar.js';
import { SCRIPT_ARRASTRE } from '../src/animations/arrastre.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';

const caja = (tipo, name, drag, extra = {}, content = {}) => Object.assign(n(tipo, { name, content, styles: { padding: '16px 24px', background: '#111', color: '#fff', width: '140px', ...extra } }), { animation: { drag } });
const pagina = (...hijos) => { const p = n('page', { name: 'P', content: { title: 'T' } }); p.children.push(n('section', { name: 'S', styles: { display: 'flex', flexDirection: 'column', gap: '24px', padding: '40px', minHeight: '600px', border: '3px solid #ccc' }, children: hijos })); return p; };

// ---- Export ----
const html = (d, extra) => exportHTML(pagina(Object.assign(caja('button', 'b', d, {}, { text: 'x', href: '#' }), {}), ...(extra ?? [])));
v(html({ effect: 'libre' }).includes('data-dg="libre|medio|medio|seccion|"') && html({ effect: 'libre' }).includes(SCRIPT_ARRASTRE), 'export: atributo y script');
v(!exportHTML(pagina(n('text', { content: { text: 'x' } }))).includes('data-dg'), 'export: sin arrastrar no viaja nada');
v(!/<\/script/i.test(SCRIPT_ARRASTRE) && SCRIPT_ARRASTRE.length < 9000, `el script es corto (${SCRIPT_ARRASTRE.length} bytes) y no cierra el <script>`);
v(html({ effect: 'libre', rebote: '"><img>', limite: 'x', movil: 'z' }).includes('data-dg="libre|medio|medio|seccion|"'), 'export: un valor raro no llega al HTML');
for (const [choque, a] of [['parallax', { parallax: { effect: 'y', amount: 60 } }], ['estado con desplazamiento', { variants: [{ id: 'a', trigger: 'hover', props: { y: -10 } }] }]]) {
  const b = caja('container', 'b', { effect: 'libre' }); Object.assign(b.animation, a);
  v(!/ data-dg=/.test(exportHTML(pagina(b))), `con ${choque} no se arrastra`);
}
igual(normalizarAnimacion({ drag: { effect: 'iman', rebote: 'mucho', basura: 1, resbala: 'zzz' } }, 'button'), { drag: { effect: 'iman', rebote: 'mucho' } }, 'se guarda y se valida al abrir');
igual(normalizarAnimacion({ drag: { effect: 'libre' } }, 'section'), null, 'las secciones no se arrastran');

// ---- Firefox ----
const dir = mkdtempSync(join(tmpdir(), 'arrastrar-'));
const cargar = async (d, p) => { const f = join(dir, 'x.html'); writeFileSync(f, exportHTML(p)); await d.get(pathToFileURL(f).href); await esperar(250); };
const PX = (d, i) => d.executeScript(`const e=document.querySelectorAll('[data-dg]')[${i}].getBoundingClientRect(), z=document.querySelector('section'), b=z.getBoundingClientRect();return{l:Math.round(e.left-b.left-z.clientLeft),t:Math.round(e.top-b.top-z.clientTop),r:Math.round(b.left+z.clientLeft+z.clientWidth-e.right),b:Math.round(b.top+z.clientTop+z.clientHeight-e.bottom)}`);
const est = (d, i) => d.executeScript(`return document.querySelectorAll('[data-dg]')[${i}].style.translate`);
const arrastrar = async (d, i, pasos, { ms = 40, pausa = 0 } = {}) => { const e = (await d.findElements(By.css('[data-dg]')))[i]; let a = d.actions({ async: false }).move({ origin: e }).press(); for (const [x, y] of pasos) a = a.move({ origin: Origin.POINTER, x, y, duration: ms }); if (pausa) a = a.pause(pausa); await a.release().perform(); };
const TRAZA = `window.tr=[];window.go=1;{const e=document.querySelectorAll('[data-dg]')[0],z=document.querySelector('section');(function f(){const a=e.getBoundingClientRect(),b=z.getBoundingClientRect();tr.push([Math.round(a.left-b.left-z.clientLeft),Math.round(b.left+z.clientLeft+z.clientWidth-a.right)]);if(go)requestAnimationFrame(f)})()}`;

let d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1200, height: 900 });
  const libre = (extra) => ({ effect: 'libre', rebote: 'medio', resbala: 'medio', limite: 'seccion', movil: '', ...extra });

  // Libre
  await cargar(d, pagina(caja('container', 'a', libre())));
  const ini = await PX(d, 0);
  await arrastrar(d, 0, [[60, 40], [40, 60]], { ms: 200, pausa: 250 }); await esperar(400);
  { const p = await PX(d, 0); igual([p.l - ini.l, p.t - ini.t], [100, 100], 'libre: soltado quieto se queda donde lo dejas'); }
  igual(await d.executeScript(`const s=document.querySelector('[data-dg]').style;return [s.translate,s.willChange,s.zIndex,s.transition]`), ['100px 100px', '', '2', ''], 'en reposo: píxeles enteros y sin restos (letras nítidas), encima de lo demás');
  await d.executeScript(TRAZA);
  await arrastrar(d, 0, [[60, 0], [90, 0], [120, 0]]); await esperar(2600);
  const tr = await d.executeScript('window.go=0;return tr');
  const minD = Math.min(...tr.map((x) => x[1])), fin = tr.at(-1);
  v(minD >= 0 && minD < 60 && fin[1] > minD + 30, `libre: lanzado choca con el borde sin salirse y rebota hacia dentro (hueco mínimo ${minD}, final ${fin[1]})`);
  await d.navigate().refresh(); await esperar(250);
  await arrastrar(d, 0, [[-100, 0]], { ms: 150, pausa: 200 }); await esperar(1500);
  igual((await PX(d, 0)).l, 0, 'libre: soltado fuera vuelve al borde');
  await d.manage().window().setRect({ width: 1000, height: 900 }); await esperar(300);
  igual(await d.executeScript(`const s=document.querySelector('[data-dg]').style;return [s.translate,s.zIndex]`), ['', ''], 'al cambiar el ancho vuelve a su sitio y a su capa');
  await d.manage().window().setRect({ width: 1200, height: 900 });

  // Rebote: más rebote = vuelve más lejos
  const lejos = {};
  for (const rebote of ['suave', 'mucho']) {
    await cargar(d, pagina(caja('container', 'a', libre({ rebote }))));
    await d.executeScript(TRAZA); await arrastrar(d, 0, [[150, 0], [250, 0], [250, 0]], { ms: 170 }); await esperar(2600);
    const t2 = await d.executeScript('window.go=0;return tr'); const i = t2.findIndex((x) => x[1] === Math.min(...t2.map((y) => y[1])));
    lejos[rebote] = Math.max(...t2.slice(i).map((x) => x[1]));
  }
  v(lejos.mucho > lejos.suave, `rebote Mucho vuelve más lejos que Suave (${lejos.mucho} > ${lejos.suave})`);
  await cargar(d, pagina(caja('container', 'a', libre({ resbala: 'nada' })))); await arrastrar(d, 0, [[60, 0], [60, 0]]); await esperar(500);
  igual(await est(d, 0), '120px', 'Resbala Nada: se para al soltar');

  // Límite = su contenedor
  const cont = n('container', { name: 'C', styles: { width: '300px', height: '200px', background: '#eee' }, children: [caja('container', 'a', libre({ limite: 'padre' }))] });
  await cargar(d, pagina(cont)); await arrastrar(d, 0, [[300, 0], [200, 0]]); await esperar(2600);
  v(await d.executeScript(`const a=document.querySelector('[data-dg]'),p=a.parentElement.getBoundingClientRect(),r=a.getBoundingClientRect();return r.right<=p.right+1&&r.left>=p.left-1`), 'límite: su contenedor');

  // Imán
  await cargar(d, pagina(caja('button', 'a', { effect: 'iman', rebote: 'mucho' }, {}, { text: 'Imán', href: '#no' })));
  await arrastrar(d, 0, [[150, 80]], { ms: 150 }); const lejosIman = await PX(d, 0); await esperar(2500);
  v(lejosIman.l > 60 && (await est(d, 0)) === '', 'imán: se estira y vuelve exactamente a su sitio');
  v(!(await d.getCurrentUrl()).includes('#no'), 'arrastrar un enlace no lo abre');
  await (await d.findElement(By.css('[data-dg]'))).click(); await esperar(200);
  v((await d.getCurrentUrl()).includes('#no'), 'un clic normal sí lo abre');

  // Enlace dentro de una tarjeta arrastrable
  const tarjeta = caja('container', 'a', libre(), { width: '260px' }); tarjeta.children.push(n('button', { content: { text: 'Dentro', href: '#dentro' }, styles: { display: 'inline-block', padding: '10px', color: '#fff' } }));
  await cargar(d, pagina(tarjeta));
  const enlace = await d.findElement(By.css('[data-dg] a'));
  await d.actions({ async: false }).move({ origin: enlace }).press().move({ origin: Origin.POINTER, x: 80, y: 60, duration: 100 }).release().perform(); await esperar(900);
  v(!(await d.getCurrentUrl()).includes('#dentro') && (await est(d, 0)) !== '', 'tarjeta: se puede coger desde su enlace y no lo abre');
  await (await d.findElement(By.css('[data-dg] a'))).click(); await esperar(200);
  v((await d.getCurrentUrl()).includes('#dentro'), 'tarjeta: un clic en su enlace sí lo abre');

  // Caer detrás de un texto que va después en la página (el título de Candela): se tiene que poder volver a coger
  const capa = { gridArea: '1 / 1', justifySelf: 'start', alignSelf: 'start' };
  const monton = n('container', { name: 'M', styles: { display: 'grid', height: '400px' }, children: [caja('container', 'a', libre({ resbala: 'nada' }), capa), caja('container', 'b', libre({ resbala: 'nada' }), { ...capa, background: '#c00', alignSelf: 'end' }),
    n('heading', { content: { text: 'TEXTO ENCIMA', level: 2 }, styles: { gridArea: '1 / 1', margin: '0 0 0 250px', fontSize: '120px' } })] });
  await cargar(d, pagina(monton));
  const arriba = (i) => d.executeScript(`const e=document.querySelectorAll('[data-dg]')[${i}],r=e.getBoundingClientRect();return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===e`);
  await arrastrar(d, 0, [[400, 30]], { ms: 150, pausa: 150 });
  v(await arriba(0), 'soltado sobre un texto queda encima de él');
  await arrastrar(d, 0, [[-60, 10]], { ms: 150, pausa: 150 }); igual(await est(d, 0), '340px 40px', 'y se puede volver a coger');
  const donde0 = await PX(d, 0), donde1 = await PX(d, 1);
  await arrastrar(d, 1, [[donde0.l - donde1.l, donde0.t - donde1.t]], { ms: 200, pausa: 150 });
  v((await arriba(1)) && !(await arriba(0)), 'de dos piezas, gana la última que se cogió');
  for (let k = 0; k < 45; k++) await d.executeScript(`const e=document.querySelectorAll('[data-dg]')[${k % 2}],r=e.getBoundingClientRect(),c=e.setPointerCapture;e.setPointerCapture=()=>{};const ev=(t,q)=>e.dispatchEvent(new PointerEvent(t,{bubbles:true,isPrimary:true,pointerId:1,pointerType:'mouse',clientX:r.left+20+q,clientY:r.top+20}));ev('pointerdown',0);ev('pointermove',9);ev('pointerup',9);e.setPointerCapture=c`);
  const zs = await d.executeScript(`return [...document.querySelectorAll('[data-dg]')].map(e=>+e.style.zIndex)`);
  v(zs.every((z) => z >= 1 && z <= 40) && zs[0] > zs[1], `tras cogerlas muchas veces siguen por debajo de una barra fija (${zs.join(', ')})`);

  // Anidados, hover y cogerlo en el aire
  const fuera = caja('container', 'a', libre(), { width: '400px', height: '250px' }); fuera.children.push(caja('container', 'b', libre(), { background: '#c00' }));
  await cargar(d, pagina(fuera)); await arrastrar(d, 1, [[50, 30]], { ms: 150, pausa: 200 }); await esperar(400);
  igual([await est(d, 0), await est(d, 1)], ['', '50px 30px'], 'uno dentro de otro: solo se mueve el de dentro');
  const conHover = caja('button', 'a', libre(), {}, { text: 'Hover', href: '#' }); conHover.animation.hover = { effect: 'lift', duration: 0.2, ease: 'suave' };
  conHover.animation.variants = [{ id: 'q', trigger: 'hover', props: { bg: '#00f' } }];
  await cargar(d, pagina(conHover)); await arrastrar(d, 0, [[70, 40]], { ms: 150, pausa: 200 }); await esperar(500);
  igual(await est(d, 0), '70px 40px', 'con hover Elevar y Estados también se arrastra, sin retraso');
  await cargar(d, pagina(caja('container', 'a', libre({ resbala: 'mucho' }))));
  await arrastrar(d, 0, [[60, 0], [60, 0]]); await esperar(60);
  // (por evento: el ratón de Selenium no acierta a algo que se mueve)
  const c1 = await d.executeScript(`const e=document.querySelector('[data-dg]'),r=e.getBoundingClientRect(),c=e.setPointerCapture;e.setPointerCapture=()=>{};const o={bubbles:true,isPrimary:true,pointerId:1,pointerType:'mouse',clientX:r.left+9,clientY:r.top+9};e.dispatchEvent(new PointerEvent('pointerdown',o));const q=e.style.translate;e.setPointerCapture=c;return q`);
  await esperar(500);
  igual(await est(d, 0), c1, 'cogerlo en el aire lo detiene');

  // Dedo
  const tocar = (i, dx, dy) => d.executeScript(`const e=document.querySelectorAll('[data-dg]')[${i}],r=e.getBoundingClientRect();const ev=(t,x,y,o=e)=>o.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,isPrimary:true,pointerId:1,pointerType:'touch',button:0,clientX:x,clientY:y}));const p=e.setPointerCapture;e.setPointerCapture=()=>{};ev('pointerdown',r.left+5,r.top+5);ev('pointermove',r.left+5+${dx},r.top+5+${dy});e.setPointerCapture=p;const q=e.style.translate;ev('pointerup',r.left+5+${dx},r.top+5+${dy});return [q,e.style.touchAction]`);
  await cargar(d, pagina(caja('container', 'a', libre()), caja('container', 'b', libre(), { width: '100%', height: '450px' }), caja('container', 'c', libre({ movil: 'no' })), caja('container', 'd', libre({ movil: 'si' }), { width: '100%', height: '450px' })));
  igual(await tocar(0, 30, 20), ['30px 20px', 'none'], 'dedo, automático: lo pequeño se arrastra');
  igual(await tocar(1, 30, 20), ['', ''], 'dedo, automático: lo grande deja bajar la página');
  igual(await tocar(2, 30, 20), ['', ''], 'dedo: No');
  igual((await tocar(3, 0, 20))[1], 'none', 'dedo: Sí, aunque sea grande');

  // Nada raro en la página
  v(await d.executeScript('return document.documentElement.scrollWidth<=document.documentElement.clientWidth'), 'nada se sale de la pantalla');

  // Inspector + Vista previa
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const pg = pagina(n('container', { name: 'caja', styles: { padding: '20px', background: '#111', width: '200px' } }));
  const id = pg.children[0].children[0].id;
  await d.get(url);
  await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo');localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pg));
  await d.get(url); await esperar(900);
  await d.executeScript(`document.querySelector('#preview [data-id="${id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(300);
  const poner = async (k, val) => { await d.executeScript(`const s=document.querySelector('[data-a="drag.${k}"]');s.value='${val}';s.dispatchEvent(new Event('input',{bubbles:true}))`); await esperar(600); };
  const campos = () => d.executeScript(`return [...document.querySelectorAll('[data-a^="drag."]')].map(s=>s.dataset.a.slice(5)).join()`);
  igual(await campos(), 'effect', 'inspector: apagado solo se ve el selector');
  await poner('effect', 'libre'); igual(await campos(), 'effect,rebote,resbala,limite,movil', 'inspector: Libre');
  await poner('effect', 'iman'); igual(await campos(), 'effect,rebote,movil', 'inspector: Imán');
  await poner('rebote', 'mucho');
  { let r; walk(JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)), (x) => { if (x.name === 'caja') r = x; }); igual([r.animation.drag.effect, r.animation.drag.rebote], ['iman', 'mucho'], 'inspector: se guarda'); }
  igual(await d.executeScript(`return !!document.querySelector('#preview [data-dg]')`), false, 'el lienzo no se arrastra');
  v(await d.executeScript(`return document.querySelector('#inspector section.anim.on[data-grupo="drag"] [data-a="drag.effect"]')?.value === 'iman'`), 'su tarjeta queda puesta en Imán');
} finally { await d.quit(); }

// Reducir movimiento
const op = opcionesFirefox(); op.setPreference('ui.prefersReducedMotion', 1);
d = await new Builder().forBrowser('firefox').setFirefoxOptions(op).build();
try {
  await d.manage().window().setRect({ width: 1200, height: 900 });
  await cargar(d, pagina(caja('container', 'a', { effect: 'libre', resbala: 'mucho' }), caja('container', 'b', { effect: 'iman' })));
  await arrastrar(d, 0, [[60, 0], [60, 0]]); igual(await est(d, 0), '120px', 'reducir movimiento: libre no resbala');
  await arrastrar(d, 1, [[60, 20]]); igual(await est(d, 1), '', 'reducir movimiento: el imán vuelve sin animación');
} finally { await d.quit(); rmSync(dir, { recursive: true, force: true }); }
console.log(`\n${ok} comprobaciones OK`);
