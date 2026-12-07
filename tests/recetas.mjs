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
import { admiteLado, quePorDefecto, leerLado, ponerLado, quitarLado, RECETAS, receta, recetasDe, quitarReceta, reemplaza, leerTiempoGrupo, ponerTiempoGrupo, tiemposDe, tablaVelocidad } from '../src/animations/recetas.js';
import { GRUPOS_ANIM } from '../src/animations/index.js';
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

t('mandos de tiempo de cualquier tarjeta: leen sin escribir, escriben los campos de siempre', () => {
  const G = (id) => GRUPOS_ANIM.find((g) => g.id === id);
  const b = n('button'); b.animation = { hover: { effect: 'tint' } };
  assert.deepEqual(tiemposDe(G('hover'), b.animation.hover, b), ['velocidad'], 'el hover: solo velocidad');
  assert.equal(leerTiempoGrupo('hover', 'velocidad', b.animation.hover, G('hover').defaults), 'normal', 'sin duración = la de fábrica = Normal');
  b.animation.hover.duration = 0.25; assert.equal(leerTiempoGrupo('hover', 'velocidad', b.animation.hover, G('hover').defaults), 'normal', '0,25 s (Relleno, Tarjeta) también es Normal');
  b.animation.hover.duration = 0.33; assert.equal(leerTiempoGrupo('hover', 'velocidad', b.animation.hover, G('hover').defaults), '', 'un valor a mano = Otro');
  assert.equal(b.animation.hover.duration, 0.33, 'leer no escribe');
  ponerTiempoGrupo(b, 'hover', 'velocidad', 'rapida'); assert.equal(b.animation.hover.duration, 0.12);
  const c = tarjetas(3); ponerLado(c, { que: 'tarjetas' });
  assert.deepEqual(tiemposDe(G('stagger'), c.animation.stagger, c), ['velocidad', 'retraso', 'separacion']);
  assert.equal(tablaVelocidad('stagger', c.animation.stagger).normal, 1.2, 'de todo su ancho: las velocidades de "Entra desde el lado"');
  ponerTiempoGrupo(c, 'stagger', 'retraso', 'mas'); assert.equal(c.animation.stagger.delay, 0.4);
  ponerTiempoGrupo(c, 'stagger', 'retraso', 'nada'); assert.ok(!('delay' in c.animation.stagger), 'Enseguida no deja delay: 0');
  ponerTiempoGrupo(c, 'stagger', 'separacion', 'mucha'); assert.equal(c.animation.stagger.step, 0.2);
  const h = n('heading'); receta('texto').poner(h, {});
  ponerTiempoGrupo(h, 'text', 'velocidad', 'lenta');
  assert.deepEqual([h.animation.text.duration, h.animation.text.stagger], [1.1, 0.3], 'el texto: la ola va con la velocidad, como la receta');
  assert.deepEqual(receta('texto').leer(h).velocidad, 'lenta', 'y la receta lo lee igual');
  const muelle = { effect: 'up', ease: 'springreal' };
  assert.ok(!tiemposDe(G('appear'), muelle, n('container')).includes('velocidad'), 'con muelle de verdad no hay velocidad (la duración la pone el muelle)');
  assert.deepEqual(tiemposDe(G('hover'), undefined, b), [], 'apagado: nada');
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
  await d.executeScript("localStorage.setItem('editor-landings:pagina', arguments[0])", JSON.stringify(pagina));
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
  const atajos = () => d.executeScript("return [...document.querySelectorAll('#inspector .atajo')].map(b=>b.dataset.receta+(b.classList.contains('on')?'*':''))");
  const tarjeta = (g) => `#inspector section.anim[data-grupo="${g}"]`;

  // Atajo "Entra desde el lado" en la caja: escribe la cascada, abre su tarjeta y se marca
  const id = await seleccionar('Tarjetas');
  assert.deepEqual(await atajos(), ['suave', 'cascada', 'lado'], 'atajos de una caja con tarjetas');
  await d.findElement(By.css('#inspector .atajo[data-receta=lado]')).click(); await esperar(400);
  assert.deepEqual(await animDe('Tarjetas'), { stagger: { effect: 'left', recorrido: 'ancho', ease: 'deslizar', duration: 1.2, trigger: 'scroll', step: 0.12 } });
  assert.deepEqual(await atajos(), ['suave', 'cascada', 'lado*']);
  assert.ok(await d.executeScript(`return document.querySelector('${tarjeta('stagger')}').classList.contains('abierta')`), 'su tarjeta queda abierta');
  // ▶ Verlo aquí de la tarjeta: anima en el orden de las filas del lienzo y no guarda nada
  const antes = await guardada();
  const ver = await d.executeScript(`document.querySelector('${tarjeta('stagger')} [data-ver-anim]').click();
    return [...document.querySelector('#preview [data-id="${id}"]').children].map(e=>({t:e.offsetTop,l:e.offsetLeft,r:e.getAnimations()[0]?.effect.getTiming().delay}))`);
  const fila1 = ver.filter((x) => x.t === ver[0].t).sort((a, b) => b.l - a.l).map((x) => x.r);
  assert.deepEqual(fila1, fila1.map((_, i) => i * 120), `la fila 1 sale de derecha a izquierda (${JSON.stringify(ver)})`);
  assert.equal(await guardada(), antes, 'Verlo aquí no guarda nada');
  await esperar(2200);
  assert.equal(await d.executeScript(`return [...document.querySelectorAll('#preview *')].filter(e=>e.getAnimations().length).length`), 0, 'al terminar el lienzo queda quieto');
  ok++; console.log('OK   Editor: el atajo rellena la tarjeta y ▶ anima el lienzo en el orden de las filas sin guardar');

  // Velocidad Lenta (botón), Separación, ⋯ = Ajustes finos con el cursor en los segundos (sin escribir), y × quita
  await d.findElement(By.css(`${tarjeta('stagger')} [data-anim-t="stagger.velocidad"][data-val="lenta"]`)).click(); await esperar(400);
  assert.equal((await animDe('Tarjetas')).stagger.duration, 1.6);
  const antes3 = await guardada();
  await d.executeScript(`document.querySelector('${tarjeta('stagger')} [data-anim-t-otro]').click()`); await esperar(100);
  assert.deepEqual(await d.executeScript(`return [document.activeElement?.dataset?.a, document.querySelector('${tarjeta('stagger')} details.finos').open]`), ['stagger.duration', true]);
  assert.equal(await guardada(), antes3, '⋯ no escribe');
  mkdirSync('tests/out', { recursive: true });
  await d.executeScript("document.querySelector('#inspector .insp-cuerpo').scrollTop=0"); await esperar(100);
  writeFileSync('tests/out/recetas-panel.png', await d.findElement(By.css('#inspector')).takeScreenshot(), 'base64');
  await d.findElement(By.css(`${tarjeta('stagger')} [data-quitar="stagger"]`)).click(); await esperar(400);
  assert.ok(!(await animDe('Tarjetas')), 'la × de la tarjeta lo quita');
  ok++; console.log('OK   Editor: Velocidad, ⋯ y × de la tarjeta escriben lo esperado (captura en tests/out/recetas-panel.png)');

  // Título: solo Aparece suave y Texto por líneas (nunca "desde el lado")
  await seleccionar('Titulo');
  assert.deepEqual(await atajos(), ['suave', 'texto']);
  await d.executeScript("document.querySelector('#inspector .atajo[data-receta=texto]').click()"); await esperar(400);
  assert.equal((await animDe('Titulo')).text.mode, 'linesm');
  // "Verlo aquí" del texto = el export: copia troceada encima (mismo sitio), líneas medidas, el CSS real; al terminar no queda nada
  const vt = await d.executeScript(`document.querySelector('${tarjeta('text')} [data-ver-anim]').click();
    return new Promise((r)=>setTimeout(()=>{const c=document.querySelector('[data-receta-clon]');const o=document.querySelector('#preview [data-type=heading]');
      const a=c.getBoundingClientRect(),b=o.getBoundingClientRect();
      r({lm:c.hasAttribute('data-lm'),piezas:c.querySelectorAll('.w').length,css:/\[data-receta-clon\] \.w\{/.test(document.getElementById('receta-viva').textContent),
        dx:Math.round(a.left-b.left),dy:Math.round(a.top-b.top),oculto:o.style.visibility})},150))`);
  assert.deepEqual(vt, { lm: true, piezas: 1, css: true, dx: 0, dy: 0, oculto: 'hidden' }, JSON.stringify(vt));
  await esperar(2500);
  assert.deepEqual(await d.executeScript("return [!!document.querySelector('[data-receta-clon]'),!!document.getElementById('receta-viva'),document.querySelector('#preview [data-type=heading]').style.visibility]"), [false, false, '']);
  // Un atajo que pisa otro: lo dice y Deshacer lo devuelve
  await d.executeScript("document.querySelector('#inspector .atajo[data-receta=suave]').click()"); await esperar(300);
  await d.executeScript("const h=document.querySelector('#inspector select[data-a=\"appear.effect\"]');h.value='up';h.dispatchEvent(new Event('input',{bubbles:true}))"); await esperar(400);
  assert.equal((await animDe('Titulo')).appear.effect, 'up');
  await d.executeScript("document.querySelector('#inspector .atajo[data-receta=suave]').click()"); await esperar(400);
  assert.equal((await animDe('Titulo')).appear.effect, 'fade');
  assert.match(await d.executeScript("return document.querySelector('#toast-ia').textContent"), /Aparece suave.*Al aparecer/);
  await d.executeScript("document.querySelector('#toast-ia button').click()"); await esperar(400);
  assert.equal((await animDe('Titulo')).appear.effect, 'up', 'Deshacer devuelve lo que había');
  ok++; console.log('OK   Editor: atajos del título, ▶ del texto y el aviso con Deshacer al pisar algo');
  // Uno tras otro en la caja
  await seleccionar('Tarjetas');
  await d.executeScript("document.querySelector('#inspector .atajo[data-receta=cascada]').click()"); await esperar(400);
  assert.equal((await animDe('Tarjetas')).stagger.effect, 'fade');
  // Tarjeta que se levanta: ▶ de su hover activa el hover REAL unos segundos, sin guardar
  await seleccionar('T1');
  await d.executeScript("document.querySelector('#inspector .atajo[data-receta=tarjeta]').click()"); await esperar(400);
  const antes2 = await guardada();
  const viva = await d.executeScript(`document.querySelector('${tarjeta('hover')} [data-ver-anim]').click();return document.getElementById('receta-viva')?.textContent||''`);
  assert.match(viva, /:hover/); assert.equal(await guardada(), antes2, 'probar no guarda');
  ok++; console.log('OK   Editor: Uno tras otro y ▶ del hover de la tarjeta');
} finally { await d.quit(); }
console.log(`\n${ok} comprobaciones OK`);
