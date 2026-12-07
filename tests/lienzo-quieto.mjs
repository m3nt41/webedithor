// EL LIENZO ESTÁ QUIETO: el movimiento solo se ve en la Vista previa (Firefox real, ratón real, dist/editor.html).
//  1) Con el ratón encima, presionando o con el foco, ningún elemento del lienzo cambia (todos los hovers, Presionar, Enfocar y Estados,
//     en botón, título, imagen, icono y contenedor; también ::before y ::after). Control: los mismos SÍ cambian en la Vista previa.
//  2) "Fijo al hacer scroll" no se pega en el lienzo y SÍ en la Vista previa; lo guardado no cambia.
//  3) "Ver este estado" sigue funcionando como foto fija.
//  4) Al editar no salta el scroll aunque haya imágenes por encima (antes se redibujaban a 0 px). La foto nueva sí se cambia.
//  5) Duplicar una sección o añadir otra vez un bloque con ancla no repite el ancla.
// Ejecutar: npm run build && node tests/lienzo-quieto.mjs
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By, Key } from 'selenium-webdriver';
import { createPage, createNode as n, walk } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { cssPagina } from '../src/animations/index.js';
import hover from '../src/animations/hover.js';
import press from '../src/animations/press.js';
import focus from '../src/animations/focus.js';
import { opcionesFirefox, DESCARGAS } from '../tools/lib-tests.mjs';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const FOTO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="80"><rect width="160" height="80" fill="#c33"/></svg>');
const ALTA = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="700"><rect width="600" height="700" fill="#36a"/></svg>');

// ---- Página con un elemento por cada efecto ----
const OPS = hover.campos[0].options.map((o) => o[0]).filter(Boolean);
const caja = { background: '#336699', color: '#ffffff', padding: '14px 28px', display: 'inline-block' };
const mk = (nombre, tipo, animation) => {
  const x = n(tipo, { name: nombre, styles: tipo === 'button' || tipo === 'container' ? { ...caja } : {},
    content: tipo === 'image' ? { src: FOTO, alt: '' } : tipo === 'icon' ? { name: 'star' } : { text: nombre, href: '#', level: 3 } });
  if (tipo === 'container') x.children.push(n('text', { name: 't', content: { text: nombre } }));
  x.animation = animation;
  return x;
};
const estado = (trigger) => ({ variants: [{ id: 'e1', name: 'E', trigger, props: { y: -20, scale: 1.2, background: '#00ff00' }, duration: 0.2, delay: 0, ease: 'suave' }] });
const casos = []; // [nodo, gesto]
for (const o of OPS) casos.push([mk('hover ' + o, 'button', { hover: { ...hover.defaults, effect: o } }), 'hover']);
for (const t of ['heading', 'image', 'icon', 'container']) for (const o of ['lift', 'grow', 'tilt', 'glow', 'bright']) casos.push([mk(`${t} ${o}`, t, { hover: { ...hover.defaults, effect: o } }), 'hover']);
for (const [o] of press.campos[0].options.filter(([x]) => x)) casos.push([mk('press ' + o, 'button', { press: { ...press.defaults, effect: o } }), 'press']);
for (const [o] of focus.campos[0].options.filter(([x]) => x)) casos.push([mk('focus ' + o, 'button', { focus: { ...focus.defaults, effect: o } }), 'focus']);
casos.push([mk('estado hover', 'button', estado('hover')), 'hover'], [mk('estado press', 'button', estado('press')), 'press'], [mk('estado focus', 'button', estado('focus')), 'focus']);
casos.push([mk('lift y estado', 'button', { hover: { ...hover.defaults, effect: 'lift' }, ...estado('hover') }), 'hover']);
casos.push([mk('texto fijo', 'button', { hover: { ...hover.defaults, effect: 'grow', textoFijo: 'si' } }), 'hover']);
const pagina = createPage();
pagina.children.push(n('section', { name: 'S', styles: { padding: '120px 80px', display: 'flex', flexDirection: 'column', gap: '70px', alignItems: 'flex-start' }, children: casos.map(([x]) => x) }));

// ---- Sin navegador: el CSS del lienzo no lleva nada interactivo ----
const css = cssPagina(pagina);
v(!/:hover|:active|:focus|transition|animation/.test(css), 'el CSS del lienzo no tiene hover, active, focus, transiciones ni animaciones');
v(/:hover/.test(exportHTML(pagina)) && /:active/.test(exportHTML(pagina)) && /:focus-visible/.test(exportHTML(pagina)), 'el export sí los lleva');

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
const js = (s, ...a) => d.executeScript(s, ...a);
const $ = (c) => d.findElement(By.css(c));
try {
  await d.manage().window().setRect({ width: 1440, height: 985 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const cargar = async (p) => { await d.get(url); await js('localStorage.clear()'); await js(`localStorage.setItem('${LS}',arguments[0])`, JSON.stringify(p)); await d.navigate().refresh(); await esperar(900); };
  const guardada = async () => { await esperar(450); return JSON.parse(await js(`return localStorage.getItem('${LS}')`)); };
  // Foto de todo lo que un efecto puede tocar (el nodo y sus pseudo-elementos) y su caja
  const FOTOGRAFIA = `const e=arguments[0],P=['transform','translate','scale','rotate','filter','opacity','boxShadow','textShadow','color','backgroundColor','borderColor','outline','transitionDuration'];
    const f=(q)=>{const c=getComputedStyle(e,q);return P.map(k=>c[k]).join('|')};const r=e.getBoundingClientRect();return [f(null),f('::before'),f('::after'),[r.width,r.height].map(x=>x.toFixed(2)).join()].join(' # ')`;
  const gesto = async (el, g) => { // devuelve las fotos durante el gesto
    const fotos = [];
    if (g === 'focus') { await js('arguments[0].focus({preventScroll:true,focusVisible:true})', el); await esperar(350); fotos.push(await js(FOTOGRAFIA, el)); await js('arguments[0].blur()', el); return fotos; }
    await d.actions({ async: true }).move({ origin: el }).perform();
    if (g === 'press') await d.actions({ async: true }).press().perform();
    for (const t of [60, 350]) { await esperar(t); fotos.push(await js(FOTOGRAFIA, el)); }
    if (g === 'press') await d.actions({ async: true }).release().perform();
    return fotos;
  };
  const fuera = () => d.actions({ async: true }).move({ x: 4, y: 4 }).perform();

  // ---- 1) Lienzo quieto ----
  await cargar(pagina);
  let movidos = [];
  for (const [x, g] of casos) {
    const el = await $(`#preview [data-id="${x.id}"]`);
    await js('arguments[0].scrollIntoView({block:"center",behavior:"instant"})', el); await fuera(); await esperar(60);
    const reposo = await js(FOTOGRAFIA, el);
    // el contorno de "lo que vas a seleccionar" es del editor: se apaga para comparar solo la página
    await js(`if(!document.getElementById('sin-hov')){const s=document.createElement('style');s.id='sin-hov';s.textContent='.stage .hov,.stage .sel,.stage :focus-visible{outline:none!important}';document.head.append(s)}`);
    const quieto = (f) => f.replace(/\|[^|]*\|0s/g, '');
    for (const f of await gesto(el, g)) if (quieto(f) !== quieto(reposo)) { movidos.push(`${x.name}\n   ${reposo}\n   ${f}`); break; }
  }
  assert.deepEqual(movidos, [], 'se mueven en el lienzo:\n' + movidos.join('\n'));
  v(casos.length > 35, `${casos.length} efectos con ratón, pulsación o foco: ninguno se mueve en el lienzo`);

  // Control: los mismos SÍ se mueven en la Vista previa
  await $('#btn-vista-previa').click(); await esperar(1200);
  await d.switchTo().frame(await $('#vp-frame'));
  const sinEfecto = [];
  for (const [x, g] of casos) {
    const el = (await d.findElements(By.css('section > *')))[casos.findIndex(([y]) => y === x)];
    await js('arguments[0].scrollIntoView({block:"center",behavior:"instant"})', el); await fuera(); await esperar(250);
    const reposo = await js(FOTOGRAFIA, el);
    if (!(await gesto(el, g)).some((f) => f !== reposo)) sinEfecto.push(x.name);
  }
  await d.switchTo().defaultContent();
  assert.deepEqual(sinEfecto, [], 'control: no se mueven en la Vista previa: ' + sinEfecto.join(', '));
  v(true, 'control: los mismos se mueven todos en la Vista previa');

  // ---- 2) Fijo al hacer scroll ----
  const demo = JSON.parse(readFileSync(resolve('docs/demo-estrella.json'), 'utf8')); const pd = demo.page ?? demo;
  await cargar(pd);
  const nav = `#preview [data-id="${pd.children[0].id}"]`;
  const y0 = await js(`return document.querySelector('${nav}').getBoundingClientRect().top`);
  await js(`document.querySelector('#preview').scrollTop=600`); await esperar(200);
  const y1 = await js(`return document.querySelector('${nav}').getBoundingClientRect().top`);
  v(Math.abs(y0 - 600 - y1) < 2, `el navbar se va con la página en el lienzo (${Math.round(y0)} → ${Math.round(y1)})`);
  await js(`document.querySelector('#preview').scrollTop=0;document.querySelector('${nav}').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(200);
  v(/Vista previa/.test(await js(`return document.querySelector('[data-grupo="pegado"]').textContent`)), 'el inspector dice que se ve fijo en la Vista previa');
  await $('#btn-vista-previa').click(); await esperar(1000); await d.switchTo().frame(await $('#vp-frame'));
  await js('scrollTo(0,600)'); await esperar(300);
  v(Math.abs(await js(`return document.querySelector('section').getBoundingClientRect().top`)) < 2, 'en la Vista previa sí se queda fijo');
  await d.switchTo().defaultContent(); await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(300);
  for (const movil of [false, true]) {
    if (movil) { await $('#vista-mobile').click(); await esperar(300); }
    v(await js(`const c=getComputedStyle(document.querySelector('${nav}'));return c.position==='relative'&&c.zIndex!=='auto'`), `${movil ? 'móvil' : 'escritorio'}: conserva su capa (relative + z-index)`);
  }
  await $('#vista-desktop').click();

  // ---- 3) "Ver este estado" ----
  const pv = createPage(); const bv = mk('Botón', 'button', estado('hover')); pv.children.push(n('section', { name: 'S', styles: { padding: '100px' }, children: [bv] }));
  await cargar(pv); const eb = `#preview [data-id="${bv.id}"]`;
  await js(`document.querySelector('${eb}').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(200);
  await js(`document.querySelector('#insp-tab-todo').click();document.querySelector('[data-vact="ver"]').click()`); await esperar(200);
  v((await js(`return getComputedStyle(document.querySelector('${eb}')).scale`)) === '1.2', '"Ver este estado" lo enseña');
  await js(`document.querySelector('[data-vact="ver"]').click()`); await esperar(200);
  v((await js(`return getComputedStyle(document.querySelector('${eb}')).scale`)) === 'none', 'y "Dejar de ver" lo quita');

  // ---- 4) El scroll no salta al editar (imágenes sin alto fijo por encima) ----
  const pi = createPage(); const im = [0, 1, 2].map((i) => n('image', { name: 'Foto ' + i, content: { src: ALTA, alt: '' }, styles: { width: '600px' } }));
  const tit = n('heading', { name: 'Tít', content: { text: 'Abajo', level: 2 } });
  pi.children.push(n('section', { name: 'A', children: im }), n('section', { name: 'B', styles: { padding: '40px', minHeight: '900px' }, children: [tit] }));
  for (const movil of [false, true]) {
    await cargar(pi); if (movil) { await $('#vista-mobile').click(); await esperar(400); }
    const el = `#preview [data-id="${tit.id}"]`; const top = () => js(`return Math.round(document.querySelector('${el}').getBoundingClientRect().top)`);
    await js(`document.querySelector('${el}').scrollIntoView({block:'center',behavior:'instant'})`); await esperar(200);
    const t0 = await top(); v(await js(`return document.querySelector('#preview').scrollTop`) > 400, `${movil ? 'móvil' : 'escritorio'}: hay scroll (control)`);
    await js(`document.querySelector('${el}').dispatchEvent(new MouseEvent('click',{bubbles:true}));document.querySelector('#insp-tab-estilo').click()`);
    const marcas = {};
    await js(`const c=document.querySelector('[data-s="color"]');c.value='#ff0000';c.dispatchEvent(new Event('input',{bubbles:true}))`); marcas.justo = await top(); await esperar(500); marcas.color = await top();
    await $('#btn-undo').click(); await esperar(500); marcas.undo = await top();
    await $('#btn-redo').click(); await esperar(500); marcas.redo = await top();
    await d.actions().doubleClick(await $(el)).perform(); await d.actions().sendKeys('z', Key.ESCAPE).perform(); await esperar(500); marcas.texto = await top();
    v(Object.values(marcas).every((x) => Math.abs(x - t0) <= 1), `${movil ? 'móvil' : 'escritorio'}: el título no se mueve al editar (${t0} → ${JSON.stringify(marcas)})`);
  }
  // la imagen conservada recibe lo nuevo (estilos, texto alterno) y otra foto sí se cambia
  await cargar(pi); const ei = `#preview [data-id="${im[0].id}"]`;
  await js(`window.__img=document.querySelector('${ei}');__img.dispatchEvent(new MouseEvent('click',{bubbles:true}));document.querySelector('#insp-tab-todo').click();const p=(q,x)=>{const c=document.querySelector(q);c.value=x;c.dispatchEvent(new Event('input',{bubbles:true}))};p('[data-c="alt"]','nuevo');document.querySelector('[data-anadir="fondo.opacity"]').click();p('[data-s="opacity"]','0.5')`); await esperar(200);
  v(await js(`const e=document.querySelector('${ei}');return e===window.__img&&e.alt==='nuevo'&&getComputedStyle(e).opacity==='0.5'&&e.classList.contains('sel')`), 'la imagen se conserva y recibe estilos, texto alterno y selección');
  await js(`const c=document.querySelector('[data-s="opacity"]');c.value='';c.dispatchEvent(new Event('input',{bubbles:true}))`); await esperar(150);
  v(await js(`return document.querySelector('${ei}').style.opacity===''`), 'quitar un estilo también se quita de la imagen conservada');
  const png = resolve(DESCARGAS, 'q.png'); writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64'));
  await $('#inspector [data-file]').sendKeys(png); await esperar(800);
  v(await js(`const e=document.querySelector('${ei}');return e.complete&&e.naturalWidth===1`), 'cambiar la foto la cambia en el lienzo');
  await $('#btn-undo').click(); await esperar(700);
  v(await js(`return document.querySelector('${ei}').naturalWidth===600`), 'y Deshacer devuelve la de antes');

  // ---- 5) Anclas sin repetir ----
  const anclas = (p) => { const a = []; walk(p, (x) => x.content?.anchor && a.push(x.content.anchor)); return a; };
  await cargar(pd);
  const esc = pd.children.find((x) => x.content.anchor === 'proceso');
  for (let i = 0; i < 2; i++) { await js(`document.querySelector('#preview [data-id="${esc.id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await js('document.activeElement.blur()'); await d.actions().keyDown(Key.CONTROL).sendKeys('d').keyUp(Key.CONTROL).perform(); await esperar(250); }
  let p = await guardada(), a = anclas(p);
  v(new Set(a).size === a.length && a.includes('proceso-2') && a.includes('proceso-3') && a.filter((x) => x === 'proceso').length === 1, `duplicar dos veces: ${a.filter((x) => /^proceso/.test(x)).join(', ')}`);
  v(new Set(exportHTML(p).match(/ id="[^"]+"/g)).size === exportHTML(p).match(/ id="[^"]+"/g).length, 'el export no tiene id repetidos');
  await $('#btn-undo').click(); await $('#btn-undo').click(); await esperar(200); v(anclas(await guardada()).join() === anclas(pd).join(), 'Deshacer lo deja como estaba');
  await cargar(createPage());
  await js(`const b=[...document.querySelectorAll('.bloque')].find((x) => x.querySelector('.bloque-titulo').textContent.trim() === 'Precios').querySelector('.variantes button');b.click();b.click()`); await esperar(200);
  a = anclas(await guardada()); v(a.join() === 'precios,precios-2', `añadir dos veces el mismo bloque: ${a.join(', ')}`);
  console.log(`\n${ok} comprobaciones OK`);
} finally { await d.quit(); }
