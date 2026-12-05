// Genera las capturas del README en docs/assets/ con Firefox real (Selenium, perfil temporal), a partir del editor
// compilado y de la landing de muestra docs/demo-cafe.json.
//   npm run build && node tools/capturas-readme.mjs
// Escribe: editor.jpg (escritorio, un título seleccionado con su inspector), vista-previa.jpg (el export en el iframe 👁)
// y movil.jpg (vista móvil del editor). No toca src/. Sin procesos abiertos al terminar (el Firefox tiene perfil temporal).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By } from 'selenium-webdriver';
import { opcionesFirefox } from './lib-tests.mjs';

const ASSETS = resolve('docs/assets');
mkdirSync(ASSETS, { recursive: true });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
// Se guardan en JPG (con las fotos de la landing, en PNG pesaban 0,5–1,5 MB cada una): el canvas del propio navegador
// convierte la captura, sin dependencias.
const aJpg = (png) => d.executeAsyncScript(`const listo = arguments[arguments.length - 1]; const im = new Image();
  im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    c.getContext('2d').drawImage(im, 0, 0); listo(c.toDataURL('image/jpeg', 0.85).split(',')[1]); };
  im.src = 'data:image/png;base64,' + arguments[0];`, png);
const guardar = async (nombre, base64) => { writeFileSync(resolve(ASSETS, nombre), Buffer.from(await aJpg(base64), 'base64')); console.log('escrito docs/assets/' + nombre); };

const datos = JSON.parse(readFileSync(resolve('docs/demo-cafe.json'), 'utf8'));
const pagina = JSON.stringify(datos.page ?? datos);

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox().setPreference('intl.accept_languages', 'en')).build(); // interfaz en inglés, como el README
try {
  await d.manage().window().setRect({ width: 1480, height: 1000 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  // inspector con todo abierto y la landing de muestra cargada (mismas claves que usan los tests)
  await d.executeScript(`localStorage.setItem('editor-landings:pagina', arguments[0])`, pagina);
  await d.get(url);
  await esperar(3000); // las fotos de Barva vienen de Unsplash

  // 1) escritorio, con el título del hero seleccionado
  await d.findElement(By.css('#preview h1')).click();
  await d.findElement(By.css('#insp-tab-estilo')).click(); // la pestaña con más controles a la vista
  await esperar(500);
  await guardar('editor.jpg', await d.takeScreenshot());

  // 2) Vista previa (iframe con el HTML exportado)
  await d.findElement(By.css('#btn-vista-previa')).click();
  await esperar(3000);
  await guardar('vista-previa.jpg', await d.takeScreenshot());
  await d.actions().sendKeys('').perform(); // Esc cierra la vista previa
  await esperar(400);

  // 3) vista móvil del editor
  await d.findElement(By.css('#vista-mobile')).click();
  await esperar(700);
  await guardar('movil.jpg', await d.takeScreenshot());
} finally {
  await d.quit();
}
