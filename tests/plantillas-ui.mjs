// Prueba: la galería de plantillas en el editor real (Firefox, dist/editor.html por file://).
// Sale sola la primera vez, Página nueva / Plantillas…, usar como página nueva, añadir al final + Deshacer,
// el botón del lienzo vacío, Mis secciones (guardar desde el inspector e insertar) y Guardar como plantilla.
// Ejecutar: npm run build && node tests/plantillas-ui.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By, Key, until } from 'selenium-webdriver';
import { opcionesFirefox } from '../tools/lib-tests.mjs';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const EDITOR = pathToFileURL(resolve('dist/editor.html')).href;
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
let ok = 0;
const comprueba = (cond, msg) => { assert.ok(cond, msg); ok++; console.log('ok -', msg); };
try {
  await d.manage().window().setRect({ width: 1440, height: 950 });
  const js = (codigo, ...args) => d.executeScript(codigo, ...args);
  const secciones = () => js(`return document.querySelectorAll('#preview [data-type=page] > [data-type=section]').length`);
  const abierta = () => js(`return !!document.querySelector('#galeria')?.open`);
  const tarjeta = (id) => d.findElement(By.css(`#galeria [data-plantilla="${id}"] .gal-elegir`));
  const enMenu = async (css) => { await d.findElement(By.css('#menu-archivo > summary')).click(); await d.findElement(By.css(css)).click(); await esperar(600); };
  const confirmar = async (si) => { const a = await d.switchTo().alert(); if (si) await a.accept(); else await a.dismiss(); await esperar(600); };
  // arranca con el localStorage vacío (url con ?galeria=1 para que la galería salga sola aunque sea un navegador de test)
  const arrancar = async (url = EDITOR, idioma = null) => {
    await d.get(EDITOR);
    await js(`localStorage.clear(); if (arguments[0]) localStorage.setItem('editor-landings:idioma', arguments[0])`, idioma);
    await d.get(url); await esperar(1200);
  };

  // 1. Primera vez: colecciones, página en blanco y plantillas clásicas
  await arrancar(EDITOR + '?galeria=1');
  comprueba(await abierta(), 'la primera vez la galería sale sola');
  const ids = await js(`return [...document.querySelectorAll('#gal-fabrica .gal-tarjeta')].map((t) => t.dataset.plantilla)`);
  comprueba(JSON.stringify(ids) === JSON.stringify(['cafeteria', 'barberia', 'yoga', 'agencia']), `se conservan las cuatro clásicas: ${ids}`);
  const nuevas = await js(`return [...document.querySelectorAll('#gal-coleccion .gal-tarjeta')].map((t) => t.dataset.plantilla)`);
  const colecciones = ['barva', 'navaja', 'respira', 'trazo', 'bruma', 'umbral', 'pulso', 'margen'];
  comprueba(JSON.stringify(nuevas) === JSON.stringify(colecciones), `se muestran primero las colecciones: ${nuevas}`);
  comprueba(await d.findElement(By.id('gal-blanco')).isDisplayed(), 'empezar en blanco sigue a mano');
  comprueba(await js(`return document.querySelectorAll('#gal-coleccion .gal-mini').length`) === colecciones.length, 'cada colección con su miniatura');
  comprueba((await d.findElement(By.css('#gal-mias')).getText()).includes('Guardar como plantilla'), 'Mis plantillas vacía explica cómo guardar una');
  await d.findElement(By.css('#gal-cerrar')).click(); await esperar(300);
  comprueba(!(await abierta()), 'la X la cierra');
  await d.get(EDITOR + '?galeria=1'); await esperar(1000);
  comprueba(!(await abierta()), 'al recargar ya no sale sola');

  // 2. El lienzo vacío ofrece empezar desde una plantilla
  const boton = await d.findElement(By.css('.lienzo-plantilla'));
  comprueba(await boton.isDisplayed(), 'con la página vacía se ve «Empezar desde una plantilla»');
  await boton.click(); await esperar(800);
  comprueba(await abierta(), 'y abre la galería');

  // Vista previa real: el proyecto abierto no cambia al ver un diseño o cambiar de ancho.
  const previaRespira = By.css('#gal-coleccion [data-plantilla=respira] .gal-ver');
  await d.findElement(previaRespira).click();
  const marco = By.css('#gal-previa iframe');
  const estado = await secciones();
  comprueba(estado === 0 && await abierta(), 'abrir una vista previa no aplica la plantilla');
  await d.findElement(By.css('#gal-previa [data-vista=mobile]')).click();
  comprueba(await js("return document.querySelector('#gal-previa iframe').clientWidth") === 390, 'vista previa móvil de 390 px reales');
  await d.switchTo().frame(await d.findElement(marco));
  await d.wait(until.elementLocated(By.css('#horario')));
  comprueba(await js("return !!document.querySelector('h1') && innerWidth === 390"), 'el export responde al ancho móvil');
  await d.findElement(By.css('body')).sendKeys(Key.ESCAPE);
  await d.switchTo().defaultContent();
  await d.wait(async () => !await js("return Boolean(document.querySelector('#gal-previa'))"), 5000);
  comprueba(await abierta() && await secciones() === estado, 'Escape desde el iframe devuelve a la galería sin cambiar la página');
  await d.findElement(By.css('#gal-clasicas summary')).click();

  // 3. Página vacía + una plantilla = se pone sin preguntar; con ids nuevos y su idioma
  await tarjeta('barberia').click(); await esperar(900);
  comprueba(!(await abierta()) && await secciones() === 12, 'la barbería se pone entera (12 secciones) y la galería se cierra');
  comprueba((await js(`return document.querySelector('#preview').textContent`)).includes('Cortes y barba'), 'con sus textos en español');
  comprueba((await d.findElement(By.css('#toast-deshacer')).getText()).includes('Barbería'), 'avisa con Deshacer');
  comprueba(await js(`return !!document.querySelector('#preview #servicios') && !document.querySelector('.lienzo-plantilla').checkVisibility()`), 'anclas en español y el botón del lienzo ya no se ve');

  // 4. Página nueva con algo en la página: pregunta antes; cancelar no cambia nada
  await enMenu('#btn-nuevo');
  comprueba((await d.findElement(By.css('#gal-titulo')).getText()) === 'Página nueva', 'Archivo → Página nueva abre la galería');
  await tarjeta('yoga').click(); await confirmar(false);
  comprueba(await secciones() === 12 && await abierta(), 'cancelar la pregunta no cambia la página');
  await tarjeta('yoga').click(); await confirmar(true);
  comprueba((await js(`return document.querySelector('#preview').textContent`)).includes('Yoga en grupos'), 'aceptar pone la de yoga');

  // 5. Plantillas… con algo en la página: usar como nueva o añadir al final; añadir + Deshacer
  await enMenu('#btn-plantillas');
  comprueba((await d.findElement(By.css('#gal-titulo')).getText()) === 'Plantillas', 'Archivo → Plantillas… abre la galería');
  const antes = await secciones();
  await tarjeta('agencia').click(); await esperar(300);
  const ops = await js(`return [...document.querySelectorAll('#galeria .gal-opciones [data-op]')].map((b) => b.dataset.op)`);
  comprueba(JSON.stringify(ops) === JSON.stringify(['nueva', 'anadir', 'no']), 'pregunta: usar como nueva, añadir al final o cancelar');
  await d.findElement(By.css('#galeria [data-op=anadir]')).click(); await esperar(900);
  const despues = await secciones();
  comprueba(despues > antes, `añade sus secciones al final (${antes} → ${despues})`);
  const anclas = await js(`return [...document.querySelectorAll('#preview [id]')].map((e) => e.id).filter((x) => /^(servicios|precios|preguntas|contacto)/.test(x))`);
  comprueba(new Set(anclas).size === anclas.length, `sin anclas repetidas: ${anclas}`);
  await d.findElement(By.css('#toast-deshacer button')).click(); await esperar(700);
  comprueba(await secciones() === antes, 'Deshacer las quita');

  // 6. Mis secciones: guardar la 2.ª sección desde el inspector e insertarla desde Añadir
  await js(`window.prompt = (m, def) => 'Mi ' + def`);
  await d.findElement(By.css('#preview [data-type=page] > [data-type=section]:nth-child(2)')).click(); await esperar(400);
  await d.findElement(By.css('#inspector [data-act=mia]')).click(); await esperar(400);
  await d.findElement(By.css('#tab-anadir')).click(); await esperar(300);
  const mias = await js(`return [...document.querySelectorAll('#mis-secciones .mia-usar')].map((b) => b.textContent)`);
  comprueba(mias.length === 1 && mias[0].startsWith('Mi '), `aparece en Mis secciones: ${mias}`);
  const n0 = await secciones();
  await d.findElement(By.css('#mis-secciones .mia-usar')).click(); await esperar(500);
  comprueba(await secciones() === n0 + 1, 'pulsarla la inserta en la página');
  const guardadas = await js(`return JSON.parse(localStorage.getItem('editor-landings:plantillas')).secciones.length`);
  comprueba(guardadas === 1, 'queda guardada en este navegador');

  // 7. Guardar como plantilla → sale en Mis plantillas, y se puede usar
  await enMenu('#btn-guardar-plantilla');
  await enMenu('#btn-plantillas'); await esperar(400);
  const misPl = await js(`return [...document.querySelectorAll('#gal-mias .gal-nombre')].map((s) => s.textContent)`);
  comprueba(misPl.length === 1 && misPl[0].startsWith('Mi '), `la página sale en Mis plantillas: ${misPl}`);
  await d.findElement(By.css('#gal-cerrar')).click();

  // 8. Quitar de Mis secciones (pregunta antes)
  await js(`window.confirm = () => true`);
  await d.findElement(By.css('#mis-secciones .mia-quitar')).click(); await esperar(300);
  comprueba(await js(`return document.querySelectorAll('#mis-secciones .mia-usar').length`) === 0, 'se puede quitar de Mis secciones');

  // 9. En inglés: nombres de las tarjetas y la página de la plantilla en inglés
  await arrancar(EDITOR, 'en');
  await d.findElement(By.css('.lienzo-plantilla')).click(); await esperar(900);
  const nombres = await js(`return [...document.querySelectorAll('#gal-fabrica .gal-nombre')].map((s) => s.textContent)`);
  comprueba(nombres.includes('Barbershop') && (await d.findElement(By.id('gal-blanco')).getText()).includes('Blank'), `tarjetas en inglés: ${nombres}`);
  await d.findElement(By.css('#gal-clasicas summary')).click();
  await tarjeta('barberia').click(); await esperar(900);
  comprueba((await js(`return document.querySelector('#preview').textContent`)).includes('Haircuts and beards'), 'la barbería sale en inglés');
  comprueba(await js(`return !!document.querySelector('#preview #services') && !document.querySelector('#preview #servicios')`), 'con sus anclas en inglés');

  await enMenu('#btn-plantillas');
  await d.findElement(previaRespira).click();
  const existente = await secciones();
  await d.findElement(By.css('#gal-previa .gal-aplicar')).click();
  await d.wait(until.elementIsVisible(await d.findElement(By.css('#galeria [data-op=anadir]'))));
  comprueba(await secciones() === existente, 'desde la vista previa todavía se puede elegir cómo aplicarla');
  await d.findElement(By.css('#galeria [data-op=nueva]')).click();
  comprueba(await js(`return !!document.querySelector('#preview #schedule') && document.querySelector('#preview h1').textContent === 'Yoga in groups of eight'`), 'la colección carga en inglés desde la vista previa');
} finally {
  await d.quit();
}
console.log(`plantillas-ui: ${ok} comprobaciones ok`);
