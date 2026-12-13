// ARREGLOS DE LA AUDITORÍA DEL 2026-11-29 (docs/auditoria-2026-11-29.md): F6, F7, F8, F9, F10, F11, M2 y M5. Firefox real, dist/editor.html.
// (F1 y F3 los vigila lienzo-quieto; F12, las pruebas de la CLI.)
// Ejecutar: npm run build && node tests/arreglos-auditoria.mjs
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By, Key } from 'selenium-webdriver';
import { createPage, createNode as n, walk } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { createBlock } from '../src/blocks/index.js';
import { opcionesFirefox, DESCARGAS } from '../tools/lib-tests.mjs';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const crudo = JSON.parse(readFileSync(resolve('docs/demo-estrella.json'), 'utf8'));
const demo = () => structuredClone(crudo.page ?? crudo);
const buscar = (raiz, f) => { let r = null; walk(raiz, (x) => { if (!r && f(x)) r = x; }); return r; };

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
const js = (s, ...a) => d.executeScript(s, ...a);
const $ = (c) => d.findElement(By.css(c));
const hay = async (c) => (await d.findElements(By.css(c))).length > 0;
try {
  await d.manage().window().setRect({ width: 1440, height: 985 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const cargar = async (p, idioma = 'es') => { await d.get(url); await js('localStorage.clear()'); await js(`localStorage.setItem('${LS}',arguments[0]);localStorage.setItem('editor-landings:idioma',arguments[1])`, JSON.stringify(p), idioma); await d.navigate().refresh(); await esperar(900); await js('window.__err=[];addEventListener("error",e=>__err.push(e.message))'); };
  const guardada = async () => { await esperar(450); return JSON.parse(await js(`return localStorage.getItem('${LS}')`)); };
  const sel = async (id) => { await js(`document.querySelector('#preview [data-id="${id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(150); };
  const selId = () => js(`return document.querySelector('#arbol li.activa')?.dataset.id ?? null`);
  const ctrl = async (k) => { await js('document.activeElement.blur()'); await d.actions().keyDown(Key.CONTROL).sendKeys(k).keyUp(Key.CONTROL).perform(); await esperar(200); };
  const p0 = demo();
  const tit = buscar(p0, (x) => x.name === 'Título'), boton = buscar(p0, (x) => x.type === 'button' && x.animation?.hover);

  // ---- F4/F5: seleccionar una capa y cambiar una lista con teclado ----
  const paginaTeclado = createPage();
  const tituloTeclado = n('heading', { content: { text: 'Título de prueba', level: 1 } });
  paginaTeclado.children.push(n('section', { children: [tituloTeclado] }));
  await cargar(paginaTeclado);
  await js('document.querySelector("#tab-capas").focus()');
  const focoCapa = () => js(`const b = document.activeElement; return b?.dataset.capaControl === 'elegir' && b.closest('li')?.dataset.id === arguments[0]`, tituloTeclado.id);
  for (let i = 0; i < 12 && !await focoCapa(); i++) await d.actions().sendKeys(Key.TAB).perform();
  v(await focoCapa(), 'F4: Tab llega al nombre de una capa hoja');
  await d.actions().sendKeys(Key.ENTER).perform();
  v(await selId() === tituloTeclado.id && await focoCapa(), 'F4: Enter selecciona y mantiene el foco después del redibujado');
  await js('document.querySelector("#insp-tab-movimiento").click()');
  await js('document.querySelector(arguments[0]).focus()', 'select[data-a="appear.effect"]');
  const listaConFoco = () => js('return document.activeElement.dataset.a === "appear.effect"');
  await d.actions().sendKeys(Key.ARROW_DOWN).perform();
  v(await listaConFoco(), 'F5: la primera flecha conserva el foco en el selector de animación');
  const efecto = () => js('return document.activeElement.value');
  const primero = await efecto();
  await d.actions().sendKeys(Key.ARROW_DOWN).perform();
  v(await listaConFoco() && await efecto() !== primero, 'F5: la segunda flecha cambia la opción sin tener que volver al selector');

  // ---- F6: deshacer un borrado re-selecciona ----
  await cargar(p0); await sel(tit.id); await d.actions().sendKeys(Key.DELETE).perform(); await esperar(200);
  v((await selId()) === null, 'F6: al borrar no queda nada seleccionado');
  await ctrl('z');
  v((await selId()) === tit.id && (await js('return document.querySelector("[data-name]").value')) === 'Título', 'F6: al deshacer vuelve seleccionado, también en el inspector');
  v(await js(`return document.querySelector('#preview [data-id="${tit.id}"]').classList.contains('sel')`), 'F6: y marcado en el lienzo');
  await ctrl('y'); v((await selId()) === null, 'F6: rehacer lo borra otra vez'); await ctrl('z');
  await sel(boton.id); await ctrl('z'); v([null, boton.id].includes(await selId()), 'F6: con otro elemento elegido, deshacer no se lo quita');
  await cargar(p0); await sel(p0.children[1].id); await js(`document.querySelector('#arbol li[data-id="${p0.children[3].id}"] .borrar').click()`); await esperar(200); await ctrl('z');
  v((await selId()) === p0.children[1].id, 'F6: borrar otra cosa desde Capas y deshacer conserva la selección');

  // ---- F7: nombres de archivo ----
  const nombres = async (titulo) => { const p = demo(); p.content.title = titulo; await cargar(p); await js(`window.__n=[];HTMLAnchorElement.prototype.click=function(){__n.push(this.download)}`); await js(`document.querySelector('#btn-exportar').click();document.querySelector('#btn-guardar').click()`); return (await js('return __n')).join(' '); };
  v((await nombres('Órbita — Estudio')) === 'orbita-estudio.html orbita-estudio.json', 'F7: Exportar y Guardar usan el título, sin perder letras con tilde');
  v((await nombres('')) === 'landing.html landing.json', 'F7: sin título, landing');
  v((await nombres('¡¿?!')) === 'landing.html landing.json', 'F7: un título sin letras, landing');

  // ---- F8: menú hamburguesa ----
  const conNav = (nombre, extra = {}) => { const p = createPage(); const nav = createBlock('navbar', 'claro'); nav.name = nombre; Object.assign(nav.content, extra); p.children.push(nav, createBlock('hero', 'oscuro')); return p; };
  for (const nombre of ['Cabecera', 'Arriba del todo', 'Zona 1']) { const p = conNav(nombre); delete p.children[0].content.menuMovil; await cargar(p); await sel(p.children[0].id); v(await hay('[data-c="menuMovil"]'), `F8: una barra llamada "${nombre}" sin menú ofrece la hamburguesa`); }
  { const p = conNav('Zona 1', { menuMovil: true }); await cargar(p); await sel(p.children[0].id); await js(`const s=document.querySelector('[data-c="menuMovil"]');s.value='no';s.dispatchEvent(new Event('input',{bubbles:true}))`); await esperar(150); await sel(p.children[1].id); v(!(await hay('[data-c="menuMovil"]')), 'F8: un hero no la ofrece'); await sel(p.children[0].id); v(await hay('[data-c="menuMovil"]'), 'F8: apagarla no hace desaparecer el control'); }

  // ---- F9: × en móvil ----
  await cargar(p0); await $('#vista-mobile').click(); await esperar(200); await sel(boton.id); await js(`document.querySelector('#inspector [data-quitar="hover"]').click()`); await esperar(150);
  v(/escritorio/.test(await js('return document.querySelector("#toast-ia").textContent')), 'F9: quitar una animación en móvil avisa de que también se quita en escritorio');
  await sel(p0.children[0].id); await js(`const s=document.querySelector('#inspector [data-s="position"]');s.value='static';s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))`); await esperar(150);
  { const g = await guardada(); v(g.children[0].styles.base.position === 'sticky' && g.children[0].styles.mobile.position === 'static', 'F9: quitar lo fijo en móvil es solo de móvil'); }

  // ---- F10: pasos sueltos ----
  await cargar(p0); const esc = p0.children[4], hijo = esc.children[1]; await sel(hijo.id); await js(`document.querySelector('#insp-tab-movimiento').click()`);
  v(!/ya no es una escena/.test(await js(`return document.querySelector('[data-grupo="scenestep"]').textContent`)), 'F10: dentro de una escena no hay aviso');
  await sel(esc.id); await js(`document.querySelector('#inspector [data-quitar="scene"]').click()`); await esperar(200); await sel(hijo.id);
  v(/ya no es una escena/.test(await js(`return document.querySelector('[data-grupo="scenestep"]').textContent`)), 'F10: al quitar la escena, el paso avisa de que no hace nada');
  v(!(await js(`return [...document.querySelectorAll('#arbol li[data-id="${hijo.id}"] .marca-capa')].some(b=>/Paso/.test(b.title))`)), 'F10: y Capas ya no lo marca como paso');
  v((await guardada()).children[4].children[1].animation.scenestep.effect === hijo.animation.scenestep.effect, 'F10: no se borra nada: si vuelve la escena, vuelven los pasos');

  // ---- F11: página sin color ni letra ----
  { const p = createPage(); delete p.styles.base.color; delete p.styles.base.fontFamily; p.children.push(n('section', { name: 'S', children: [n('text', { name: 'T', content: { text: 'Hola mundo' } })] }));
    await cargar(p); const leer = `const c=getComputedStyle(e),r=e.getBoundingClientRect();return [c.color,c.fontSize,Math.round(r.height)].join()`;
    const a = await js(`const e=document.querySelector('#preview p');${leer}`), ancho = await js(`return document.querySelector('#preview p').getBoundingClientRect().width`);
    const f = resolve(DESCARGAS, 'f11.html'); writeFileSync(f, exportHTML(p)); await d.get(pathToFileURL(f).href); await esperar(300); await js(`document.body.style.width=arguments[0]+'px'`, ancho);
    const b = await js(`const e=document.querySelector('p');${leer}`); v(a === b, `F11: sin color ni letra de página, lienzo = export (${a})`); }

  // ---- M2: deseleccionar ----
  await cargar(p0); await sel(tit.id); await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(150); v((await selId()) === null && await hay('.guia'), 'M2: Esc deselecciona y vuelve la guía');
  await sel(tit.id); const r = await (await $('#preview')).getRect(); await d.actions().move({ x: Math.round(r.x + 8), y: Math.round(r.y + 300) }).click().perform(); await esperar(150); v((await selId()) === null, 'M2: clic en el margen del lienzo deselecciona');
  await js(`document.querySelector('#preview [data-id="${tit.id}"]').scrollIntoView({block:'center',behavior:'instant'})`); await d.actions().doubleClick(await $(`#preview [data-id="${tit.id}"]`)).perform(); await d.actions().sendKeys('x', Key.ESCAPE).perform(); await esperar(250);
  v((await selId()) === tit.id, 'M2: el Esc que termina de escribir no deselecciona'); await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(150); v((await selId()) === null, 'M2: el siguiente Esc sí');
  await sel(tit.id); await $('#menu-archivo > summary').click(); await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(150); v((await selId()) === tit.id && !(await js('return document.querySelector("#menu-archivo").open')), 'M2: Esc en el menú Archivo solo cierra el menú');
  await $('#btn-vista-previa').click(); await esperar(800); await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(250); v((await selId()) === tit.id && !(await hay('#vista-previa')), 'M2: Esc en la Vista previa solo la cierra');
  await js(`document.querySelector('#insp-tab-estilo').click()`); await (await $('#inspector [data-s="fontSize"]')).sendKeys(Key.ESCAPE); await esperar(150); v((await selId()) === tit.id, 'M2: Esc dentro de un campo no deselecciona');
  // arrastrar desde la página y soltar en el margen no deselecciona
  const rr = await (await $('#preview')).getRect(); await js('document.activeElement.blur()'); await d.actions().move({ x: Math.round(rr.x + 200), y: Math.round(rr.y + 400) }).press().move({ x: Math.round(rr.x + 6), y: Math.round(rr.y + 420), duration: 120 }).release().perform(); await esperar(150); v((await selId()) !== null, 'M2: un arrastre que termina en el margen no deselecciona');

  // ---- M5: textos que se cortaban ----
  for (const [w, idioma] of [[1440, 'es'], [1440, 'en'], [1200, 'es'], [960, 'es'], [780, 'es']]) {
    await d.manage().window().setRect({ width: w, height: 900 }); await cargar(p0, idioma); await js(`document.querySelector('#tab-anadir').click()`); await esperar(200);
    const malos = await js(`return [...document.querySelectorAll('.guia-fotos span, #botones-elementos button, #botones-elementos button span')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)`);
    v(malos.length === 0, `M5: ${w} px (${idioma}): guía y Añadir sin textos cortados ${malos}`);
  }
  await d.manage().window().setRect({ width: 1440, height: 985 }); await cargar(p0); await sel(boton.id); await js(`document.querySelector('#insp-tab-movimiento').click()`);
  v(await js(`const s=document.querySelector('[data-a="hover.effect"]'),cs=getComputedStyle(s),c=document.createElement('canvas').getContext('2d');c.font=cs.font;return c.measureText('Subrayado (sugerido)').width+parseFloat(cs.paddingLeft)+22<=s.getBoundingClientRect().width`), 'M5: "Subrayado (sugerido)" cabe en la lista de hover');
  assert.deepEqual(await js('return __err'), [], 'errores JS');
  console.log(`\n${ok} comprobaciones OK`);
} finally { await d.quit(); }
