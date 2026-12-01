// Cruceta de espacio interior (src/ui/cruceta.js): lógica + Firefox real sobre dist/editor.html.
// Ejecutar: npm run build && node tests/cruceta.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By, Key, Origin } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
import { ladosDeModo, verToken, leerTecleado, anchoConMargen } from '../src/ui/espaciado.js';
let ok = 0; const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';

igual([ladosDeModo(3, 'todos'), ladosDeModo(3, 'opuestos'), ladosDeModo(3, 'cada')], [[0, 1, 2, 3], [1, 3], [3]], 'el centro decide qué lados van juntos');
igual(['24px', '2rem', '0', null, '5%'].map(verToken), ['24', '2rem', '0', '', '5%'], 'los px se ven sin unidad; lo demás tal cual');
igual(['24', '-3', '', '4px 5px'].map(leerTecleado), ['24px', null, null, null], 'lo tecleado: número = px; negativos, vacío y varios valores no');

const im = { type: 'image' };
igual(['100%', 'calc(100% - 8px)', '400px'].map((w) => anchoConMargen(im, w, 'margin', ['0px', '10px', '0px', '30px']).width), ['calc(100% - 40px)', 'calc(100% - 40px)', undefined], 'imagen a todo el ancho: el margen se descuenta; un ancho propio no se toca');
igual([anchoConMargen(im, 'calc(100% - 8px)', 'margin', ['0px', '0px', '0px', '0px']).width, anchoConMargen({ type: 'text' }, '100%', 'margin', ['0px', '9px', '0px', '9px']).width, anchoConMargen(im, '100%', 'margin', ['0', 'auto', '0', 'auto']).width], ['100%', undefined, undefined], 'sin margen vuelve al 100 %; otros elementos y auto no cambian');

const pagina = n('page', { name: 'Página', content: { title: 'T' } });
pagina.children.push(n('section', { name: 'Sec', styles: { padding: '60px 40px' }, children: [
  n('text', { name: 'Raro', content: { text: 'hola' }, styles: { padding: '2rem 10px 5%' } }),
  n('text', { name: 'Libre', content: { text: 'hola' } }),
  n('image', { name: 'Foto', content: { src: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"/>', alt: '' }, styles: { width: '100%', maxWidth: '700px' } }),
  n('button', { name: 'Boton', content: { text: 'Ver', href: '#' }, styles: { padding: '12px 24px', fontSize: '16px' } }),
] }));
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1500, height: 1000 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo'); localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pagina));
  await d.get(url); await esperar(800);
  const nodo = async (nombre) => { await esperar(500); let r; walk(JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)), (x) => { if (x.name === nombre) r = x; }); return r; };
  const pad = async (nombre, donde = 'base') => (await nodo(nombre)).styles[donde].padding;
  const sel = async (nombre) => { const id = (await nodo(nombre)).id; await d.executeScript(`document.querySelector('#preview [data-id="${id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(300); };
  const buscar = async (css) => { const e = await d.findElement(By.css('#inspector ' + css)); await d.executeScript(`arguments[0].scrollIntoView({block:'center',behavior:'instant'})`, e); return e; };
  const brazo = (i) => buscar(`[data-lado="${i}"] svg`);
  const num = (i) => buscar(`[data-cruz="${i}"]`);
  const ver = () => d.executeScript(`return [...document.querySelectorAll('#inspector [data-cruz]')].sort((a,b)=>a.dataset.cruz-b.dataset.cruz).map(x=>x.value)`);
  const arrastrar = async (i, x, y) => { const e = await brazo(i); const m = { origin: Origin.POINTER, x: x / 2, y: y / 2 }; await d.actions({ async: true }).move({ origin: e }).press().move(m).move(m).release().perform(); };
  const clic = async (i, tecla) => { const e = await brazo(i); let a = d.actions({ async: false }); if (tecla) a = a.keyDown(tecla); a = a.move({ origin: e }).press().release(); if (tecla) a = a.keyUp(tecla); await a.perform(); };
  const centro = async () => (await buscar('[data-cruz-centro]')).click();
  const deshacer = async () => { await d.executeScript('document.activeElement.blur()'); await d.actions({ async: true }).keyDown(Key.CONTROL).sendKeys('z').keyUp(Key.CONTROL).perform(); };

  await sel('Sec');
  igual(await ver(), ['60', '40', '60', '40'], 'la sección muestra sus cuatro lados');
  await arrastrar(0, 0, -40);
  igual(await pad('Sec'), '80px 40px', 'arrastrar hacia afuera (Opuestos) sube arriba y abajo');
  igual(await ver(), ['80', '40', '80', '40'], 'los números siguen el arrastre');
  await deshacer(); igual(await pad('Sec'), '60px 40px', 'un solo Ctrl+Z deshace todo el arrastre');
  igual(await ver(), ['60', '40', '60', '40'], 'deshacer devuelve los números');
  await arrastrar(3, 40, 0); igual(await pad('Sec'), '60px 20px', 'arrastrar hacia adentro encoge izquierda y derecha');
  await arrastrar(3, 90, 0); igual(await pad('Sec'), '60px 0px', 'nunca baja de 0');
  await deshacer(); await deshacer();
  await clic(0); igual(await pad('Sec'), '64px 40px', 'clic = +4');
  await clic(0, Key.SHIFT); igual(await pad('Sec'), '96px 40px', 'Shift + clic = +32');
  await clic(0, Key.ALT); igual(await pad('Sec'), '92px 40px', 'Alt + clic resta 4');
  await centro(); // Cada uno
  await clic(1); igual(await pad('Sec'), '92px 44px 92px 40px', 'Cada uno: solo ese lado');
  await centro(); // Todos
  const e = await num(2); await e.sendKeys(Key.chord(Key.CONTROL, 'a')); await e.sendKeys('30');
  igual(await pad('Sec'), '30px', 'Todos: escribir un número cambia los cuatro');
  await e.sendKeys(Key.ARROW_UP, Key.chord(Key.SHIFT, Key.ARROW_UP)); igual(await pad('Sec'), '39px', 'flecha +1 y Shift + flecha +8');
  igual(await ver(), ['39', '39', '39', '39'], 'los otros lados se ponen al día mientras se escribe');
  await e.sendKeys(Key.chord(Key.CONTROL, 'a')); await e.sendKeys('abc', Key.TAB);
  igual([await pad('Sec'), (await ver())[2]], ['39px', '39'], 'algo inválido no se guarda y al salir se ve lo guardado');
  await deshacer(); // redibuja el panel con el "quitar" al día
  await d.executeScript(`document.querySelector('#inspector [data-cruz-quitar]').click()`);
  igual(await pad('Sec'), undefined, 'quitar borra el espacio interior');
  await deshacer(); igual(typeof await pad('Sec'), 'string', 'y quitar se deshace');

  await centro(); await centro(); // Todos -> Opuestos -> Cada uno
  await sel('Raro');
  igual(await ver(), ['2rem', '10', '5%', '10'], 'un valor raro se muestra tal cual');
  igual(await pad('Raro'), '2rem 10px 5%', 'y abrirlo no lo toca');
  await clic(1); igual(await pad('Raro'), '2rem 14px 5% 10px', 'tocar un lado conserva las unidades de los demás');
  const r = await num(3); await r.sendKeys(Key.chord(Key.CONTROL, 'a')); await r.sendKeys('1.5rem');
  igual(await pad('Raro'), '2rem 14px 5% 1.5rem', 'el número acepta otra unidad');

  await sel('Libre');
  igual(await ver(), ['', '', '', ''], 'sin valor: vacío');
  await clic(0); igual(await pad('Libre'), '4px 0px 0px', 'sin valor: parte de lo que mide');

  await sel('Boton');
  await d.executeScript(`document.querySelector('#inspector [data-cruceta]').closest('details.avanzado').open = true`); await esperar(150);
  igual(await ver(), ['12', '24', '12', '24'], 'en botones está dentro de "a mano"');
  await clic(0); igual(await pad('Boton'), '16px 24px 12px', 'y también escribe');

  // Imagen: a la vista el espacio exterior; el interior, en "a mano"
  await sel('Foto');
  igual(await d.executeScript(`return [...document.querySelectorAll('#inspector [data-cruceta]')].map((c) => c.dataset.cruceta + (c.closest('details.avanzado') ? ':a mano' : ''))`), ['margin', 'padding:a mano'], 'imagen: margen a la vista y padding en "a mano"');
  const est = async () => { const { margin, width, padding } = (await nodo('Foto')).styles.base; return [margin, width, padding]; };
  await clic(3); igual(await est(), ['0px 0px 0px 4px', 'calc(100% - 4px)', undefined], 'imagen: la cruceta mueve el margen y descuenta el ancho');
  await arrastrar(3, -72, 0); igual((await est()).slice(0, 2), ['0px 0px 0px 40px', 'calc(100% - 40px)'], 'imagen: arrastrar también');
  await deshacer(); igual((await est()).slice(0, 2), ['0px 0px 0px 4px', 'calc(100% - 4px)'], 'imagen: un Ctrl+Z deshace margen y ancho juntos');
  await d.executeScript(`document.querySelector('#inspector [data-cruz-quitar="margin"]').click()`);
  igual(await est(), [undefined, '100%', undefined], 'imagen: quitar devuelve el ancho');

  // Móvil: solo cambia el móvil
  await sel('Sec');
  const antes = await pad('Sec');
  await d.executeScript(`document.querySelector('#vista-mobile').click()`); await esperar(500);
  igual(await d.executeScript(`return !!document.querySelector('#inspector .cruceta.heredado')`), true, 'móvil: se marca como heredado');
  await clic(0);
  igual([await pad('Sec'), !!(await pad('Sec', 'mobile'))], [antes, true], 'móvil: el escritorio no cambia');
} finally { await d.quit(); }
console.log(`\n${ok} comprobaciones OK`);
