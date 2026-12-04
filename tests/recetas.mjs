// Recetas de un clic (2026-12-04, hoja de ruta paso 2): "Entra desde el lado" (animations/recetas.js + ui/recetas.js).
// (1) Lógica: dónde se ofrece, qué escribe (solo grupos normales), leer nunca escribe, cambiar "qué entra" quita la otra versión.
// (2) Export en Firefox: una cascada en tren con columnas auto-fit toma el orden de las FILAS REALES (script data-tren).
// (3) Editor en Firefox (dist/editor.html): la tarjeta sale en Esencial y no en Completo; Ponerla / Velocidad / Quitar;
//     "▶ Verlo aquí" anima el lienzo sin guardar nada y en el orden de las filas. Captura del panel en tests/out/recetas-panel.png.
// Ejecutar: npm run build && node tests/recetas.mjs
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By } from 'selenium-webdriver';
import { createNode as n, createPage, normalizePage, walk } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { admiteLado, quePorDefecto, leerLado, ponerLado, quitarLado } from '../src/animations/recetas.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0;
const t = (nombre, fn) => { fn(); ok++; console.log('OK  ', nombre); };
const tarjetas = (k, estilos) => n('container', { name: 'Tarjetas', styles: estilos, children: Array.from({ length: k }, (_, i) => n('container', { name: `T${i + 1}`, styles: { background: '#d9c9a8', height: '160px' } })) });

// ---- (1) Lógica ----
t('dónde se ofrece: cajas, fotos, botones, iconos y cajas o secciones con varios hijos; nunca títulos ni párrafos', () => {
  for (const tipo of ['container', 'image', 'button', 'icon']) assert.ok(admiteLado(n(tipo)), tipo);
  assert.ok(!admiteLado(n('heading')) && !admiteLado(n('text')) && !admiteLado(n('page')));
  assert.ok(!admiteLado(n('section')), 'sección vacía: no');
  assert.ok(admiteLado(n('section', { children: [n('container'), n('container')] })));
  assert.equal(quePorDefecto(tarjetas(3)), 'tarjetas');
  assert.equal(quePorDefecto(n('container', { children: [n('heading'), n('text')] })), 'caja', 'una tarjeta con texto dentro entra entera');
  assert.equal(quePorDefecto(n('image')), 'caja');
});

t('ponerLado escribe solo Cascada o Al aparecer, con Todo su ancho + Deslizar; leerLado lo reconoce; quitar lo borra', () => {
  const c = tarjetas(3);
  assert.equal(leerLado(c), null);
  ponerLado(c, { que: 'tarjetas' });
  assert.deepEqual(c.animation, { stagger: { effect: 'left', recorrido: 'ancho', ease: 'deslizar', duration: 1.2, trigger: 'scroll', step: 0.12 } });
  assert.deepEqual(leerLado(c), { que: 'tarjetas', lado: 'left', velocidad: 'normal' });
  ponerLado(c, { ...leerLado(c), que: 'caja', velocidad: 'rapida', lado: 'right' });
  assert.ok(!c.animation.stagger, 'cambiar a "la caja entera" quita la cascada');
  assert.equal(c.animation.appear.duration, 0.8);
  quitarLado(c);
  assert.equal(c.animation, null);
  // conserva lo que ya hubiera en el grupo y no toca otros grupos
  const b = n('button'); b.animation = { hover: { effect: 'lift' }, appear: { effect: 'up', trigger: 'load', delay: 0.3 } };
  ponerLado(b, {});
  assert.deepEqual(b.animation.hover, { effect: 'lift' });
  assert.equal(b.animation.appear.trigger, 'load'); assert.equal(b.animation.appear.delay, 0.3);
});

t('leer nunca escribe: una duración a mano se lee como velocidad "" y cambiar el lado la conserva', () => {
  const c = tarjetas(2); c.animation = { stagger: { effect: 'left', recorrido: 'ancho', ease: 'deslizar', duration: 1.37, step: 0.2 } };
  const copia = JSON.stringify(c);
  assert.equal(leerLado(c).velocidad, '');
  assert.equal(JSON.stringify(c), copia);
  ponerLado(c, { ...leerLado(c), lado: 'right' });
  assert.equal(c.animation.stagger.duration, 1.37); assert.equal(c.animation.stagger.step, 0.2);
  // lo que pone la receta pasa el validador sin perder nada
  const p = normalizePage({ ...createPage(), children: [n('section', { children: [c] })] });
  assert.deepEqual(p.children[0].children[0].animation, c.animation);
});

// ---- (2) Export con columnas auto-fit ----
const autoFit = tarjetas(5, { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' });
ponerLado(autoFit, { que: 'tarjetas' });
const pagExp = normalizePage({ ...createPage(), children: [n('section', { styles: { height: '120vh' } }), n('section', { styles: { padding: '40px' }, children: [autoFit] })] });
const html = exportHTML(pagExp);
t('export: auto-fit lleva data-tren y el script de filas; una cuadrícula con columnas fijas no', () => {
  assert.match(html, /data-tren="0,0\.12,"/);
  assert.ok(html.includes('const ordenTrenDom='));
  const fija = tarjetas(3, { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)' }); ponerLado(fija, { que: 'tarjetas' });
  const h2 = exportHTML(normalizePage({ ...createPage(), children: [n('section', { children: [fija] })] }));
  assert.ok(!h2.includes('data-tren') && !h2.includes('ordenTrenDom'));
});

mkdirSync('tests/out', { recursive: true });
const archivo = resolve('tests/out/recetas-autofit.html');
writeFileSync(archivo, html);
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  // 1100 px de ventana: caben 3 por fila (5 tarjetas = fila de 3 + fila de 2)
  await d.manage().window().setRect({ width: 1100, height: 900 });
  await d.get(pathToFileURL(archivo).href);
  const turnos = await d.executeScript(`const c=document.querySelector('[data-tren]');return [...c.children].map(e=>({t:e.offsetTop,r:e.style.animationDelay}))`);
  const filas = [...new Set(turnos.map((x) => x.t))].length;
  assert.equal(filas, 2, `dos filas (${JSON.stringify(turnos)})`);
  assert.deepEqual(turnos.map((x) => x.r.split(',').map((v) => parseFloat(v))), [[0.24, 0.24], [0.12, 0.12], [0, 0], [0.48, 0.48], [0.36, 0.36]], 'fila 1 de derecha a izquierda, luego la fila 2');
  ok++; console.log('OK   Firefox: auto-fit toma el orden de las filas reales');

  // ---- (3) Editor ----
  await d.manage().window().setRect({ width: 1500, height: 1000 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const pagina = n('page', { name: 'Página', content: { title: 'Recetas' } });
  pagina.children.push(n('section', { name: 'Sec', styles: { padding: '40px' }, children: [tarjetas(3, { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }), n('heading', { name: 'Titulo', content: { text: 'Hola' } })] }));
  await d.get(url);
  await d.executeScript("localStorage.setItem('editor-landings:modo','esencial'); localStorage.setItem('editor-landings:pagina', arguments[0])", JSON.stringify(pagina));
  await d.get(url); await esperar(700);
  const LS = 'editor-landings:pagina';
  const guardada = async () => { await esperar(450); return await d.executeScript(`return localStorage.getItem('${LS}')`); };
  const animDe = async (nombre) => { let a; walk(JSON.parse(await guardada()), (x) => { if (x.name === nombre) a = x.animation; }); return a; };
  const seleccionar = async (nombre) => {
    let id; walk(JSON.parse(await guardada()), (x) => { if (x.name === nombre) id = x.id; });
    await d.executeScript(`document.querySelector('#preview [data-id="${id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
    await esperar(300);
    await d.executeScript("document.querySelector('[data-tab=movimiento]')?.click()"); await esperar(200);
    return id;
  };
  const hayTarjeta = () => d.executeScript("const r=document.querySelector('#inspector .receta');return !!r && r.offsetParent!==null");

  const id = await seleccionar('Tarjetas');
  assert.ok(await hayTarjeta(), 'en Esencial sale la tarjeta');
  assert.equal(await d.executeScript("return document.querySelector('#inspector .receta').textContent.includes('Entra desde el lado')"), true);
  // ▶ Verlo aquí: anima en el orden de las filas del lienzo y no guarda nada
  const antes = await guardada();
  const ver = await d.executeScript(`document.querySelector('[data-receta-ver]').click();
    return [...document.querySelector('#preview [data-id="${id}"]').children].map(e=>({t:e.offsetTop,l:e.offsetLeft,r:e.getAnimations()[0]?.effect.getTiming().delay}))`);
  const fila1 = ver.filter((x) => x.t === ver[0].t).sort((a, b) => b.l - a.l).map((x) => x.r);
  assert.deepEqual(fila1, fila1.map((_, i) => i * 120), `la fila 1 sale de derecha a izquierda (${JSON.stringify(ver)})`);
  assert.equal(await guardada(), antes, 'Verlo aquí no guarda nada');
  await esperar(2200);
  assert.equal(await d.executeScript(`return [...document.querySelectorAll('#preview *')].filter(e=>e.getAnimations().length).length`), 0, 'al terminar el lienzo queda quieto');
  ok++; console.log('OK   Editor: la tarjeta sale en Esencial y "Verlo aquí" anima el lienzo en el orden de las filas sin guardar');

  // Ponerla → cascada; velocidad lenta; Quitar
  await d.findElement(By.css('[data-receta-poner]')).click(); await esperar(400);
  assert.deepEqual(await animDe('Tarjetas'), { stagger: { effect: 'left', recorrido: 'ancho', ease: 'deslizar', duration: 1.2, trigger: 'scroll', step: 0.12 } });
  await d.executeScript("const s=document.querySelector('[data-receta-campo=velocidad]');s.value='lenta';s.dispatchEvent(new Event('change',{bubbles:true}))"); await esperar(400);
  assert.equal((await animDe('Tarjetas')).stagger.duration, 1.6);
  mkdirSync('tests/out', { recursive: true });
  writeFileSync('tests/out/recetas-panel.png', await d.findElement(By.css('#inspector .receta')).takeScreenshot(), 'base64');
  await d.findElement(By.css('[data-receta-quitar]')).click(); await esperar(400);
  assert.ok(!(await animDe('Tarjetas')), 'Quitar la borra');
  ok++; console.log('OK   Editor: Ponerla, Velocidad y Quitar escriben lo esperado (captura en tests/out/recetas-panel.png)');

  // Título suelto: sin receta. Completo: sin tarjeta.
  await seleccionar('Titulo');
  assert.ok(!(await hayTarjeta()), 'un título no la ofrece');
  await seleccionar('Tarjetas');
  await d.executeScript("document.querySelector('button[aria-label^=\"Completo\"],button[title^=\"Completo\"]').click()"); await esperar(300);
  assert.ok(!(await hayTarjeta()), 'en Completo no sale (están los desplegables)');
  ok++; console.log('OK   Editor: no sale en un título ni en Completo');
} finally { await d.quit(); }
console.log(`\n${ok} comprobaciones OK`);
