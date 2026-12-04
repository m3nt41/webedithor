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
import { admiteLado, quePorDefecto, leerLado, ponerLado, quitarLado, RECETAS, receta, recetasDe, quitarReceta, reemplaza, grupoEnReceta } from '../src/animations/recetas.js';
import { exportHTML as exportar } from '../src/export/exporter.js';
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
  assert.deepEqual(leerLado(c), { que: 'tarjetas', lado: 'left', velocidad: 'normal', segundos: 1.2, retraso: 'nada', retrasoSeg: 0 });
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

t('leer nunca escribe: una duración a mano se lee como "Exacta" con sus segundos y cambiar el lado la conserva', () => {
  const c = tarjetas(2); c.animation = { stagger: { effect: 'left', recorrido: 'ancho', ease: 'deslizar', duration: 1.37, step: 0.2 } };
  const copia = JSON.stringify(c);
  assert.deepEqual([leerLado(c).velocidad, leerLado(c).segundos], ['exacta', 1.37]);
  assert.equal(JSON.stringify(c), copia);
  ponerLado(c, { ...leerLado(c), lado: 'right' });
  assert.equal(c.animation.stagger.duration, 1.37); assert.equal(c.animation.stagger.step, 0.2);
  // lo que pone la receta pasa el validador sin perder nada
  const p = normalizePage({ ...createPage(), children: [n('section', { children: [c] })] });
  assert.deepEqual(p.children[0].children[0].animation, c.animation);
});

// ---- Tanda 1: Aparece suave, Uno tras otro, Texto por líneas, Botón con vida, Tarjeta que se levanta ----
const ids = (nodo) => recetasDe(nodo).map((r) => r.id);
t('tanda 1: qué recetas salen en cada tipo', () => {
  assert.deepEqual(ids(n('heading')), ['suave', 'texto']);
  assert.deepEqual(ids(n('text')), ['suave', 'texto']);
  assert.deepEqual(ids(n('button', { styles: { background: '#000' } })), ['suave', 'lado', 'boton']);
  assert.deepEqual(ids(n('container', { styles: { background: '#eee' } })), ['suave', 'lado', 'tarjeta'], 'tarjeta con fondo: se levanta');
  assert.deepEqual(ids(n('container')), ['suave', 'lado'], 'caja sin fondo ni sombra: no hay nada que levantar');
  assert.deepEqual(ids(tarjetas(3)), ['suave', 'cascada', 'lado']);
  assert.deepEqual(ids(n('page')), []);
});

t('tanda 1: cada receta se pone, se lee, sobrevive al validador y se quita sin tocar lo demás', () => {
  const casos = { suave: n('heading'), cascada: tarjetas(3), texto: n('text'), boton: n('button', { styles: { background: '#112233' } }), tarjeta: n('container', { styles: { background: '#eee' } }) };
  for (const [id, nodo] of Object.entries(casos)) {
    const r = receta(id);
    nodo.animation = { press: id === 'boton' ? undefined : { effect: 'dim' } }; // otro grupo que no debe tocarse
    if (id === 'boton') nodo.animation = null;
    r.poner(nodo, r.porDefecto(nodo));
    const def = r.porDefecto(nodo), leido = r.leer(nodo); // (leer trae además los segundos de verdad)
    assert.deepEqual(Object.fromEntries(Object.keys(def).map((k) => [k, leido[k]])), def, `${id}: se lee lo que se puso`);
    const p = normalizePage({ ...createPage(), children: [n('section', { children: [nodo] })] });
    assert.deepEqual(p.children[0].children[0].animation, JSON.parse(JSON.stringify(nodo.animation)), `${id}: el validador no quita nada`);
    quitarReceta(nodo, r);
    assert.equal(r.leer(nodo), null, `${id}: Quitar la borra`);
    if (id !== 'boton') assert.deepEqual(nodo.animation, { press: { effect: 'dim' } }, `${id}: lo demás sigue`);
  }
});

t('tanda 1: ajustes (velocidad, separación, por palabras, botón que se eleva) y "Otra" sin tocar', () => {
  const c = tarjetas(3);
  receta('cascada').poner(c, { velocidad: 'lenta', separacion: 'mucha' });
  assert.equal(c.animation.stagger.duration, 1.1); assert.equal(c.animation.stagger.step, 0.2); assert.equal(c.animation.stagger.effect, 'fade');
  const txt = n('heading');
  receta('texto').poner(txt, { partir: 'palabras', velocidad: 'rapida' });
  assert.deepEqual([txt.animation.text.mode, txt.animation.text.effect, txt.animation.text.duration, txt.animation.text.stagger], ['words', 'fade', 0.45, 0.03]);
  receta('texto').poner(txt, { partir: 'lineas', velocidad: 'lenta' }); // la velocidad cambia la ola, no solo el fundido
  assert.deepEqual([txt.animation.text.duration, txt.animation.text.stagger], [1.1, 0.3]);
  const b = n('button', { styles: { background: '#112233' } });
  receta('boton').poner(b, { estilo: 'eleva' });
  assert.equal(b.animation.hover.effect, 'lift'); assert.deepEqual(receta('boton').leer(b), { estilo: 'eleva' });
  assert.equal(receta('boton').ajustes(n('button')).length, 0, 'un botón sin caja (enlace) no elige estilo: va con subrayado');
  const s = n('image'); s.animation = { appear: { effect: 'fade', duration: 2.3 } };
  assert.deepEqual(receta('suave').leer(s), { velocidad: 'exacta', segundos: 2.3, retraso: 'nada', retrasoSeg: 0 }, 'duración a mano: "Exacta" con sus segundos');
  receta('suave').poner(s, { velocidad: '' });
  assert.equal(s.animation.appear.duration, 2.3, 'y no se toca');
});

t('tiempos: Exacta (segundos a mano, con límites) y Empieza después; sin elegir retraso se conserva el que había', () => {
  const s = n('image'); s.animation = { appear: { effect: 'up', delay: 0.3 } };
  receta('suave').poner(s, { velocidad: 'exacta', segundos: 9 });
  assert.deepEqual([s.animation.appear.duration, s.animation.appear.delay], [5, 0.3], 'tope 5 s; el retraso de antes se queda');
  receta('suave').poner(s, { ...receta('suave').leer(s), retraso: 'mas' });
  assert.equal(s.animation.appear.delay, 0.4);
  receta('suave').poner(s, { ...receta('suave').leer(s), retraso: 'nada' });
  assert.ok(!('delay' in s.animation.appear), 'Enseguida = sin retraso');
  const tx = n('heading'); receta('texto').poner(tx, { partir: 'lineas', velocidad: 'exacta', segundos: 1.4 });
  assert.equal(tx.animation.text.stagger, 0.3, 'Exacta: la ola va a juego con los segundos');
  const c = tarjetas(3); ponerLado(c, { que: 'tarjetas', retraso: 'poco' });
  assert.equal(leerLado(c).retraso, 'poco');
});

t('Esencial: un solo mando por cosa (el desplegable suelto se esconde si lo maneja una receta, salvo algo a mano)', () => {
  const h = n('heading');
  assert.ok(grupoEnReceta(h, 'appear') && grupoEnReceta(h, 'text'), 'vacíos: se usan las recetas');
  assert.ok(!grupoEnReceta(h, 'hover'), 'sin receta para el hover de un título: se ve el desplegable');
  receta('texto').poner(h, {});
  assert.ok(grupoEnReceta(h, 'text'));
  h.animation.appear = { effect: 'up' };
  assert.ok(!grupoEnReceta(h, 'appear'), 'algo a mano que ninguna receta lee: se ve (regla de oro)');
  const c = tarjetas(3); ponerLado(c, { que: 'tarjetas' });
  assert.ok(grupoEnReceta(c, 'stagger') && grupoEnReceta(c, 'appear'));
});

t('tanda 1: dos recetas en el mismo grupo se avisan ("Sustituye a…")', () => {
  const c = n('container', { styles: { background: '#eee' } });
  receta('suave').poner(c, {});
  assert.equal(reemplaza(c, receta('lado')), 'suave');
  assert.equal(reemplaza(c, receta('tarjeta')), null, 'el hover no pisa a la entrada');
  receta('lado').poner(c, receta('lado').porDefecto(c));
  assert.equal(receta('suave').leer(c), null, 'puesta "desde el lado", ya no es "suave"');
});

t('tanda 1: el export sale (texto por líneas lleva su medición, el botón sus estados)', () => {
  const tit = n('heading', { content: { text: 'Hola mundo' } }); receta('texto').poner(tit, {});
  const b = n('button', { content: { text: 'Ir', href: '#' }, styles: { background: '#112233' } }); receta('boton').poner(b, {});
  const h = exportar(normalizePage({ ...createPage(), children: [n('section', { children: [tit, b] })] }));
  assert.ok(h.includes('data-lm'), 'texto por líneas medidas');
  assert.match(h, /:hover/); assert.match(h, /:focus-visible/);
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
  assert.equal(await d.executeScript("return !!document.querySelector('#inspector [data-receta=lado]')"), true);
  // ▶ Verlo aquí: anima en el orden de las filas del lienzo y no guarda nada
  const antes = await guardada();
  const ver = await d.executeScript(`document.querySelector('[data-receta=lado] [data-receta-ver]').click();
    return [...document.querySelector('#preview [data-id="${id}"]').children].map(e=>({t:e.offsetTop,l:e.offsetLeft,r:e.getAnimations()[0]?.effect.getTiming().delay}))`);
  const fila1 = ver.filter((x) => x.t === ver[0].t).sort((a, b) => b.l - a.l).map((x) => x.r);
  assert.deepEqual(fila1, fila1.map((_, i) => i * 120), `la fila 1 sale de derecha a izquierda (${JSON.stringify(ver)})`);
  assert.equal(await guardada(), antes, 'Verlo aquí no guarda nada');
  await esperar(2200);
  assert.equal(await d.executeScript(`return [...document.querySelectorAll('#preview *')].filter(e=>e.getAnimations().length).length`), 0, 'al terminar el lienzo queda quieto');
  ok++; console.log('OK   Editor: la tarjeta sale en Esencial y "Verlo aquí" anima el lienzo en el orden de las filas sin guardar');

  // Ponerla → cascada; velocidad lenta; Quitar
  await d.findElement(By.css('[data-receta=lado] [data-receta-poner]')).click(); await esperar(400);
  assert.deepEqual(await animDe('Tarjetas'), { stagger: { effect: 'left', recorrido: 'ancho', ease: 'deslizar', duration: 1.2, trigger: 'scroll', step: 0.12 } });
  await d.executeScript("const s=document.querySelector('[data-receta=lado] [data-receta-campo=velocidad]');s.value='lenta';s.dispatchEvent(new Event('change',{bubbles:true}))"); await esperar(400);
  assert.equal((await animDe('Tarjetas')).stagger.duration, 1.6);
  mkdirSync('tests/out', { recursive: true });
  await d.executeScript("document.querySelector('#inspector .insp-cuerpo').scrollTop=0"); await esperar(100);
  writeFileSync('tests/out/recetas-panel.png', await d.findElement(By.css('#inspector')).takeScreenshot(), 'base64');
  await d.findElement(By.css('[data-receta=lado] [data-receta-quitar]')).click(); await esperar(400);
  assert.ok(!(await animDe('Tarjetas')), 'Quitar la borra');
  ok++; console.log('OK   Editor: Ponerla, Velocidad y Quitar escriben lo esperado (captura en tests/out/recetas-panel.png)');

  // Título: solo Aparece suave y Texto por líneas (nunca "desde el lado")
  await seleccionar('Titulo');
  assert.deepEqual(await d.executeScript("return [...document.querySelectorAll('#inspector .receta')].map(r=>r.dataset.receta)"), ['suave', 'texto']);
  await d.executeScript("document.querySelector('[data-receta=texto] [data-receta-poner]').click()"); await esperar(400);
  assert.equal((await animDe('Titulo')).text.mode, 'linesm');
  // "Verlo aquí" del texto = el export: copia troceada encima (mismo sitio), líneas medidas, el CSS real; al terminar no queda nada
  const vt = await d.executeScript(`document.querySelector('[data-receta=texto] [data-receta-ver]').click();
    return new Promise((r)=>setTimeout(()=>{const c=document.querySelector('[data-receta-clon]');const o=document.querySelector('#preview [data-type=heading]');
      const a=c.getBoundingClientRect(),b=o.getBoundingClientRect();
      r({lm:c.hasAttribute('data-lm'),piezas:c.querySelectorAll('.w').length,css:/\[data-receta-clon\] \.w\{/.test(document.getElementById('receta-viva').textContent),
        dx:Math.round(a.left-b.left),dy:Math.round(a.top-b.top),oculto:o.style.visibility})},150))`);
  assert.deepEqual(vt, { lm: true, piezas: 1, css: true, dx: 0, dy: 0, oculto: 'hidden' }, JSON.stringify(vt));
  await esperar(2500);
  assert.deepEqual(await d.executeScript("return [!!document.querySelector('[data-receta-clon]'),!!document.getElementById('receta-viva'),document.querySelector('#preview [data-type=heading]').style.visibility]"), [false, false, '']);
  // Velocidad "Exacta…": elegirla no escribe (solo enseña el campo); teclear los segundos sí. Y no hay desplegables repetidos.
  const ex = await d.executeScript(`const s=document.querySelector('[data-receta=texto] [data-receta-campo=velocidad]');s.value='exacta';s.dispatchEvent(new Event('change',{bubbles:true}));
    const c=document.querySelector('[data-receta=texto] [data-receta-num=segundos]');return [c.closest('.receta-seg').hidden,c.value]`);
  assert.deepEqual(ex, [false, '0.7']); assert.equal((await animDe('Titulo')).text.duration, 0.7, 'elegir Exacta no cambia nada');
  await d.executeScript("const c=document.querySelector('[data-receta=texto] [data-receta-num=segundos]');c.value='1.3';c.dispatchEvent(new Event('change',{bubbles:true}))"); await esperar(400);
  assert.equal((await animDe('Titulo')).text.duration, 1.3);
  assert.deepEqual(await d.executeScript("return [document.querySelector('[data-receta=texto] [data-receta-campo=velocidad]').value,!!document.querySelector('#inspector .anim[data-grupo=text]'),!!document.querySelector('#inspector .anim[data-grupo=appear]')]"),
    ['exacta', false, false], 'Animación de texto y Al aparecer no salen sueltos en Esencial');
  // Uno tras otro en la caja: Probar y poner
  await seleccionar('Tarjetas');
  await d.executeScript("document.querySelector('[data-receta=cascada] [data-receta-poner]').click()"); await esperar(400);
  assert.equal((await animDe('Tarjetas')).stagger.effect, 'fade');
  // Tarjeta que se levanta: "Probarlo aquí" activa el hover REAL unos segundos, sin guardar
  await seleccionar('T1');
  const antes2 = await guardada();
  const viva = await d.executeScript("document.querySelector('[data-receta=tarjeta] [data-receta-ver]').click();return document.getElementById('receta-viva')?.textContent||''");
  assert.match(viva, /:hover/); assert.equal(await guardada(), antes2, 'probar no guarda');
  ok++; console.log('OK   Editor: recetas del título, Uno tras otro y Probarlo aquí de la tarjeta');
  await seleccionar('Tarjetas');
  await d.executeScript("document.querySelector('button[aria-label^=\"Completo\"],button[title^=\"Completo\"]').click()"); await esperar(300);
  assert.ok(!(await hayTarjeta()), 'en Completo no sale (están los desplegables)');
  ok++; console.log('OK   Editor: en Completo no salen (están los desplegables)');
} finally { await d.quit(); }
console.log(`\n${ok} comprobaciones OK`);
