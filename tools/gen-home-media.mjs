// Genera los vídeos y capturas de la página de inicio (public/home/): la landing de muestra «Barva» (docs/demo-cafe.json)
// exportada y grabada en Firefox real, CUADRO A CUADRO y a doble resolución, para que se vean nítidos (nada de GIF).
//   node tools/gen-home-media.mjs            (todos)     ·   node tools/gen-home-media.mjs historia movil   (solo esos)
// Necesita ffmpeg en el PATH. Las fotos son de Unsplash: hace falta internet.
// El tiempo lo lleva este script: en cada cuadro pausa las animaciones y las avanza 1/FPS s (como tools/gen-gif-readme.mjs),
// así el vídeo sale fluido aunque cada captura tarde lo que tarde. Para cambiar un recorrido, edita CLIPS.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Builder } from 'selenium-webdriver';
import { opcionesFirefox } from './lib-tests.mjs';
import { normalizePage } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';

const FPS = 30;
// Calidad: 1600 px de ancho y crf 28 se ven nítidos (la home los muestra a ~800 px) y pesan ~4 MB el más largo; a 1920/21 eran 10 MB.
const SALIDA = resolve('public/home');
// Posiciones: un número (px de scroll), o [texto de un título, desplazamiento] = donde empieza la sección de ese título.
// 'fin' = abajo del todo. Pasos: [segundos, hasta] (con aceleración y frenado; repetir el mismo = quieto) o { clic: n }
// (pulsa la pestaña n de la sección de pestañas) o { poster: true } (este cuadro es la imagen de espera del vídeo).
const CLIPS = {
  recorrido: { ancho: 1280, alto: 800, escala: 1600, pasos: [
    [2.6, 0], { poster: true }, [0.6, 0],
    [1.3, ['Café y desayunos todo el día', 0]], [1.0, ['Café y desayunos todo el día', 0]],
    [1.0, ['Así trabajamos el café', 0]], [3.6, ['Así trabajamos el café', 'finSeccion']],
    [1.1, ['Barva, tueste medio', 0]], [1.2, ['Barva, tueste medio', 0]],
    [1.1, ['Un día en la barra', 0]], [1.0, ['Un día en la barra', 0]],
    [1.6, 'fin'], [1.4, 'fin'],
  ] },
  historia: { ancho: 1280, alto: 800, escala: 1600, pasos: [
    [0.01, ['Así trabajamos el café', 0]], [0.8, ['Así trabajamos el café', 0]], { poster: true },
    [1.3, ['Así trabajamos el café', 0.25]], [0.5, ['Así trabajamos el café', 0.25]],
    [1.3, ['Así trabajamos el café', 0.5]], [0.5, ['Así trabajamos el café', 0.5]],
    [1.3, ['Así trabajamos el café', 0.75]], [0.5, ['Así trabajamos el café', 0.75]],
    [1.3, ['Así trabajamos el café', 'finSeccion']], [1.0, ['Así trabajamos el café', 'finSeccion']],
  ] },
  pestanas: { ancho: 1280, alto: 800, escala: 1600, pasos: [
    [0.01, ['Cómo lo preparamos', -40]], [1.0, ['Cómo lo preparamos', -40]], { poster: true },
    { clic: 1 }, [1.8, ['Cómo lo preparamos', -40]],
    { clic: 2 }, [1.8, ['Cómo lo preparamos', -40]],
    { clic: 0 }, [1.6, ['Cómo lo preparamos', -40]],
  ] },
  movil: { ancho: 390, alto: 844, escala: 780, pasos: [
    [2.4, 0], { poster: true }, [0.5, 0],
    [1.4, ['Café y desayunos todo el día', 0]], [0.8, ['Café y desayunos todo el día', 0]],
    [1.2, ['Así trabajamos el café', 0]], [3.2, ['Así trabajamos el café', 'finSeccion']],
    [1.2, ['Barva, tueste medio', 0]], [1.2, ['Barva, tueste medio', 0]],
    [1.2, ['Cómo lo preparamos', 0]], [1.2, ['Cómo lo preparamos', 0]],
  ] },
};

const pedidos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const html = exportHTML(normalizePage(JSON.parse(readFileSync(resolve('docs/demo-cafe.json'), 'utf8')).page));
mkdirSync(SALIDA, { recursive: true });
// la página exportada tal cual: la home la enlaza («ver la página del café»), es la prueba de que funciona de verdad
writeFileSync(join(SALIDA, 'barva.html'), html);

for (const [nombre, clip] of Object.entries(CLIPS)) {
  if (pedidos.length && !pedidos.includes(nombre)) continue;
  const dir = mkdtempSync(join(tmpdir(), `home-${nombre}-`));
  const archivo = join(dir, 'barva.html');
  writeFileSync(archivo, html);
  const d = await new Builder().forBrowser('firefox')
    .setFirefoxOptions(opcionesFirefox().setPreference('layout.css.devPixelsPerPx', '2.0')).build();
  let n = 0, poster = 0;
  try {
    await d.manage().window().setRect({ width: clip.ancho, height: clip.alto });
    const [dw, dh] = await d.executeScript('return [outerWidth - innerWidth, outerHeight - innerHeight]');
    await d.manage().window().setRect({ width: clip.ancho + dw, height: clip.alto + dh });
    await d.get(pathToFileURL(archivo).href);
    // todas las fotos cargadas antes del primer cuadro (las perezosas también); tope de 20 s
    await d.executeAsyncScript(`const listo = arguments[0]; const ims = [...document.images]; ims.forEach((i) => { i.loading = 'eager'; });
      Promise.race([new Promise((r) => setTimeout(r, 20000)), Promise.all(ims.map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })))]).then(() => setTimeout(listo, 500));`);
    // posición en px de cada destino
    const donde = async (h) => (typeof h === 'number' ? h : d.executeScript(`const [h, vh] = [arguments[0], innerHeight];
      const fin = document.documentElement.scrollHeight - vh;
      if (h === 'fin') return fin;
      const t = [...document.querySelectorAll('h1,h2')].find((e) => e.textContent.trim().startsWith(h[0]));
      const s = t.closest('section,header,footer') || t; const top = s.getBoundingClientRect().top + scrollY;
      const rec = s.offsetHeight - vh; // lo que se puede bajar dentro de la sección (las historias son altas)
      const y = h[1] === 'finSeccion' ? top + rec : (h[1] > 0 && h[1] < 1 ? top + rec * h[1] : top + h[1]);
      return Math.max(0, Math.min(fin, Math.round(y)));`, h));

    let desde = 0;
    for (const paso of clip.pasos) {
      if (paso.poster) { poster = n - 1; continue; }
      if ('clic' in paso) {
        await d.executeScript(`const s = [...document.querySelectorAll('[role=tab]')][arguments[0]]; s && s.click();`, paso.clic);
        continue;
      }
      const [segundos, h] = paso;
      const hasta = await donde(h);
      const cuadros = Math.max(1, Math.round(segundos * FPS));
      for (let i = 1; i <= cuadros; i++) {
        const p = i / cuadros;
        const suave = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
        await d.executeAsyncScript(`
          const [y, dt, listo] = arguments;
          scrollTo({ top: y, behavior: 'instant' });
          requestAnimationFrame(() => requestAnimationFrame(() => {
            window.__vistas ??= new WeakSet();
            for (const a of document.getAnimations()) {
              if (a.timeline !== document.timeline) continue; // las ligadas al scroll las mueve el propio scroll
              if (!window.__vistas.has(a)) { window.__vistas.add(a); a.pause(); a.currentTime = 0; continue; }
              if (a.playState === 'finished') continue;
              const fin = a.effect.getComputedTiming().endTime;
              const t = a.currentTime + dt;
              if (t >= fin) a.finish(); else a.currentTime = t;
            }
            requestAnimationFrame(() => listo());
          }));`, Math.round(desde + (hasta - desde) * suave), 1000 / FPS);
        writeFileSync(join(dir, `f${String(n++).padStart(4, '0')}.png`), await d.takeScreenshot(), 'base64');
      }
      desde = hasta;
    }
  } finally { await d.quit(); }

  // vídeo H.264 (lo reproducen Firefox, Chrome y Safari), sin audio, con el índice al principio para que arranque ya
  const mp4 = join(SALIDA, `${nombre}.mp4`);
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(FPS), '-i', join(dir, 'f%04d.png'),
    '-vf', `scale=${clip.escala}:-2:flags=lanczos`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', '-an', mp4], { encoding: 'utf8' });
  if (r.status !== 0) { console.error(r.error?.message ?? r.stderr); process.exit(1); }
  // imagen de espera (la que se ve antes de que arranque el vídeo, o si el navegador no lo reproduce)
  const jpg = join(SALIDA, `${nombre}.jpg`);
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', join(dir, `f${String(Math.max(0, poster)).padStart(4, '0')}.png`),
    '-vf', `scale=${clip.escala}:-2:flags=lanczos`, '-q:v', '3', jpg]);
  console.log(`public/home/${nombre}.mp4: ${n} cuadros, ${(n / FPS).toFixed(1)} s, ${(statSync(mp4).size / 1048576).toFixed(2)} MB`);
  if (process.argv.includes('--dejar-cuadros')) console.log('  cuadros en ' + dir); else rmSync(dir, { recursive: true, force: true });
}
