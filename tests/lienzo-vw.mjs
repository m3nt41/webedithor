// En el lienzo, `vw` se mide sobre el lienzo (no sobre la ventana con los paneles): lo hecho con vw se ve como en el export.
// Y la landing Candela (docs/landing-candela.json) se abre sin perder nada. Ejecutar: npm run build && node tests/lienzo-vw.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder } from 'selenium-webdriver';
import { createNode as n, normalizePage } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { vwDeLienzo } from '../src/render/renderer.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
let ok = 0; const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const v = (c, m) => igual(Boolean(c), true, m);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const L = (x) => `calc(${x} * var(--lw, 1vw))`;
igual(['21vw', 'min(21vw, 33svh)', '0 6vw 0 0', '-2.5vw', 'calc(100vw - 20px)', '.5svw'].map(vwDeLienzo), [L(21), `min(${L(21)}, 33svh)`, `0 ${L(6)} 0 0`, L(-2.5), `calc(${L(100)} - 20px)`, L('.5')], 'cambia vw dentro de cualquier valor');
igual(['100%', '2rem', '30vh', 'url("a-3vw.png")', '#12vw', 12, undefined].map(vwDeLienzo), ['100%', '2rem', '30vh', 'url("a-3vw.png")', '#12vw', 12, undefined], 'lo demás no se toca');

const p = n('page', { name: 'P', content: { title: 'T' } });
p.children.push(n('section', { name: 'S', styles: { padding: '0' }, children: [n('container', { name: 'C', styles: { width: '50vw', height: '10vw', margin: '0 0 2vw', background: '#c00' } })] }));
const id = p.children[0].children[0].id;
v(/width:50vw/.test(exportHTML(p)), 'el export conserva vw tal cual');

const informe = {};
const candela = JSON.parse(readFileSync('docs/landing-candela.json', 'utf8')).page;
igual(JSON.stringify(normalizePage(candela, informe)) === JSON.stringify(candela) && informe.quitados, 0, 'Candela: se abre sin descartar ni cambiar nada');
igual(exportHTML(candela), readFileSync('docs/landing-candela.html', 'utf8'), 'Candela: el .html es el export de su .json');

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1500, height: 900 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const abrir = async (pag) => { await d.get(url); await d.executeScript(`localStorage.setItem('editor-landings:pagina', arguments[0])`, JSON.stringify(pag)); await d.get(url); await esperar(1000); };
  await abrir(p);
  const proporcion = () => d.executeScript(`const c=document.querySelector('#preview [data-id="${id}"]').getBoundingClientRect(), s=document.querySelector('#preview .stage').clientWidth;return [Math.round(c.width/s*100),Math.round(c.height/s*100)]`);
  igual(await proporcion(), [50, 10], 'escritorio: 50vw es la mitad del lienzo');
  await d.manage().window().setRect({ width: 1150, height: 900 }); await esperar(400);
  igual(await proporcion(), [50, 10], 'al cambiar la ventana se recalcula');
  await d.executeScript(`document.querySelector('#vista-mobile').click()`); await esperar(500);
  igual(await proporcion(), [50, 10], 'móvil: 50vw es la mitad del teléfono');
  igual(await d.executeScript(`let r;JSON.stringify(JSON.parse(localStorage.getItem('editor-landings:pagina')),(k,v)=>(k==='width'?r=v:0,v));return r`), '50vw', 'lo guardado sigue siendo 50vw');

  await d.manage().window().setRect({ width: 1500, height: 900 });
  await abrir(candela);
  igual(await d.executeScript(`return document.querySelectorAll('#preview section').length`), candela.children.length, 'Candela: todas las secciones en el lienzo');
  v(await d.executeScript(`const t=document.querySelector('#preview h1').getBoundingClientRect(), s=document.querySelector('#preview .stage').getBoundingClientRect();return t.right<=s.right+1`), 'Candela: el título gigante cabe en el lienzo');
} finally { await d.quit(); }
console.log(`\n${ok} comprobaciones OK`);
