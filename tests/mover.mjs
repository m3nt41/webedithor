// Mando "Mover" (src/ui/mover.js): lógica + Firefox real. Mide dónde queda cada cosa en el lienzo Y en el HTML exportado
// (escritorio y teléfono), no solo el CSS que se guarda. Ejecutar: npm run build && node tests/mover.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Builder, By, Key } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { createElement } from '../src/blocks/elements.js';
import { exportHTML } from '../src/export/exporter.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
import { posicionDe, tokensPosicion } from '../src/ui/espaciado.js';
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';

igual([['0px', 'auto', '0px', 'auto'], ['0px', '0px', '0px', 'auto'], ['0px', 'auto', '0px', '0px'], [null, null, null, null]].map((t) => posicionDe(t, null)), [1, 2, 0, 0], 'lee la posición de los márgenes auto');
igual([{ izq: 0, der: 0, alineado: 'center' }, { izq: 50, der: 50 }, { izq: 90, der: 0 }, { izq: 0, der: 90 }].map((m) => posicionDe([null, null, null, null], m)), [1, 1, 2, 0], 'sin auto, mira dónde se ve');
igual([0, 1, 2].map((p) => tokensPosicion(['5px', 'auto', null, '20px'], p).join(' ')), ['5px auto 0px 20px', '5px auto 0px auto', '5px 0px 0px auto'], 'escribe la posición conservando lo demás');

const con = (id, name) => Object.assign(createElement(id), { name });
const pagina = n('page', { name: 'Página', content: { title: 'T' } });
const sec = con('section', 'Sec');
const largo = con('text', 'Largo'); largo.content.text = 'Un párrafo muy largo que ocupa varias líneas enteras. '.repeat(12);
const cent = con('heading', 'Cent'); cent.styles.base.textAlign = 'center';
sec.children.push(con('heading', 'Titulo'), con('text', 'Texto'), largo, cent, con('button', 'Boton'), con('image', 'Foto'), con('icon', 'Icono'));
const fila = n('container', { name: 'Fila', styles: { display: 'flex', flexDirection: 'row', gap: '10px', minHeight: '200px', alignItems: 'flex-start' }, children: [con('button', 'A'), con('button', 'B')] });
sec.children.push(fila);
pagina.children.push(sec);

const dir = mkdtempSync(join(tmpdir(), 'mover-'));
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1600, height: 1000 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo'); localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pagina));
  await d.get(url); await esperar(900);
  const guardada = async () => { await esperar(500); return JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)); };
  const nodo = async (nombre) => { let r; walk(await guardada(), (x) => { if (x.name === nombre) r = x; }); return r; };
  const ids = {}; walk(pagina, (x) => { ids[x.name] = x.id; });
  const sel = async (nombre) => { await d.executeScript(`document.querySelector('#preview [data-id="${ids[nombre]}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(300); };
  const DIR = { '↑': 0, '→': 1, '↓': 2, '←': 3 };
  const mover = async (flechas, tecla) => { for (const f of flechas) { const e = await d.findElement(By.css(`#inspector [data-mover="${DIR[f] ?? 'volver'}"]`)); await d.executeScript(`arguments[0].scrollIntoView({block:'center',behavior:'instant'})`, e); let a = d.actions({ async: false }); if (tecla) a = a.keyDown(tecla); a = a.move({ origin: e }).click(); if (tecla) a = a.keyUp(tecla); await a.perform(); await esperar(120); } };
  // posición del elemento dentro de la sección: hueco a izquierda y derecha, y su y
  const donde = (nombre) => d.executeScript(`const e=document.querySelector('#preview [data-id="${ids[nombre]}"]').getBoundingClientRect(), s=document.querySelector('#preview [data-id="${ids.Sec}"]'), b=s.getBoundingClientRect(), c=getComputedStyle(s); return { izq: Math.round(e.left-b.left-parseFloat(c.paddingLeft)), der: Math.round(b.right-parseFloat(c.paddingRight)-e.right), y: Math.round(e.top), w: Math.round(e.width) }`);
  const toast = () => d.executeScript(`return document.body.innerText.includes(arguments[0])`, 'Ocupa todo el ancho');
  const centrado = (p) => Math.abs(p.izq - p.der) <= 1 && p.izq > 5;
  const deshacer = async () => { await d.executeScript('document.activeElement.blur()'); await d.actions({ async: true }).keyDown(Key.CONTROL).sendKeys('z').keyUp(Key.CONTROL).perform(); await esperar(400); };

  for (const nombre of ['Boton', 'Foto', 'Icono', 'Titulo', 'Texto']) {
    await sel(nombre);
    const antes = JSON.stringify((await nodo(nombre)).styles);
    await mover('→'); v(centrado(await donde(nombre)), `${nombre}: → lo centra`);
    await mover('→'); { const p = await donde(nombre); v(p.der === 0 && p.izq > 5, `${nombre}: otra → lo lleva a la derecha`); }
    await mover('→'); v((await donde(nombre)).der === 0, `${nombre}: una más no hace nada`);
    await mover('←'); v(centrado(await donde(nombre)), `${nombre}: ← vuelve al centro`);
    await mover('←'); { const p = await donde(nombre); v(p.izq === 0 && p.der > 5, `${nombre}: ← otra vez, a la izquierda`); }
    const y0 = (await donde(nombre)).y;
    await mover('↓↓'); igual((await donde(nombre)).y - y0, 16, `${nombre}: ↓ ↓ baja 16 px`);
    await mover('↑'); igual((await donde(nombre)).y - y0, 8, `${nombre}: ↑ sube 8 px`);
    await mover('↓', Key.SHIFT); igual((await donde(nombre)).y - y0, 40, `${nombre}: Shift + ↓ baja 32 px`);
    await mover('↑↑', Key.SHIFT); igual((await donde(nombre)).y - y0, 0, `${nombre}: ↑ se para al pegarse a lo de arriba`);
    await mover('→↓'); await mover('o'); igual(JSON.stringify((await nodo(nombre)).styles), antes, `${nombre}: Volver lo deja exactamente como estaba`);
  }
  await sel('Boton'); await mover('→o→↓'); // tras Volver se olvida lo viejo
  await mover('o'); igual((await nodo('Boton')).styles.base.margin, undefined, 'mover, Volver y mover otra vez también vuelve');
  await sel('Cent'); await mover('→'); v((await donde('Cent')).der === 0, 'un título con texto centrado parte del centro: → lo lleva a la derecha');
  await mover('o');
  await sel('Largo'); const l0 = JSON.stringify((await nodo('Largo')).styles);
  await mover('→'); v(await toast(), 'un párrafo que llena el ancho avisa de que no hay sitio');
  igual(JSON.stringify((await nodo('Largo')).styles), l0, 'y no escribe nada');

  // Fila
  const orden = async () => (await nodo('Fila')).children.map((x) => x.name).join('');
  await sel('A'); await mover('→'); igual(await orden(), 'BA', 'fila: → lo cambia de sitio con su vecino');
  await mover('→'); igual(await orden(), 'BA', 'fila: en el borde no hace nada');
  await mover('←'); igual(await orden(), 'AB', 'fila: ← lo devuelve');
  const yA = (await donde('A')).y, yB = (await donde('B')).y;
  await mover('↓'); v((await donde('A')).y > yA + 20 && (await donde('B')).y === yB, 'fila: ↓ lo baja sin mover al vecino');
  await mover('o'); igual((await donde('A')).y, yA, 'fila: Volver');

  // Deshacer
  await sel('Boton'); await mover('→'); await esperar(1300); await mover('↓'); await deshacer();
  v(centrado(await donde('Boton')), 'Ctrl+Z deshace solo el último movimiento');
  await deshacer(); igual((await donde('Boton')).izq, 0, 'y otro Ctrl+Z, el anterior');

  // Exportado: se ve igual y nada se sale
  await sel('Boton'); await mover('→↓'); await sel('Foto'); await mover('→→'); await sel('Titulo'); await mover('→');
  const enEditor = { b: await donde('Boton'), f: await donde('Foto'), t: await donde('Titulo') };
  const f = join(dir, 'x.html');
  const medirExport = async (ancho) => {
    await d.manage().window().setRect({ width: ancho, height: 900 });
    return d.executeScript(`const s=document.querySelector('section'), b=s.getBoundingClientRect(), c=getComputedStyle(s);
      const m=(e)=>{const r=e.getBoundingClientRect();return{izq:Math.round(r.left-b.left-parseFloat(c.paddingLeft)),der:Math.round(b.right-parseFloat(c.paddingRight)-r.right)}};
      return { t:m(s.children[0]), b:m(s.children[4]), f:m(s.children[5]), desborda: document.documentElement.scrollWidth-document.documentElement.clientWidth }`);
  };
  writeFileSync(f, exportHTML(await guardada()));
  const pest = await d.getWindowHandle();
  await d.switchTo().newWindow('window'); await d.get(pathToFileURL(f).href);
  for (const ancho of [1400, 520]) {
    const x = await medirExport(ancho);
    v(centrado(x.b) && centrado(x.t) && x.f.der === 0, `exportado a ${ancho} px: botón y título centrados, foto a la derecha`);
    v(x.desborda <= 0, `exportado a ${ancho} px: nada se sale de la pantalla`);
  }
  await d.close(); await d.switchTo().window(pest);
  v(centrado(enEditor.b) && enEditor.f.der === 0, 'igual que en el lienzo');

  // Móvil: aparte
  await d.manage().window().setRect({ width: 1600, height: 1000 });
  const base = JSON.stringify((await nodo('Boton')).styles.base);
  await d.executeScript(`document.querySelector('#vista-mobile').click()`); await esperar(500);
  await sel('Boton'); await mover('→'); v((await donde('Boton')).der === 0, 'móvil: parte de la posición de escritorio');
  { const b = (await nodo('Boton')).styles; igual(JSON.stringify(b.base), base, 'móvil: el escritorio no cambia'); v(!!b.mobile.margin, 'móvil: se guarda en móvil'); }
  await mover('o'); igual((await nodo('Boton')).styles.mobile.margin, undefined, 'móvil: Volver quita lo de móvil');
  await d.executeScript(`document.querySelector('#vista-desktop')?.click()`);
  await sel('Sec'); igual(await d.executeScript(`return !!document.querySelector('#inspector [data-mando]')`), false, 'las secciones no tienen Mover');
} finally { await d.quit(); rmSync(dir, { recursive: true, force: true }); }
console.log(`\n${ok} comprobaciones OK`);
