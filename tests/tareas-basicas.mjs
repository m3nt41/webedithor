// LAS 4 TAREAS BÁSICAS, hechas como alguien que abre el editor por primera vez (Firefox real, clics de ratón de verdad, landing de muestra):
//   1. quitar el navbar fijo  2. cambiar una imagen  3. animar un título  4. editar una escena
// Solo se pulsa lo que se VE: cada control debe estar dentro de la ventana y sin nada encima (nada de abrir paneles por código).
// Cada tarea tiene un tope de clics y se comprueba en la página guardada. Además: pestañas, buscador, ruta de padres y guía de inicio.
// Con una carpeta como argumento guarda capturas de cada paso:  node tests/tareas-basicas.mjs tmp-logs/capturas
// Ejecutar: npm run build && node tests/tareas-basicas.mjs
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By, Key } from 'selenium-webdriver';
import { walk } from '../src/core/tree.js';
import { opcionesFirefox, DESCARGAS } from '../tools/lib-tests.mjs';

const CARPETA = process.argv[2] ? resolve(process.argv[2]) : null;
if (CARPETA) mkdirSync(CARPETA, { recursive: true });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';
const datos = JSON.parse(readFileSync(resolve('docs/demo-estrella.json'), 'utf8'));
const pagina = datos.page ?? datos;
const buscar = (f, raiz = pagina) => { let r = null; walk(raiz, (n) => { if (!r && f(n)) r = n; }); return r; };
const navbar = buscar((n) => n.name === 'Navbar'), logo = buscar((n) => n.name === 'Logo');
const imagen = buscar((n) => n.type === 'image' && n.name === 'Eclipse'), portada = buscar((n) => n.name === 'Portada');
const tituloSinAnim = buscar((n) => n.type === 'heading' && !n.animation), escena = buscar((n) => n.animation?.scene);
const tituloEscena = buscar((n) => n.type === 'heading', escena);

let ok = 0, clics = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1440, height: 985 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const js = (s, ...a) => d.executeScript(s, ...a);
  const abrir = async () => {
    await d.get(url);
    await js(`localStorage.clear(); localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pagina));
    await d.get(url); await esperar(900); clics = 0;
    await js(`window.__err=[];addEventListener('error',e=>__err.push(e.message));`);
  };
  const foto = async (n) => { if (CARPETA) writeFileSync(resolve(CARPETA, n + '.png'), Buffer.from(await d.takeScreenshot(), 'base64')); };
  const guardada = async () => { await esperar(450); return JSON.parse(await js(`return localStorage.getItem('${LS}')`)); };
  const nodo = async (id) => buscar((n) => n.id === id, await guardada());
  /** Clic de ratón de verdad, solo si el control se ve entero y nada lo tapa. */
  const pulsar = async (css) => {
    const el = await d.findElement(By.css(css));
    const libre = await js(`const e=arguments[0],r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);
      return r.width>0&&r.top>=0&&r.bottom<=innerHeight&&!!t&&(t===e||e.contains(t)||t.contains(e)&&t.closest('label')===e)`, el);
    assert.ok(libre, `${css} no se ve o está tapado: un novato no podría pulsarlo`);
    await d.actions().move({ origin: el }).click().perform();
    clics++; await esperar(200);
  };
  const visible = (css) => js(`const e=document.querySelector(arguments[0]);if(!e)return false;const r=e.getBoundingClientRect();return r.height>0&&r.top>=0&&r.bottom<=innerHeight`, css);
  const texto = (css) => js(`return document.querySelector(arguments[0])?.textContent ?? ''`, css);
  const enLienzo = (id) => `#preview [data-id="${id}"]`;
  const pestana = () => js(`return document.querySelector('#inspector [data-tab][aria-selected=true]')?.dataset.tab`);
  const elegir = async (css, valor) => { // elegir en una lista desplegable que se ve
    assert.ok(await visible(css), `${css} no se ve`);
    await js(`const s=document.querySelector(arguments[0]);s.focus();s.value=arguments[1];s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))`, css, valor);
    clics++; await esperar(250);
  };

  // ---- 0. Al abrir: nada seleccionado, la guía dice qué hay ----
  await abrir(); await foto('0-inicio');
  await pulsar('#menu-archivo > summary');
  await js("document.querySelector('#sel-idioma').focus()");
  await d.actions().keyDown(Key.SHIFT).sendKeys(Key.TAB).keyUp(Key.SHIFT).perform();
  v(await js("document.querySelector('#menu-archivo').open && document.activeElement.id === 'btn-ia-pegar'"), 'Mayús+Tab dentro de Archivo mantiene abierto el menú');
  await d.actions().sendKeys(Key.TAB).perform();
  v(await js("document.querySelector('#menu-archivo').open && document.activeElement.id === 'sel-idioma'"), 'Tab dentro de Archivo mantiene abierto el menú');
  await d.actions().sendKeys(Key.TAB).perform();
  v(await js("!document.querySelector('#menu-archivo').open && document.activeElement.id === 'vista-desktop'"), 'Tab al salir de Archivo cierra el menú sin mover el foco de Escritorio');
  await pulsar('#menu-archivo > summary');
  await js("document.querySelector('#sel-idioma').focus()");
  await d.actions().sendKeys(Key.ESCAPE).perform();
  v(await js("!document.querySelector('#menu-archivo').open && document.activeElement.matches('#menu-archivo > summary')"), 'Escape cierra Archivo y devuelve el foco a su resumen');
  clics = 0;
  v(/Navbar/.test(await texto('.guia')) && /Proceso/.test(await texto('.guia')), 'la guía de inicio lista lo fijo (Navbar) y las escenas (Proceso)');
  v(await visible(`.guia [data-sel="${imagen.id}"] img`), 'y las imágenes, con miniatura');
  v(await visible(`#arbol li[data-id="${navbar.id}"] .marca-capa`) && await visible(`#arbol li[data-id="${escena.id}"] .marca-capa`), 'Capas marca el navbar fijo y la escena sin abrir nada');

  // ---- 1. Quitar el navbar fijo, por tres caminos ----
  await pulsar(enLienzo(logo.id)); // lo natural: pulsar el logo (no "la sección")
  v(/Navbar.*fijo/.test(await texto('#inspector [data-contexto]')), 'al pulsar el logo se avisa de que su Navbar está fijo');
  await pulsar('#inspector .contexto-ir[data-ir="pegado"]');
  await foto('1-navbar');
  v(await visible('#inspector [data-s="position"]') && await pestana() === 'contenido', 'la etiqueta lleva al navbar, con "¿Se queda fijo?" a la vista');
  await elegir('#inspector [data-s="position"]', '');
  v(!(await nodo(navbar.id)).styles.base.position, `navbar suelto en ${clics} clics desde el logo`);
  v(clics <= 3, 'tope: 3 clics');
  v(!(await visible('#inspector [data-s="top"]')), 'sus ajustes de fijo desaparecen');
  await foto('1-navbar-quitado');
  await pulsar('#btn-undo');
  v((await nodo(navbar.id)).styles.base.position === 'sticky', 'Deshacer lo devuelve (un solo paso)');
  await abrir();
  await pulsar(`#arbol li[data-id="${navbar.id}"] .marca-capa`);
  v(await visible('#inspector [data-s="position"]'), 'la chincheta de Capas lleva a "¿Se queda fijo?"');
  await elegir('#inspector [data-s="position"]', '');
  v(!(await nodo(navbar.id)).styles.base.position && clics <= 2, `por Capas: ${clics} clics`);
  await abrir();
  await pulsar(`.guia [data-sel="${navbar.id}"]`);
  await elegir('#inspector [data-s="position"]', '');
  v(!(await nodo(navbar.id)).styles.base.position && clics <= 2, `por la guía de inicio: ${clics} clics`);

  // ---- 2. Cambiar una imagen ----
  await abrir();
  await pulsar(`.guia [data-sel="${imagen.id}"]`);
  v(await js(`const e=document.querySelector(arguments[0]).getBoundingClientRect(),h=document.querySelector('#preview').getBoundingClientRect();return e.top<h.bottom&&e.bottom>h.top`, enLienzo(imagen.id)), 'elegir una imagen desde la guía lleva el lienzo hasta ella');
  v(/Cambiar imagen/.test(await texto('#inspector .img-pick')) && await visible('#inspector .img-pick label'), '"Cambiar imagen" a la vista, con miniatura');
  await foto('2-imagen');
  const png = resolve(DESCARGAS, 'roja.png');
  writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64'));
  const antesSrc = (await nodo(imagen.id)).content.src;
  await d.findElement(By.css('#inspector [data-file]')).sendKeys(png); await esperar(700);
  const despuesSrc = (await nodo(imagen.id)).content.src;
  v(despuesSrc !== antesSrc && despuesSrc.startsWith('data:image/'), 'la imagen cambió');
  // doble clic en la imagen del lienzo = abrir el selector de archivo
  await js(`document.querySelector('#inspector [data-file]').addEventListener('click',(e)=>{e.preventDefault();window.__selector=1})`);
  await d.actions().doubleClick(await d.findElement(By.css(enLienzo(imagen.id)))).perform(); await esperar(200);
  v(await js('return window.__selector===1'), 'doble clic en la imagen abre el selector de archivo');
  // la imagen de fondo de una sección está en el mismo sitio
  await js('document.querySelector("#preview").scrollTop=0');
  await js(`const e=document.querySelector(arguments[0]);e.dispatchEvent(new MouseEvent('click',{bubbles:true}))`, enLienzo(portada.id)); await esperar(200);
  v(await visible('#inspector [data-grupo="fondoImagen"] .img-pick label') && await pestana() === 'contenido', 'la imagen de fondo de una sección también está en Contenido, a la vista');

  // ---- 3. Animar un título ----
  await abrir();
  await js(`document.querySelector(arguments[0]).scrollIntoView({block:'center',behavior:'instant'})`, enLienzo(tituloSinAnim.id)); await esperar(200);
  await pulsar(enLienzo(tituloSinAnim.id));
  await pulsar('#insp-tab-movimiento');
  await foto('3-titulo');
  v(await visible('#inspector [data-a="appear.effect"]') && await visible('#inspector [data-a="text.split"], #inspector [data-grupo="text"] .anim-cab select'), 'Animación: "Al aparecer" y "Animación de texto" a la vista sin hacer scroll');
  await elegir('#inspector [data-a="appear.effect"]', 'up');
  v((await nodo(tituloSinAnim.id)).animation?.appear?.effect === 'up' && clics <= 3, `título animado en ${clics} clics`);
  v(await visible('#inspector [data-grupo="appear"] [data-anim-t="appear.velocidad"]') && await js(`return document.querySelector('#inspector section.anim.on[data-grupo="appear"] [data-a="appear.effect"]')?.value`) === 'up', 'su tarjeta queda puesta en "Subir" y abierta, con la velocidad a la vista');
  v(await visible('#inspector .previa-aviso button'), 'y se dice dónde se ve el movimiento, con su botón');
  await foto('3-titulo-animado');
  await pulsar('#inspector .previa-aviso button'); await esperar(500);
  v((await d.findElements(By.css('#vista-previa'))).length === 1, 'ese botón abre la Vista previa');
  await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(300);

  // ---- 4. Editar una escena ----
  await abrir();
  await js(`document.querySelector(arguments[0]).scrollIntoView({block:'center',behavior:'instant'})`, enLienzo(tituloEscena.id)); await esperar(200);
  await pulsar(enLienzo(tituloEscena.id)); // lo natural: pulsar un texto de la escena
  v(/Parte de la escena/.test(await texto('#inspector [data-contexto]')), 'al pulsar un texto de la escena se dice que es parte de ella');
  await pulsar('#inspector .contexto-ir[data-ir="scene"]');
  await foto('4-escena');
  v(await visible('#inspector [data-a="scene.steps"]') && (await d.findElements(By.css('#inspector .paso'))).length === escena.children.length, 'se ve la escena con una fila por cada paso');
  const hijo = escena.children[1];
  await elegir(`#inspector [data-hijo="${hijo.id}"] [data-hijo-k="effect"]`, 'in');
  v((await nodo(hijo.id)).animation.scenestep.effect === 'in' && clics <= 3, `un paso cambiado en ${clics} clics, sin salir de la escena`);
  v((await js(`return [...document.querySelectorAll('#inspector [data-hijo="${hijo.id}"] .paso-barras i')].map(i=>i.classList.contains('on')?1:0).join('')`)) === '011', 'las casillas enseñan en qué pasos se ve ahora');
  v((await js('return document.querySelector("#inspector").dataset.x ?? ""')) === '' && await js(`return document.querySelector('#arbol li.activa').dataset.id`) === escena.id, 'la selección sigue en la escena');
  await js(`document.querySelector('#inspector [data-hijo="${hijo.id}"]').scrollIntoView({block:'center',behavior:'instant'})`);
  await elegir(`#inspector [data-hijo="${hijo.id}"] [data-hijo-k="step"]`, '3');
  v((await nodo(hijo.id)).animation.scenestep.step === 3, 'y su número de paso');
  await pulsar(`#inspector [data-hijo="${hijo.id}"] .paso-nom`);
  v(await js(`return document.querySelector('#inspector [data-name]').value`) === hijo.name, 'el nombre de la fila lleva a editar ese paso');
  await pulsar(`#inspector .ruta [data-sel="${escena.id}"]`);
  v(await js(`return document.querySelector('#inspector [data-name]').value`) === escena.name, 'y la ruta de arriba vuelve a la escena');
  v(await pestana() === 'contenido' && await visible('#inspector .ir-escena'), 'la escena, abierta por su nombre, ofrece "Editar la escena" en Contenido');

  // ---- 5. Pestañas, buscador y grupos ----
  await pulsar('#insp-tab-estilo');
  v(await pestana() === 'estilo' && !(await js(`return !!document.querySelector('#insp-nivel-contenido').offsetParent`)), 'una sola pestaña a la vez');
  await pulsar('#insp-tab-todo');
  v(await js(`return [...document.querySelectorAll('#inspector .nivel')].every(n=>n.offsetParent)`) && await js(`return localStorage.getItem('editor-landings:pestana')`) === 'todo', '"Todo" las pone seguidas y se recuerda');
  await pulsar('#insp-tab-contenido');
  let campo = await d.findElement(By.css('#inspector [data-buscar]'));
  await pulsar('#inspector .buscar');
  await campo.sendKeys('sticky'); await esperar(250);
  // una escena no es una barra de arriba: "Fijo al hacer scroll" no está puesto, se añade con «+», y el buscador lo encuentra
  v(await js(`return [...document.querySelectorAll('#inspector [data-grupo], #inspector [data-mas] [data-anadir]')].filter(g=>g.offsetParent).map(g=>g.dataset.grupo ?? g.dataset.anadir).join()`) === 'grupo.pegado', 'buscar "sticky" deja solo «+ Fijo al hacer scroll»');
  await pulsar('#inspector [data-mas] [data-anadir="grupo.pegado"]');
  v(await visible('#inspector [data-s="position"]') && !(await js(`return document.querySelector('#inspector [data-buscar]').value`)), 'y al pulsarlo sale "¿Se queda fijo?" (sin la búsqueda, que ya cumplió)');
  campo = await d.findElement(By.css('#inspector [data-buscar]')); // el panel se redibujó
  await pulsar('#inspector .buscar');
  await foto('5-buscador');
  await campo.sendKeys(Key.chord(Key.CONTROL, 'a')); await campo.sendKeys('zzzz'); await esperar(250);
  v(/zzzz/.test(await texto('#inspector .sin-resultados')), 'sin resultados se dice');
  await campo.sendKeys(Key.ESCAPE); await esperar(250);
  v(await pestana() === 'contenido' && await js(`return document.querySelector('#inspector [data-buscar]').value`) === '', 'Esc limpia la búsqueda');
  await pulsar('#inspector [data-grupo="ancla"] > summary');
  await js(`document.querySelector(arguments[0]).dispatchEvent(new MouseEvent('click',{bubbles:true}))`, enLienzo(portada.id)); await esperar(250);
  v(await js(`return document.querySelector('#inspector [data-grupo="ancla"]').open`) === false, 'un grupo plegado sigue plegado en otro elemento');

  // ---- 6. Lectura: pasear por el editor no escribe nada ----
  await abrir();
  for (const id of [navbar.id, logo.id, imagen.id, tituloSinAnim.id, escena.id, escena.children[0].id]) {
    await js(`document.querySelector(arguments[0]).dispatchEvent(new MouseEvent('click',{bubbles:true}))`, enLienzo(id)); await esperar(80);
    for (const t of ['estilo', 'movimiento', 'todo', 'contenido']) await js(`document.querySelector('#insp-tab-${t}')?.click()`);
  }
  v(await js(`return document.querySelector('#btn-undo').disabled`), 'abrir elementos y cambiar de pestaña no escribe nada (Deshacer sigue apagado)');
  assert.deepEqual(await js('return window.__err'), [], 'errores JS');
  console.log(`\n${ok} comprobaciones OK`);
} finally { await d.quit(); }
