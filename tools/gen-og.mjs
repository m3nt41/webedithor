// Genera public/og.jpg: la imagen de vista previa (1200×630) que sale al compartir el enlace de la demo pública en
// WhatsApp, X, Reddit, etc. (meta og:image de index.html). Es una captura REAL del editor con la landing de muestra,
// montada en una tarjeta con el nombre y una línea de qué es. Vite copia public/ a dist/ y Vercel la sirve en /og.jpg.
// Necesita el build de la demo: npx vite build --mode demo --outDir tmp-logs/demo-build --emptyOutDir
// Ejecutar: node tools/gen-og.mjs
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By } from 'selenium-webdriver';
import { opcionesFirefox } from './lib-tests.mjs';

const DEMO = resolve('tmp-logs/demo-build/index.html');
if (!existsSync(DEMO)) { console.error('Falta el build de la demo (ver la cabecera de este archivo).'); process.exit(1); }
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox().setPreference('intl.accept_languages', 'en')).build();
try {
  // 1. El editor con la demo, a tamaño de escritorio
  await d.manage().window().setRect({ width: 1600, height: 1085 });
  await d.get(pathToFileURL(DEMO).href);
  await d.executeScript(`localStorage.clear(); localStorage.setItem('editor-landings:modo', 'esencial')`); // lo que ve quien entra por primera vez await d.navigate().refresh(); await esperar(2500);
  await d.executeScript(`document.querySelector('#toolbar .modo-editor button').click()`); // modo Esencial (el primero)
  await d.executeScript(`document.querySelectorAll('#toast-ia, .toast').forEach((t) => t.remove())`); await esperar(300);
  const captura = await d.takeScreenshot();

  // 2. La tarjeta: texto a la izquierda, el editor asomando a la derecha
  const html = `<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box;margin:0}
    body{background:#0e0e0f}
    #og{width:1200px;height:630px;position:relative;overflow:hidden;background:#141416;font-family:"Segoe UI",system-ui,sans-serif;color:#f2efe8}
    #txt{position:absolute;left:64px;top:72px;width:430px;display:flex;flex-direction:column;gap:22px}
    .marca{font-size:22px;font-weight:700;letter-spacing:-.01em}.rayo-t { position: relative; margin: 0 .14em; color: transparent; }.rayo-t svg { position: absolute; left: calc(50% + .04em); top: .25em; width: .783em; height: 1.088em; transform: translateX(-50%); overflow: visible; pointer-events: none; fill: #f8d148; }.rayo-t path { fill: none; stroke: #fdf0b4; stroke-width: 3.5; }
    h1{font-size:50px;line-height:1.05;font-weight:700;letter-spacing:-.025em}
    p{font-size:21px;line-height:1.45;color:#b9b5ad}
    ul{list-style:none;padding:0;display:flex;flex-direction:column;gap:10px;font-size:18px;color:#e9e5dc}
    li::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:#e4c068;margin:0 12px 2px 0}
    .url{position:absolute;left:64px;bottom:52px;font-size:18px;color:#e4c068;font-weight:600}
    img{position:absolute;left:540px;top:64px;width:900px;border-radius:14px;border:1px solid #2c2c30;box-shadow:0 30px 80px rgba(0,0,0,.6)}
  </style><div id="og"><div id="txt"><div class="marca">WebEdi<span class="rayo-t">T<svg viewBox="0 0 126.4 175.6" aria-hidden="true"><polygon points="16,0 126.4,0 111,28 83.6,28 62.8,71.6 93,71.6 24.6,175.6 44.6,99.2 15.2,99.2 49,28 0,28"/><path d="M0 28 16 0H126.4L111 28"/></svg></span>hor</div>
    <h1>Animated landing pages, built visually</h1>
    <p>A free editor that runs in your browser and exports one clean HTML file.</p>
    <ul><li>Free, runs in your browser</li><li>Scroll stories, carousels, tabs</li><li>Bookings through WhatsApp</li></ul></div>
    <div class="url">webedithor.m3nt41.com</div>
    <img src="data:image/png;base64,${captura}"></div>`;
  mkdirSync('tmp-logs', { recursive: true });
  const f = resolve('tmp-logs/og.html');
  writeFileSync(f, html);
  await d.get(pathToFileURL(f).href); await esperar(800);
  const png = await d.findElement(By.id('og')).takeScreenshot();
  // 3. A JPG con el canvas del propio navegador: el PNG pesa ~540 KB y WhatsApp no enseña vistas previas de más de
  //    ~300 KB. Sin dependencias nuevas.
  const jpg = await d.executeAsyncScript(`const listo = arguments[arguments.length - 1];
    const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
      c.getContext('2d').drawImage(im, 0, 0, 1200, 630); listo(c.toDataURL('image/jpeg', 0.86).split(',')[1]); };
    im.src = 'data:image/png;base64,' + arguments[0];`, png);
  mkdirSync('public', { recursive: true });
  writeFileSync('public/og.jpg', jpg, 'base64');
  console.log('public/og.jpg listo (' + Math.round(Buffer.from(jpg, 'base64').length / 1024) + ' KB)');
} finally { await d.quit(); }
