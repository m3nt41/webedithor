// Prueba: la galería de plantillas en el editor real (Firefox, dist/editor.html por file://).
// Sale sola la primera vez, Página nueva / Plantillas…, aplicación directa, Deshacer y Rehacer,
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

  // El pie tapaba los avisos externos al diálogo en ventanas bajas (#23).
  const avisoVisible = async (texto, foco) => {
    const nota = await d.findElement(By.css('#galeria[open] [role=status]'));
    await d.wait(until.elementTextContains(nota, texto), 5000);
    comprueba(await nota.isDisplayed() && await js(`
      const nota = arguments[0], r = nota.getBoundingClientRect();
      const pie = nota.closest('footer').getBoundingClientRect();
      return document.activeElement.id === arguments[1] &&
        r.left >= 0 && r.right <= innerWidth && r.top >= pie.top && r.bottom <= Math.min(pie.bottom, innerHeight) &&
        nota.scrollHeight <= nota.clientHeight && nota.scrollWidth <= nota.clientWidth &&
        [r.top + 1, r.bottom - 1].every(y => nota.contains(document.elementFromPoint(r.left + r.width / 2, y)));
    `, nota, foco), 'aviso legible sin cambiar el foco: ' + texto);
  };
  for (const alto of [640, 768]) {
    const [dw, dh] = await js('return [outerWidth - innerWidth, outerHeight - innerHeight]');
    await d.manage().window().setRect({ width: 1366 + dw, height: alto + dh });
    await arrancar(EDITOR + '?galeria=1');
    comprueba(await js('return innerWidth === 1366 && innerHeight === arguments[0]', alto), 'ventana útil de 1366 × ' + alto);
    const inicial = await js("return document.querySelector('#galeria .gal-nota').textContent");
    await d.findElement(By.id('gal-exportar')).sendKeys(Key.ENTER);
    await avisoVisible('Todavía no has guardado', 'gal-exportar');
    const cargar = texto => js(`
      document.querySelector('#gal-importar').focus();
      const entrada = document.querySelector('#gal-archivo');
      const datos = new DataTransfer();
      datos.items.add(new File([arguments[0]], 'ejemplo.json'));
      entrada.files = datos.files;
      entrada.dispatchEvent(new Event('change'));
    `, texto);
    await cargar('{');
    await avisoVisible('Ese archivo', 'gal-importar');
    await cargar(JSON.stringify({ app: 'editor-landings-plantillas', version: 1,
      paginas: [{ id: 'ejemplo', page: { type: 'page', children: [{ type: 'section', children: [] }] } }], secciones: [] }));
    await avisoVisible('Entradas nuevas: 1', 'gal-importar');
    await d.findElement(By.id('gal-cerrar')).click();
    await enMenu('#btn-plantillas');
    comprueba(await js("return document.querySelector('#galeria .gal-nota').textContent") === inicial, 'al reabrir no queda el aviso');
  }
  await d.manage().window().setRect({ width: 1440, height: 950 });

  // 1. Primera vez: colecciones, página en blanco y plantillas clásicas
  await arrancar(EDITOR + '?galeria=1');
  comprueba(await abierta(), 'la primera vez la galería sale sola');
  const ids = await js(`return [...document.querySelectorAll('#gal-fabrica .gal-tarjeta')].map((t) => t.dataset.plantilla)`);
  comprueba(JSON.stringify(ids) === JSON.stringify(['cafeteria', 'barberia', 'yoga', 'agencia']), `se conservan las cuatro clásicas: ${ids}`);
  const nuevas = await js(`return [...document.querySelectorAll('#gal-coleccion .gal-tarjeta')].map((t) => t.dataset.plantilla)`);
  const colecciones = ['barva', 'navaja', 'respira', 'trazo', 'bruma', 'umbral', 'pulso', 'margen', 'candela'];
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

  // 4. Solo "En blanco" pide confirmar si ya hay contenido.
  await enMenu('#btn-nuevo');
  comprueba((await d.findElement(By.css('#gal-titulo')).getText()) === 'Página nueva', 'Archivo → Página nueva abre la galería');
  await d.findElement(By.id('gal-blanco')).click(); await confirmar(false);
  comprueba(await secciones() === 12 && await abierta(), 'cancelar En blanco no cambia la página');
  await tarjeta('yoga').click(); await esperar(700);
  comprueba(!(await abierta()) && await js("return document.querySelector('#preview').textContent.includes('Yoga en grupos')"), 'Página nueva aplica la tarjeta directamente');

  // 5. Con trabajo abierto, una plantilla sustituye la página en un solo paso.
  const guardada = () => js("return localStorage.getItem('editor-landings:pagina')");
  const yoga = await guardada();
  await js("document.querySelector('#preview').scrollTop = 600");
  await enMenu('#btn-plantillas');
  comprueba((await d.findElement(By.css('#gal-titulo')).getText()) === 'Plantillas', 'Archivo → Plantillas… abre la galería');
  await tarjeta('trazo').click(); await esperar(700);
  const trazo = await guardada();
  comprueba(!(await abierta()) && await secciones() === 6 && JSON.parse(trazo).content.title.includes('Trazo'), 'Trazo reemplaza Yoga sin pasos intermedios');
  comprueba(await js("return document.querySelector('#preview').scrollTop === 0"), 'el lienzo empieza en la portada');
  await d.findElement(By.css('#toast-deshacer button')).click(); await esperar(700);
  comprueba(await guardada() === yoga, 'el aviso recupera la página anterior completa');
  await d.findElement(By.id('btn-redo')).click(); await esperar(700);
  comprueba(await guardada() === trazo, 'Rehacer recupera la plantilla aplicada');
  await d.findElement(By.id('btn-undo')).click(); await esperar(700);

  // 6. Mis secciones: guardar la 2.ª sección desde el inspector e insertarla desde Añadir
  await js(`window.prompt = (m, def) => 'Mi ' + def`);
  // El centro de la sección puede caer en un hijo. Elegir la sección desde la lista del lienzo.
  const segunda = await d.findElement(By.css('#preview [data-type=page] > [data-type=section]:nth-child(2)'));
  await js("arguments[0].scrollIntoView({block:'center'})", segunda);
  await d.actions({ async: true }).contextClick(segunda).perform();
  await d.findElement(By.css('.elegir-capa:popover-open button:last-child')).click(); await esperar(400);
  comprueba(await js("return arguments[0].classList.contains('sel')", segunda), 'queda seleccionada la segunda sección');
  await d.findElement(By.css('#inspector [data-act=mia]')).click(); await esperar(400);
  await d.findElement(By.css('#tab-anadir')).click(); await esperar(300);
  const mias = await js(`return [...document.querySelectorAll('#mis-secciones .mia-usar')].map((b) => b.textContent)`);
  comprueba(mias.length === 1 && mias[0].startsWith('Mi '), `aparece en Mis secciones: ${mias}`);
  const plegarMias = await d.findElement(By.css('#mis-secciones h2 button'));
  await plegarMias.sendKeys(Key.SPACE);
  comprueba(await js("return document.querySelector('#lista-mias').hidden && document.querySelector('#mis-secciones small').textContent === '1/60'"),
    'plegar Mis secciones conserva el contador');
  await d.findElement(By.css('#tab-capas')).click();
  await d.findElement(By.css('#tab-anadir')).click();
  comprueba(await plegarMias.getAttribute('aria-expanded') === 'false', 'volver a Añadir conserva Mis secciones plegada');
  await plegarMias.sendKeys(Key.ENTER);
  comprueba(await plegarMias.getAttribute('aria-expanded') === 'true', 'Intro vuelve a mostrar las secciones');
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

  // Importar desde el diálogo hasta llenar ambas listas. Ya hay una página guardada.
  await enMenu('#btn-plantillas');
  const importar = async (inicio, mensaje) => {
    await js(`
      const entrada = document.querySelector('#gal-archivo');
      const nodo = { type: 'section', children: [] };
      const page = { type: 'page', children: [nodo] };
      const datos = {
        app: 'editor-landings-plantillas', version: 1,
        paginas: Array.from({ length: 59 }, (_, i) => ({ id: 'p' + (arguments[0] + i), page })),
        secciones: Array.from({ length: 60 }, (_, i) => ({ id: 's' + i, nodo })),
      };
      const dt = new DataTransfer();
      dt.items.add(new File([JSON.stringify(datos)], 'plantillas.json'));
      entrada.files = dt.files;
      entrada.dispatchEvent(new Event('change'));
    `, inicio);
    await d.wait(() => js("return document.querySelector('#galeria [role=status]').textContent.includes(arguments[0])", mensaje), 5000);
  };
  await importar(0, '119');
  comprueba(await js("return document.querySelector('#gal-cuenta').textContent === '60/60' && document.querySelector('#mis-secciones small').textContent === '60/60'"), 'ambos contadores se actualizan tras importar');
  const biblioteca = () => js("return localStorage.getItem('editor-landings:plantillas')");
  const llena = await biblioteca();
  await importar(0, 'No hay');
  await importar(1, 'No se importó');
  comprueba(await js("return document.querySelector('#galeria [role=status]').getBoundingClientRect().bottom <= innerHeight"), 'el aviso de capacidad queda visible dentro del diálogo');
  await d.findElement(By.css('#gal-cerrar')).click();
  await js('window.peticiones = 0; window.prompt = () => { window.peticiones++; return "Otra"; }');
  await enMenu('#btn-guardar-plantilla');
  await d.findElement(By.css('#inspector [data-act=mia]')).click();
  comprueba(await js('return window.peticiones === 0') && await biblioteca() === llena, 'sin espacio no se pide nombre ni se modifica la biblioteca');

  // Un fallo de escritura al quitar una plantilla debe dejar el aviso y la tarjeta visibles.
  await enMenu('#btn-plantillas');
  const quitarPrimera = () => js("document.querySelector('#gal-mias .gal-quitar').click()");
  await js(`
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (clave, valor) {
      if (clave === 'editor-landings:plantillas') throw new DOMException('Cuota', 'QuotaExceededError');
      return original.call(this, clave, valor);
    };
    window.restaurarEscritura = () => { Storage.prototype.setItem = original; };
  `);
  try {
    await quitarPrimera();
    comprueba(await biblioteca() === llena && await js("return document.querySelectorAll('#gal-mias .gal-quitar').length === 60"), 'si falla la escritura se conserva la biblioteca y sus tarjetas');
    comprueba((await d.findElement(By.css('#galeria [role=status]')).getText()).includes('No queda sitio'), 'el aviso de escritura sigue visible tras intentar quitar una plantilla');
  } finally {
    await js('window.restaurarEscritura()');
  }
  await quitarPrimera();
  comprueba(JSON.parse(await biblioteca()).paginas.length === 59 && await js("return document.querySelector('#gal-cuenta').textContent === '59/60'"), 'al reintentar con éxito se actualizan la biblioteca y el contador');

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
  const anterior = await guardada();
  await d.findElement(By.css('#gal-previa .gal-aplicar')).click();
  await d.wait(async () => !await js("return !!document.querySelector('#galeria[open], #gal-previa')"), 5000);
  comprueba(await js(`return !!document.querySelector('#preview #schedule') && document.querySelector('#preview h1').textContent === 'Yoga in groups of eight'`), 'la colección carga en inglés desde la vista previa');
  await d.actions().keyDown(Key.CONTROL).sendKeys('z').keyUp(Key.CONTROL).perform();
  await esperar(700);
  comprueba(await guardada() === anterior, 'Ctrl+Z restaura la página previa en un paso');
  comprueba(await js("return document.querySelector('#toast-deshacer').hidden"), 'tras Ctrl+Z no queda un segundo Deshacer en el aviso');
} finally {
  await d.quit();
}
console.log(`plantillas-ui: ${ok} comprobaciones ok`);
