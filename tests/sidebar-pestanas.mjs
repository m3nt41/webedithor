// Prueba: panel izquierdo con pestañas, guía de inserción, miniaturas, distintivos y teclado. Firefox real, editor compilado.
// Ejecutar: npm run test:sidebar  (hace build antes)
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By, Key } from 'selenium-webdriver';
import firefox from 'selenium-webdriver/firefox.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
import { createNode as n } from '../src/core/tree.js';
import { guardarSeccion } from '../src/core/plantillas.js';

const FIREFOX = process.env.FIREFOX_BIN || 'C:/Program Files/Mozilla Firefox/firefox.exe';
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
const $ = (c) => d.findElement(By.css(c));
const $$ = (c) => d.findElements(By.css(c));
const sel = (id) => d.executeScript('return document.querySelector(arguments[0]).getAttribute("aria-selected")', id);
const visible = (c) => d.executeScript('const e=document.querySelector(arguments[0]);return !!e && e.offsetParent!==null && getComputedStyle(e).visibility!=="hidden"', c);
const ancho = (c) => d.executeScript('return document.querySelector(arguments[0]).getBoundingClientRect().width', c);
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
try {
  await d.manage().window().setRect({ width: 1300, height: 900 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url); await d.executeScript('localStorage.clear()'); await d.get(url); await esperar(600);
  await d.executeScript(`window.__err=[];addEventListener('error',e=>__err.push(e.message));`);

  // 1. Página vacía: empieza en Añadir (lo único que se puede hacer), con 2 pestañas y solo su panel visible
  v((await $$('#sidebar [role=tab]')).length === 2, '2 pestañas');
  v(await sel('#tab-anadir') === 'true' && !(await visible('#arbol')) && await visible('#botones-elementos') && await visible('#botones-bloques'), 'con la página vacía arranca en Añadir: elementos y secciones a la vista');
  const ANCHO = await ancho('#sidebar');
  v(ANCHO >= 220 && ANCHO <= 280, 'ancho del panel: ' + ANCHO);
  v(await visible('#btn-pagina'), 'Ajustes de la página visible en la barra');
  const aviso = () => $('#hint-elemento').getText();
  const guia = tipo => d.wait(() => visible('.guia-insercion > .' + tipo), 2500);
  v(await aviso() === 'En una sección nueva', 'página vacía: se explica la sección automática');
  const texto = await d.executeScript("return [...document.querySelectorAll('#botones-elementos button')].find(b => b.textContent.trim() === 'Texto')");
  await d.actions().move({ origin: texto }).perform();
  await guia('caja');
  v(!(await $('#btn-undo').isEnabled()), 'la guía no modifica el historial');
  await texto.click();
  v(await visible('.stage [data-type=section] > .sel[data-type=text]'), 'el primer texto queda seleccionado en la sección nueva');
  await $('#btn-undo').click();
  v((await $$('.stage [data-type=section]')).length === 0, 'un solo Deshacer deja la página vacía');
  await $('#btn-redo').click();
  v((await $$('.stage [data-type=section] > [data-type=text]')).length === 1, 'Rehacer recupera ambos nodos en un paso');
  await $('#btn-undo').click();
  await $('#tab-capas').click();
  v(await visible('#arbol') && !(await visible('#botones-elementos')), 'Capas muestra solo su árbol');
  await $('#tab-anadir').click();

  // 2. Cada elemento de la paleta tiene icono y nombre
  v(await d.executeScript('return [...document.querySelectorAll("#botones-elementos button")].every(b=>b.querySelector("svg")&&b.textContent.trim())'), 'cada elemento tiene icono y nombre');

  // 3. Añadir bloques sin que cambie la pestaña
  const dets = await $$('#botones-bloques .bloque');
  const abiertos = () => d.executeScript('return [...document.querySelectorAll("#botones-bloques .bloque")].map(x=>x.classList.contains("abierto")?1:0).join("")');
  const expandidos = () => d.executeScript('return [...document.querySelectorAll("#botones-bloques .bloque-titulo")].map(x=>x.getAttribute("aria-expanded")).join()');
  await dets[0].findElement(By.css('.bloque-titulo')).click();
  v((await abiertos()).startsWith('1') && (await abiertos()).split('1').length === 2, 'abrir bloque A: queda abierto');
  await dets[1].findElement(By.css('.bloque-titulo')).click();
  const ab = await abiertos();
  v(ab[0] === '0' && ab[1] === '1' && ab.split('1').length === 2, 'abrir B: A se cierra y B queda abierto (un solo bloque a la vez): ' + ab);
  v((await expandidos()).split(',').slice(0, 2).join() === 'false,true', 'aria-expanded coherente');
  v(await d.executeScript('const c=document.querySelectorAll("#botones-bloques .bloque-cuerpo");return c[0].inert===true&&c[0].getAttribute("aria-hidden")==="true"&&c[1].inert===false'), 'el bloque cerrado es inert/aria-hidden, el abierto no');
  await esperar(400);
  v(await d.executeScript('const c=document.querySelectorAll("#botones-bloques .bloque-cuerpo");return c[0].getBoundingClientRect().height===0&&c[1].getBoundingClientRect().height>20'), 'tras la animación: A mide 0 y B tiene altura');
  v(await d.executeScript('return [...document.querySelectorAll("#botones-bloques .bloque.abierto .variantes button")].every(b=>{const c=b.querySelector(".mini-caja");return c&&c.shadowRoot.querySelector(".m").children.length>0&&c.getBoundingClientRect().height>20})'), 'cada variante enseña su miniatura');
  v(await d.executeScript('return document.querySelectorAll("#botones-bloques .bloque:not(.abierto):last-child .mini-caja").length===0'), 'las miniaturas de un bloque cerrado no se dibujan');
  await d.executeScript('arguments[0].focus()', await dets[1].findElement(By.css('.variantes button')));
  v(await aviso() === 'Al inicio de la página', 'el foco de teclado anticipa la posición especial de Navbar');
  await dets[1].findElement(By.css('.variantes button')).click();
  await dets[1].findElement(By.css('.variantes button')).click(); // dos seguidos
  await esperar(200);
  v(await sel('#tab-anadir') === 'true', 'añadir bloques no cambia de pestaña');
  await $('#tab-capas').click();
  v((await $$('#arbol li')).length > 4, 'los bloques aparecen en Capas');

  // 4. Elemento: queda seleccionado y la línea nombra el destino
  await $('#tab-anadir').click();
  const botonesEl = await $$('#botones-elementos button');
  const etiquetas = []; for (const b of botonesEl) etiquetas.push(await b.getText());
  const iCont = etiquetas.findIndex((t) => /Contenedor/.test(t));
  await botonesEl[iCont].click(); // contenedor: queda seleccionado
  await esperar(200);
  v(await sel('#tab-anadir') === 'true', 'añadir elemento no cambia de pestaña');
  await $('#tab-capas').click();
  const nombre = await d.executeScript('return document.querySelector("#arbol li.activa span").textContent');
  await $('#tab-anadir').click();
  v(await aviso() === `Dentro de ${nombre} · al final`, 'se indica el contenedor de destino');
  const iTit = etiquetas.findIndex((t) => /Título/.test(t));
  await botonesEl[iTit].click(); await esperar(200);
  v((await aviso()).startsWith('Después de '), 'con un título seleccionado se indica que irá después');
  const estado = () => d.executeScript(`
    const h = document.querySelector('#preview');
    return [h.scrollLeft, h.scrollTop, h.scrollWidth, h.scrollHeight, h.querySelector('.sel').dataset.id];
  `);
  const antes = await estado();
  await d.actions().move({ origin: texto }).perform();
  await guia('horizontal');
  assert.deepEqual(await estado(), antes, 'la guía no mueve el lienzo ni la selección');
  await texto.click();
  v(await d.executeScript("return document.querySelector('.stage .sel').previousElementSibling.dataset.id === arguments[0]", antes[4]), 'el clic inserta junto al título anunciado');
  await $('#btn-undo').click();
  v(!(await visible('.guia-insercion')), 'al salir del botón se oculta la guía');

  // La sección vacía es un botón de Elementos, pero se inserta en la raíz.
  const vacia = botonesEl[etiquetas.findIndex(t => /Sección/.test(t))];
  const raiz = await d.executeScript("return document.querySelector('.stage .sel').closest('[data-type=section]').dataset.id");
  await d.actions().move({ origin: vacia }).perform();
  await guia('horizontal');
  v((await aviso()).startsWith('Después de '), 'la sección indica su destino aunque se haya elegido una hoja');
  await vacia.click();
  v(await d.executeScript("const s=document.querySelector('.stage .sel'); return s.dataset.type==='section' && s.previousElementSibling.dataset.id===arguments[0]", raiz), 'la sección se inserta después de la rama seleccionada');
  await $('#btn-undo').click();

  // 5. Teclado: flechas
  await $('#tab-anadir').click();
  await $('#tab-anadir').sendKeys(Key.ARROW_RIGHT);
  v(await sel('#tab-capas') === 'true' && await d.executeScript('return document.activeElement.id') === 'tab-capas', 'flecha derecha: Añadir → Capas (con foco)');
  await $('#tab-capas').sendKeys(Key.ARROW_RIGHT);
  v(await sel('#tab-anadir') === 'true', 'flecha derecha desde la última vuelve a Añadir');
  await $('#tab-anadir').sendKeys(Key.ARROW_LEFT);
  v(await sel('#tab-capas') === 'true', 'flecha izquierda desde la primera va a Capas');

  // 5b. Plegar / desplegar todo, y los distintivos no se mueven al pasar el ratón (si no, el clic caería en la papelera)
  const filas = async () => (await $$('#arbol li')).length;
  const total = await filas();
  await $('#btn-plegar-todo').click();
  const pleg = await filas();
  v(pleg < total && /Desplegar/.test(await $('#btn-plegar-todo').getText()), `Plegar todo: ${total} → ${pleg} filas`);
  await $('#btn-plegar-todo').click();
  v(await filas() === total, 'Desplegar todo las devuelve');
  await d.executeScript('[...document.querySelectorAll("#botones-bloques .bloque")].find((b) => b.querySelector(".bloque-titulo").textContent.trim() === "Escena").querySelector(".variantes button").click()'); await esperar(200); // una Escena (buscada por su nombre, no por posición): sus filas llevan distintivo
  const conMarca = await $('#arbol li:not(.activa) .marca-capa');
  const x0 = (await conMarca.getRect()).x;
  await d.actions().move({ origin: conMarca }).perform(); await esperar(150);
  v(Math.abs((await conMarca.getRect()).x - x0) < 1, 'el distintivo no se mueve al pasar el ratón por su fila');

  // 5b. Escena: Añadir ofrece solo las historias; las escenas viejas (retirada) ya no salen (m3nt41, 2026-12-04)
  const escena = await d.executeScript(`const b = [...document.querySelectorAll('#botones-bloques .bloque')].find((x) => x.querySelector('.bloque-titulo').textContent.trim() === 'Escena');
    return b ? [...b.querySelectorAll('.variantes button')].map((x) => x.textContent.trim()) : null`);
  v(escena && escena.length === 3 && !escena.some((x) => /Tres mensajes|Texto más imagen/.test(x)), `Añadir › Escena: solo las 3 historias (${escena})`);

  // 6. El panel no se pliega entero
  v((await $$('#btn-plegar, #btn-desplegar, .sb-tira')).length === 0, 'no existen los botones de plegar/desplegar');

  // 7. Ajustes de la página + vista móvil + Vista previa no rompen el layout
  v(!(await d.executeScript('return document.querySelector("#btn-pagina").classList.contains("activo")')), 'sin página seleccionada el botón no está marcado');
  await $('#btn-pagina').click(); await esperar(150);
  v(await d.executeScript('return document.querySelector("#btn-pagina").classList.contains("activo")'), 'el icono de página queda marcado al seleccionar la página');
  v((await d.executeScript('return document.querySelector("#inspector").textContent')).length > 20, 'el icono abre los ajustes de la página');
  await $('#vista-mobile').click(); await esperar(300);
  v(await d.executeScript('const s=document.querySelector("#sidebar").getBoundingClientRect(),p=document.querySelector("#preview").getBoundingClientRect(),i=document.querySelector("#inspector").getBoundingClientRect();return s.right<=p.left+1&&p.right<=i.left+1&&document.documentElement.scrollWidth<=innerWidth'), 'vista móvil: las 3 columnas no se pisan y no hay scroll horizontal');
  await $('#btn-vista-previa').click(); await esperar(700);
  await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(300);
  v(await ancho('#sidebar') === ANCHO, 'tras abrir/cerrar Vista previa el panel mide lo mismo');

  v(!(await d.executeScript('return localStorage.getItem("editor-landings:pagina")||""')).match(/"pestana(?!s")/), 'la pestaña activa no se guarda con la landing'); // "pestanas" sí puede estar: es la animación del bloque Pestañas
  const errs = await d.executeScript('return __err');
  assert.deepEqual(errs, [], 'errores JS: ' + errs.join(' | '));

  // La guía sigue la distribución real y la escala, sin crear un elemento de prueba en la página.
  const fila = n('container', {
    styles: { display: 'flex', gap: '32px' }, mobile: { flexDirection: 'column' },
    children: ['A', 'B'].map(text => n('text', { content: { text } })),
  });
  const pagina = n('page', { children: [
    n('section', { name: 'Portada', styles: { padding: '40px' }, children: [fila] }),
    n('section', { name: 'Servicios', styles: { minHeight: '160px' } }),
  ] });
  await d.executeScript("localStorage.setItem('editor-landings:pagina', arguments[0])", JSON.stringify(pagina));
  const biblioteca = guardarSeccion({ paginas: [], secciones: [] }, pagina.children[1], 'Servicios guardados');
  await d.executeScript("localStorage.setItem('editor-landings:plantillas', arguments[0])", JSON.stringify(biblioteca));
  await d.get(url);
  await $('#tab-anadir').click();
  for (const [boton, tipo] of [['vista-desktop', 'vertical'], ['zoom-lienzo', 'vertical'], ['vista-mobile', 'horizontal']]) {
    await $('#' + boton).click();
    await d.executeScript(`
      document.querySelector('.stage [data-type=text]').click();
      document.querySelector('#botones-elementos button:nth-child(2)').focus();
    `);
    await guia(tipo);
    const error = await d.executeScript(`
      const [a, b] = [...document.querySelectorAll('.stage [data-type=text]')].map(e => e.getBoundingClientRect());
      const g = document.querySelector('.guia-insercion > div').getBoundingClientRect();
      return arguments[0] === 'vertical' ? (g.left + g.right - a.right - b.left) / 2
                                         : (g.top + g.bottom - a.bottom - b.top) / 2;
    `, tipo);
    v(Math.abs(error) < 1, `${boton}: guía ${tipo} centrada entre los dos textos`);
  }
  // La posición elegida en el borde sirve una sola vez y no altera la página al cancelarla.
  const borde = async () => {
    const punto = await d.executeScript(`
      const r = document.querySelector('.stage [data-type=section]').getBoundingClientRect();
      return { x: Math.round(r.left + 90), y: Math.round(r.bottom - 3) };
    `);
    await d.actions().move({ x: punto.x, y: punto.y - 32 }).move(punto).perform();
    await d.wait(() => visible('.insertar-entre'), 2500);
    await $('.insertar-entre').click();
    v(await $('.menu-insercion').getAttribute('aria-label') === 'Entre Portada y Servicios', 'el menú identifica ambas secciones');
  };
  await $('#tab-capas').click();
  await borde();
  await d.actions().sendKeys(Key.ESCAPE).perform();
  v(!(await visible('.insertar-entre')) && !(await $('#btn-undo').isEnabled()), 'Esc cancela sin historial');
  await borde();
  const arriba = () => d.executeScript("return document.querySelector('.menu-insercion').getBoundingClientRect().top");
  const inicial = await arriba();
  await $('.mas-lista button:nth-child(3)').click();
  v(await arriba() === inicial, 'la cabecera se mantiene al abrir la lista de secciones');
  await d.actions().sendKeys(Key.ARROW_LEFT).perform();
  await $('.mas-lista button:last-child').click();
  await $('.mas-tarjeta').click();
  v(await d.executeScript("return document.querySelectorAll('.stage [data-type=section]')[1].matches('.sel')"), 'inserta una sección guardada en el hueco');
  await $('#btn-undo').click();
  await borde();
  await $('.mas-lista button:nth-child(2)').click();
  const cinta = await d.executeScript("return [...document.querySelectorAll('.mas-lista button')].find(b => b.textContent.trim() === 'Marquesina')");
  await cinta.click();
  v(await d.executeScript(`
    const secciones = document.querySelectorAll('.stage [data-type=section]');
    const caja = secciones[1], cinta = caja.firstElementChild;
    return secciones.length === 3 && caja.matches('.sel') && cinta.offsetWidth === caja.offsetWidth && cinta.offsetHeight === caja.offsetHeight;
  `), 'la marquesina selecciona su sección propia sin relleno adicional');
  await $('#btn-undo').click();
  v((await $$('.stage [data-type=section]')).length === 2, 'Deshacer elimina la cinta y su sección en un paso');
  await borde();
  await $('.mas-lista button:first-child').click();
  v((await $$('.stage [data-type=section]')).length === 3 && await visible('.stage [data-type=page] > .sel:empty'), 'una sección se inserta directamente, sin otra envoltura');
  console.log(`\n${ok} comprobaciones OK, sin errores de JS`);
} finally { await d.quit(); }
