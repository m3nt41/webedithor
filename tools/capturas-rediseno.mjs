// Capturas del editor en Firefox real (Selenium) con la landing de muestra docs/demo-estrella.json, para comparar la interfaz antes/después.
//   npm run build && node tools/capturas-rediseno.mjs <carpeta> [ruta/al/editor.html]
// Saca lo que se ve al hacer las 4 tareas básicas: navbar fijo, imagen, título y escena.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By } from 'selenium-webdriver';
import { opcionesFirefox } from './lib-tests.mjs';

const DEST = resolve(process.argv[2] || 'tmp-tests/capturas');
const EDITOR = pathToFileURL(resolve(process.argv[3] || 'dist/editor.html')).href;
mkdirSync(DEST, { recursive: true });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const datos = JSON.parse(readFileSync(resolve('docs/demo-estrella.json'), 'utf8'));
const page = datos.page ?? datos;
const buscar = (f, n = page) => { if (f(n)) return n; for (const c of n.children) { const r = buscar(f, c); if (r) return r; } return null; };
const ids = {
  navbar: buscar((n) => n.name === 'Navbar').id,
  imagen: buscar((n) => n.type === 'image')?.id,
  titulo: buscar((n) => n.type === 'heading').id,
  escena: buscar((n) => n.animation?.scene).id,
  paso: buscar((n) => n.animation?.scenestep).id,
  boton: buscar((n) => n.type === 'button' && n.name === 'Botón de acción').id,
};

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1440, height: 985 });
  await d.get(EDITOR);
  await d.executeScript(`localStorage.clear(); localStorage.setItem('editor-landings:pagina', arguments[0])`, JSON.stringify(page));
  await d.get(EDITOR);
  await esperar(900);
  const foto = async (n) => { writeFileSync(resolve(DEST, n + '.png'), Buffer.from(await d.takeScreenshot(), 'base64')); };
  await foto('0-inicio');
  for (const [k, id] of Object.entries(ids)) {
    if (!id) { console.log('sin nodo: ' + k); continue; }
    await d.executeScript(`const e=document.querySelector('#preview [data-id="'+arguments[0]+'"]');e.scrollIntoView({block:'center'});e.dispatchEvent(new MouseEvent('click',{bubbles:true}))`, id);
    await esperar(350);
    await foto('1-' + k);
    for (const tab of ['estilo', 'movimiento']) { // solo en la interfaz nueva
      const b = await d.findElements(By.css('#insp-tab-' + tab));
      if (b.length) { await b[0].click(); await esperar(200); await foto('1-' + k + '-' + tab); }
    }
    const c = await d.findElements(By.css('#insp-tab-contenido')); if (c.length) await c[0].click();
  }
  await d.findElement(By.css('#btn-pagina')).click(); await esperar(300);
  await foto('2-pagina');
  await d.findElement(By.css('#tab-bloques, #tab-anadir')).click(); await esperar(300);
  const t = await d.findElements(By.css('#botones-bloques .bloque-titulo'));
  await t[1].click(); await esperar(700);
  await foto('3-anadir');
  if ((await d.findElements(By.css('#menu-archivo'))).length) { await d.findElement(By.css('#menu-archivo > summary')).click(); await esperar(250); await foto('5-archivo'); await d.findElement(By.css('#menu-archivo > summary')).click(); }
  if ((await d.findElements(By.css('#tab-elementos'))).length) { await d.findElement(By.css('#tab-elementos')).click(); await esperar(300); await foto('4-elementos'); }
  if ((await d.findElements(By.css('#menu-archivo'))).length) {
    await d.executeScript(`document.querySelector('#preview [data-id="'+arguments[0]+'"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`, ids.titulo);
    await d.findElement(By.css('#vista-mobile')).click(); await d.findElement(By.css('#insp-tab-estilo')).click(); await esperar(400);
    await foto('6-movil');
    await d.findElement(By.css('#vista-desktop')).click();
    await d.findElement(By.css('#btn-vista-previa')).click(); await esperar(1500);
    await foto('7-vista-previa');
    await d.findElement(By.css('#vp-ojo')).click(); await esperar(300);
    await d.manage().window().setRect({ width: 1000, height: 800 }); await esperar(400);
    await foto('8-ventana-1000');
    await d.manage().window().setRect({ width: 1440, height: 985 });
  }
  await d.executeScript(`localStorage.setItem('editor-landings:pagina', '')`);
  await d.get('about:blank'); await d.get(EDITOR); await d.executeScript('localStorage.clear()'); await d.get(EDITOR); await esperar(600);
  await foto('9-vacia');
} finally { await d.quit(); }
console.log('Listo: ' + DEST);
