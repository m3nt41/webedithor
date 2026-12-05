// Capturas nítidas (doble resolución) del editor para la página de inicio (public/home/), en inglés y en español.
// Usa el build de la demo (abre con «Barva»), en modo Esencial: lo que ve alguien que entra por primera vez.
//   npx vite build --mode demo --outDir tmp-logs/demo-build --emptyOutDir && node tools/gen-home-capturas.mjs
// Escribe editor-{en,es}.jpg (título seleccionado), ia-{en,es}.jpg (pegar un plan de
// IA) y reserva.jpg (el formulario de reserva de la página exportada). Las fotos son de Unsplash: hace falta internet.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Builder, By } from 'selenium-webdriver';
import { opcionesFirefox } from './lib-tests.mjs';
import { normalizePage } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';

const DEMO = resolve('tmp-logs/demo-build/index.html');
if (!existsSync(DEMO)) { console.error('Falta el build de la demo (ver la cabecera de este archivo).'); process.exit(1); }
const SALIDA = resolve('public/home');
mkdirSync(SALIDA, { recursive: true });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const tmp = mkdtempSync(join(tmpdir(), 'home-capturas-'));
// PNG de la captura → JPG ajustado a un ancho (ffmpeg, que ya hace falta para los vídeos)
const guardar = (nombre, base64, ancho) => {
  const png = join(tmp, nombre + '.png'); writeFileSync(png, base64, 'base64');
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', png, '-vf', `scale=${ancho}:-2:flags=lanczos`, '-q:v', '3', join(SALIDA, nombre + '.jpg')]);
  console.log('public/home/' + nombre + '.jpg');
};
const plan = readFileSync(resolve('docs/plan-ejemplo.json'), 'utf8');

for (const idioma of ['en', 'es']) {
  const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()
    .setPreference('layout.css.devPixelsPerPx', '2.0').setPreference('intl.accept_languages', idioma)).build();
  try {
    await d.manage().window().setRect({ width: 1440, height: 900 });
    const [dw, dh] = await d.executeScript('return [outerWidth - innerWidth, outerHeight - innerHeight]');
    await d.manage().window().setRect({ width: 1440 + dw, height: 860 + dh });
    await d.get(pathToFileURL(DEMO).href);
    await d.executeScript(`localStorage.clear(); localStorage.setItem('editor-landings:modo', 'esencial')`);
    await d.navigate().refresh(); await esperar(4000);
    await d.executeScript(`document.querySelectorAll('#toast-ia, .toast').forEach((t) => t.remove())`);

    // 1) el título del hero seleccionado, con su panel de la derecha
    await d.findElement(By.css('#preview h1')).click(); await esperar(800);
    guardar(`editor-${idioma}`, await d.takeScreenshot(), 1600);

    // 2) pegar un plan de IA (el de ejemplo de la guía)
    await d.executeScript(`document.getElementById('btn-ia-pegar').click()`); await esperar(500);
    await d.executeScript(`const t = document.getElementById('dlg-plan-txt'); t.value = arguments[0]; t.dispatchEvent(new Event('input', { bubbles: true })); t.scrollTop = 0;`, plan);
    await esperar(400);
    guardar(`ia-${idioma}`, await d.takeScreenshot(), 1600);
  } finally { await d.quit(); }
}

// 4) el formulario de reserva de la página exportada (recorte con un poco de foto alrededor)
{
  const archivo = join(tmp, 'barva.html');
  writeFileSync(archivo, exportHTML(normalizePage(JSON.parse(readFileSync(resolve('docs/demo-cafe.json'), 'utf8')).page)));
  const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox().setPreference('layout.css.devPixelsPerPx', '2.0')).build();
  try {
    await d.manage().window().setRect({ width: 1280, height: 860 });
    await d.get(pathToFileURL(archivo).href); await esperar(5000);
    await d.executeScript(`document.getAnimations().forEach((a) => { try { a.finish(); } catch {} }) /* la marquesina es infinita: no se puede terminar */`); await esperar(300);
    const r = await d.executeScript(`const b = document.querySelector('form[data-rsv]').getBoundingClientRect(); return [b.left, b.top, b.width, b.height, devicePixelRatio]`);
    const png = join(tmp, 'pagina.png'); writeFileSync(png, await d.takeScreenshot(), 'base64');
    const [x, y, w, h, k] = r.map(Number); const m = 40;
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', png, '-vf',
      `crop=${Math.round((w + 2 * m) * k)}:${Math.round((h + 2 * m) * k)}:${Math.round((x - m) * k)}:${Math.round((y - m) * k)},scale=1400:-2:flags=lanczos`,
      '-q:v', '3', join(SALIDA, 'reserva.jpg')]);
    console.log('public/home/reserva.jpg');
  } finally { await d.quit(); }
}
rmSync(tmp, { recursive: true, force: true });
