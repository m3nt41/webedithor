// Celda de la cuadrícula, borde por lado, mayúsculas, color de letra de sección y proporción de un marco: lógica + Firefox real
// (se mide en el lienzo y en el export). Ejecutar: npm run build && node tests/celda.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By, Key } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { leerLineas, leerCelda, valoresCelda, leerBordes, valoresBordes } from '../src/core/celda.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
let ok = 0; const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const v = (c, m) => igual(Boolean(c), true, m);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';

igual(['2', '2 / 4', '2 / span 3', '1 / -1', 'auto', '', 'x', '3 / 2'].map((x) => leerLineas(x, 4)), [[2, 3], [2, 4], [2, 5], [1, 5], null, null, null, null], 'lee las líneas de la cuadrícula');
igual(leerCelda({ gridArea: '2 / 1 / 4 / 3' }, 4, 4), { col: [1, 3], fila: [2, 4] }, 'lee gridArea');
igual(valoresCelda(3, 2, 1, 2), { gridColumn: '1 / 4', gridRow: '2', gridArea: '' }, 'escribe la celda (aunque se arrastre al revés)');
igual(leerBordes({ borderBottom: '4px solid red' }), { valor: '4px solid red', lados: [false, false, true, false] }, 'lee un borde de un lado');
igual(leerBordes({ border: '1px solid red', borderTop: 'none' }).lados, [false, true, true, true], 'un lado apagado gana al borde general');
const nada = { borderTop: '', borderRight: '', borderBottom: '', borderLeft: '' };
igual([valoresBordes('1px solid', [1, 1, 1, 1]), valoresBordes('1px solid', [0, 0, 1, 0]), valoresBordes('1px solid', [0, 0, 1, 0], true).borderTop, valoresBordes('', [1, 0, 0, 0])],
  [{ border: '1px solid', ...nada }, { border: '', ...nada, borderBottom: '1px solid' }, 'none', { border: '', ...nada }], 'escribe los lados');

const c = (name, s = {}) => n('container', { name, styles: { background: '#c00', minHeight: '40px', ...s } });
const p = n('page', { name: 'P', content: { title: 'T' } });
p.children.push(n('section', { name: 'S', styles: { display: 'flex', flexDirection: 'column', padding: '20px', background: '#eee' }, children: [
  n('container', { name: 'G', styles: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gridTemplateRows: '60px 60px', gap: '0' }, children: [c('A'), c('B'), n('text', { name: 'T', content: { text: 'hola' }, styles: { margin: '0' } })] }),
  n('heading', { name: 'H', content: { text: 'Hola mundo', level: 2 }, styles: { margin: '0' } }), c('Marco', { width: '200px' }),
] }));
const ids = {}; walk(p, (x) => { ids[x.name] = x.id; });
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1500, height: 1000 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo');localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(p));
  await d.get(url); await esperar(900);
  const guardada = async () => { await esperar(500); return JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)); };
  const nodo = async (nombre) => { let r; walk(await guardada(), (x) => { if (x.name === nombre) r = x; }); return r; };
  const est = async (nombre, donde = 'base', ...k) => { const s = (await nodo(nombre)).styles[donde]; return k.map((x) => s[x]); };
  // «Celda de la cuadrícula» va plegada (fase 3 del panel): se abre al elegir
  const sel = async (nombre) => { await d.executeScript(`document.querySelector('#preview [data-id="${ids[nombre]}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));document.querySelectorAll('#inspector details.celda-det').forEach((x)=>{x.open=true})`); await esperar(350); };
  // celda que ocupa en el lienzo: [col0, fila0, col1, fila1]
  const donde = (nombre) => d.executeScript(`const g=document.querySelector('#preview [data-id="${ids.G}"]').getBoundingClientRect(),r=document.querySelector('#preview [data-id="${ids[nombre]}"]').getBoundingClientRect(),w=g.width/4;return [Math.round((r.left-g.left)/w)+1,Math.round((r.top-g.top)/60)+1,Math.round((r.right-g.left)/w),Math.round((r.bottom-g.top)/60)]`);
  const celda = async (k, f) => { const e = await d.findElement(By.css(`#inspector [data-celda="${k},${f}"]`)); await d.executeScript(`arguments[0].scrollIntoView({block:'center',behavior:'instant'})`, e); return e; };
  const clicar = async (k, f) => { await (await celda(k, f)).click(); await esperar(350); };
  const js = async (css) => { await d.executeScript(`document.querySelector('#inspector ${css}').click()`); await esperar(350); };
  const on = () => d.executeScript(`return [...document.querySelectorAll('#inspector [data-celda].on')].map(x=>x.dataset.celda)`);
  const deshacer = async () => { await d.executeScript('document.activeElement.blur()'); await d.actions({ async: true }).keyDown(Key.CONTROL).sendKeys('z').keyUp(Key.CONTROL).perform(); await esperar(500); };

  await sel('A');
  igual(await d.executeScript(`return [...document.querySelectorAll('#inspector [data-celda]')].length`), 12, 'el cuadrito tiene 4 columnas, sus 2 filas y una de más');
  igual(await on(), [], 'sin celda propia no marca ninguna');
  await clicar(3, 2); igual(await donde('A'), [3, 2, 3, 2], 'clic: va a esa celda en el lienzo');
  igual([await est('A', 'base', 'gridColumn', 'gridRow'), await on()], [['3', '2'], ['3,2']], 'se guarda y se marca');
  const a = await celda(2, 1), b = await celda(4, 2);
  await d.actions({ async: false }).move({ origin: a }).press().move({ origin: b, duration: 150 }).release().perform(); await esperar(400);
  igual([await donde('A'), await est('A', 'base', 'gridColumn', 'gridRow')], [[2, 1, 4, 2], ['2 / 5', '1 / 3']], 'arrastrar: ocupa varias');
  await deshacer(); igual(await est('A', 'base', 'gridColumn'), ['3'], 'un Ctrl+Z lo devuelve');
  await clicar(1, 3); igual((await donde('A'))[1] >= 3, true, 'la fila punteada crea una fila nueva');
  await js('[data-celda-auto]'); igual(await est('A', 'base', 'gridColumn', 'gridRow'), [undefined, undefined], 'Automática lo quita');
  // puntos dentro de la celda
  await sel('T'); await js('[data-punto="1,1"]'); igual(await est('T', 'base', 'alignSelf', 'justifySelf'), ['center', 'center'], 'los puntos lo colocan dentro de su celda');
  await js('[data-estirar]'); igual(await est('T', 'base', 'alignSelf', 'justifySelf'), [undefined, undefined], 'Estirar vuelve a lo normal');
  // móvil
  await sel('A'); await clicar(2, 1);
  await d.executeScript(`document.querySelector('#vista-mobile').click()`); await esperar(500);
  await clicar(4, 2); igual([await est('A', 'mobile', 'gridColumn'), await est('A', 'base', 'gridColumn')], [['4'], ['2']], 'móvil: celda aparte');
  await js('[data-celda-auto]'); igual(await est('A', 'mobile', 'gridColumn', 'gridRow'), ['auto', 'auto'], 'móvil: Automática no hereda la de escritorio');
  await js('[data-celda-igual]'); igual((await nodo('A')).styles.mobile, {}, 'móvil: igual que escritorio');
  await d.executeScript(`document.querySelector('#vista-desktop').click()`); await esperar(400);

  // ---- Borde por lado ----
  await sel('S'); await js('[data-anadir="fondo.border"]'); // Borde es opcional: se añade con «+» (no escribe nada)
  const lado = (i) => js(`[data-borde-lado="${i}"]`);
  const borde = () => d.executeScript(`const x=getComputedStyle(document.querySelector('#preview [data-id="${ids.S}"]'));return ['Top','Right','Bottom','Left'].map(k=>Math.round(parseFloat(x['border'+k+'Width']))>0?1:0).join('')`);
  await lado(2); igual([await est('S', 'base', 'border', 'borderBottom'), await borde()], [[undefined, '1px solid currentColor'], '0010'], 'borde solo abajo');
  const campo = await d.findElement(By.css('#inspector [data-s="border"]')); await d.executeScript(`arguments[0].scrollIntoView({block:'center',behavior:'instant'})`, campo);
  await campo.click(); await campo.sendKeys(Key.chord(Key.CONTROL, 'a')); await campo.sendKeys('4px solid #f00'); await esperar(300);
  igual([await est('S', 'base', 'border', 'borderBottom', 'borderTop'), await borde()], [[undefined, '4px solid #f00', undefined], '0010'], 'escribir el borde conserva el lado');
  await d.executeScript('document.activeElement.blur()');
  for (const i of [0, 1, 3]) await lado(i);
  igual(await est('S', 'base', 'border', 'borderBottom', 'borderTop'), ['4px solid #f00', undefined, undefined], 'los cuatro lados = el borde de siempre');
  await d.executeScript(`document.querySelector('#vista-mobile').click()`); await esperar(500);
  for (const i of [0, 1, 3]) await lado(i);
  igual([await borde(), await est('S', 'base', 'border')], ['0010', ['4px solid #f00']], 'móvil: solo abajo, sin tocar el escritorio');
  await d.executeScript(`document.querySelector('#vista-desktop').click()`); await esperar(400);

  // ---- Los pequeños ----
  const valor = async (k, val) => { await d.executeScript(`const s=document.querySelector('#inspector [data-s="${k}"]');s.value='${val}';s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))`); await esperar(400); };
  await js('[data-anadir="fondo.color"]'); await valor('color', '#0000ff');
  igual(await d.executeScript(`return getComputedStyle(document.querySelector('#preview [data-id="${ids.H}"]')).color`), 'rgb(0, 0, 255)', 'color de la letra de una sección: lo heredan sus textos');
  await sel('H'); await js('[data-anadir="texto.textTransform"]'); await valor('textTransform', 'uppercase'); igual(await d.executeScript(`return document.querySelector('#preview [data-id="${ids.H}"]').innerText`), 'HOLA MUNDO', 'mayúsculas');
  igual((await nodo('H')).content.text, 'Hola mundo', 'sin cambiar lo escrito');
  await sel('Marco'); await js('[data-anadir="medidas.aspectRatio"]'); await d.executeScript(`const s=document.querySelector('#inspector select[data-ctl-lista="aspectRatio"]');s.value='1 / 1';s.dispatchEvent(new Event('input',{bubbles:true}))`); await esperar(350); // Proporción: lista
  igual(await d.executeScript(`const r=document.querySelector('#preview [data-id="${ids.Marco}"]').getBoundingClientRect();return [r.width,r.height].map(Math.round)`), [200, 200], 'proporción de un contenedor');

  // ---- Export ----
  const html = exportHTML(await guardada());
  v(/text-transform:uppercase/.test(html) && /aspect-ratio:1 \/ 1/.test(html) && /border:4px solid #f00/.test(html) && /border-top:none/.test(html), 'todo llega al export');

  // Candela ya no usa nada que el panel no sepa hacer en rejillas y bordes
  const cand = JSON.parse(readFileSync('docs/landing-candela.json', 'utf8')).page; let trucos = 0;
  walk(cand, (x) => { for (const s of [x.styles.base, x.styles.mobile]) if (s.gridArea) trucos++; });
  igual(trucos, 0, 'Candela: sin gridArea a mano');
} finally { await d.quit(); }
console.log(`\n${ok} comprobaciones OK`);
