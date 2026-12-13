// Historias al hacer scroll (2026-12-04, escenas nuevas elegidas en docs/comparar-escenas.html): animations/historia.js y las
// variantes "apiladas", "fija" y "destapa" del bloque Escena.
// (1) Lógica en Node: el bloque y el validador, el scroll suave automático (y apagable), la guía de IA (sin las escenas viejas,
//     sin "efecto" encima de una historia) y el plan 2 con más o menos pasos.
// (2) Export en un Firefox de prueba, escritorio (1280) y teléfono (390): las tarjetas se pegan escalonadas, la foto fija se pega y
//     cambia con el paso del centro, el destape sigue al scroll, nada desborda; con "reducir movimiento", todo en su sitio.
//     Fotogramas a medio camino en tests/out/historias-*.png para mirarlos.
// Ejecutar: node tests/historias.mjs
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, Origin } from 'selenium-webdriver';
import { createPage, normalizePage } from '../src/core/tree.js';
import { createBlock } from '../src/blocks/index.js';
import { exportHTML } from '../src/export/exporter.js';
import { usaHistoria, paginaUsaHistoria, GRUPOS_ANIM } from '../src/animations/index.js';
import { paginaUsaScrollSuave } from '../src/animations/scrollsuave.js';
import { catalogoHuecos } from '../src/core/guiaia.js';
import { construirPlan2, admiteEfecto } from '../src/core/plan2.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
import { abrirEditor, seleccionarNodo } from '../tools/inventario-inspector.mjs';

let ok = 0;
const t = (nombre, fn) => { fn(); ok++; console.log('OK  ', nombre); };
const VARIANTES = ['apiladas', 'fija', 'destapa'];
const cajaDe = (sec) => sec.children.find((c) => c.animation?.historia);

// ---- (1) Lógica ----
t('las tres variantes: misma lista de pasos (foto primero, texto después) y pasan el validador sin perder nada', () => {
  for (const v of VARIANTES) {
    const sec = createBlock('scene', v);
    const caja = cajaDe(sec);
    assert.ok(usaHistoria(caja), v);
    assert.equal(caja.children.length, 4);
    for (const p of caja.children) { assert.equal(p.children[0].type, 'image', `${v}: foto primero`); assert.equal(p.children[1].type, 'container', `${v}: texto después`); }
    const pag = { ...createPage(), children: [sec] };
    const np = normalizePage(JSON.parse(JSON.stringify(pag)));
    assert.deepEqual(np.children[0], JSON.parse(JSON.stringify(sec)), `${v}: el validador no quita nada`);
  }
});

t('scroll suave: solo con una historia (Automático); smoothScroll false lo apaga y se guarda', () => {
  const sin = { ...createPage(), children: [createBlock('hero', 'claro')] };
  assert.equal(paginaUsaScrollSuave(sin), false);
  const con = { ...createPage(), children: [createBlock('scene', 'apiladas')] };
  assert.ok(paginaUsaHistoria(con) && paginaUsaScrollSuave(con));
  con.content.smoothScroll = false;
  assert.equal(paginaUsaScrollSuave(con), false);
  assert.ok(exportHTML(normalizePage(JSON.parse(JSON.stringify({ ...con, content: { ...con.content, smoothScroll: undefined } })))).includes('new Lenis'), 'automático: sí viaja');
  assert.equal(normalizePage(JSON.parse(JSON.stringify(con))).content.smoothScroll, false, 'false se guarda (antes se descartaba)');
  assert.ok(!exportHTML(normalizePage(JSON.parse(JSON.stringify(con)))).includes('new Lenis'), 'apagado: no viaja Lenis');
});

t('guía de IA: las tres historias sí, las escenas viejas no; sin "efecto" encima de una historia', () => {
  const esc = catalogoHuecos().find((b) => b.bloque === 'scene');
  assert.deepEqual(esc.variantes.map((v) => v.clave), VARIANTES);
  for (const v of VARIANTES) assert.equal(admiteEfecto(createBlock('scene', v)), false, v);
});

t('panel: todos los grupos de animación tienen sitio en el inspector (la historia no salía en ninguna categoría)', () => {
  const ins = readFileSync('src/ui/inspector.js', 'utf8');
  const cats = ins.slice(ins.indexOf('const CATEGORIAS'), ins.indexOf('];', ins.indexOf('const CATEGORIAS')));
  assert.deepEqual(GRUPOS_ANIM.map((g) => g.id).filter((id) => !cats.includes(`'${id}'`)), []);
});

t('plan 2: cinco pasos en "fija" (la lista crece) y "textos" ya no se acepta', () => {
  const pasos = Array.from({ length: 5 }, (_, i) => [null, `0${i + 1}`, `Paso ${i + 1}`, 'Texto del paso.']);
  const r = construirPlan2({ plan: 2, titulo: 'Prueba', secciones: [{ bloque: 'scene', variante: 'fija', valores: ['Cómo trabajamos', 'Del pedido a tu puerta', pasos] }] });
  assert.equal(r.errores.length, 0, JSON.stringify(r.errores));
  const caja = cajaDe(r.nodos[0]);
  assert.equal(caja.children.length, 5);
  assert.equal(caja.children[4].children[1].children[1].content.text, 'Paso 5');
  const viejo = construirPlan2({ plan: 2, titulo: 'X', secciones: [{ bloque: 'scene', variante: 'textos', valores: [] }] });
  assert.ok(viejo.errores.length, 'la escena vieja no está en el plan 2');
});

// ---- (2) Export en Firefox ----
const pag = normalizePage({ ...createPage(), children: [createBlock('hero', 'claro'), ...VARIANTES.map((v) => createBlock('scene', v)), createBlock('footer', 'simple')] });
const html = exportHTML(pag);
mkdirSync('tests/out', { recursive: true });
writeFileSync('tests/out/historias.html', html);
const url = pathToFileURL(resolve('tests/out/historias.html')).href;

async function medir(d) {
  return d.executeAsyncScript(`
    const listo = arguments[arguments.length - 1];
    (async () => {
    const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
    const marco = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const [ap, fi, de] = [...document.querySelectorAll('[data-hs]')];
    const arriba = (e) => e.getBoundingClientRect().top + scrollY;
    const R = { ancho: innerWidth, desborde: document.documentElement.scrollWidth - innerWidth };
    scrollTo(0, arriba(ap) + ap.offsetHeight * 0.55); await marco(); await esperar(80);
    R.apila = [...ap.children].map((c) => Math.round(c.getBoundingClientRect().top));
    const pasos = [...fi.children];
    pasos[2].children[1].scrollIntoView({ block: 'center' }); await esperar(1100);
    R.fija = { rejilla: getComputedStyle(fi).display, on: pasos.findIndex((p) => p.classList.contains('on')),
      opacidad: pasos.map((p) => +getComputedStyle(p.children[0]).opacity),
      fotoArriba: Math.round(pasos[2].children[0].getBoundingClientRect().top) };
    scrollTo(0, arriba(de) + (de.offsetHeight - innerHeight) * 0.5); await marco(); await esperar(80);
    R.destapa = { pantallas: Math.round(de.offsetHeight / innerHeight), clip: [...de.children].map((c) => getComputedStyle(c).clipPath),
      arriba: [...de.children].map((c) => Math.round(c.getBoundingClientRect().top)) };
    listo(R);
    })();`);
}

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().setTimeouts({ script: 15000 });
  // Escritorio
  await d.manage().window().setRect({ width: 1280, height: 860 });
  await d.get(url); await new Promise((r) => setTimeout(r, 600));
  const e = await medir(d);
  assert.equal(e.desborde, 0, 'sin barra horizontal');
  const [a0, a1, a2] = e.apila;
  assert.ok(a1 - a0 === 22 && a2 - a1 === 22, `tarjetas pegadas escalonadas: ${e.apila}`);
  assert.equal(e.fija.rejilla, 'grid'); assert.equal(e.fija.on, 2, 'se enciende el paso del centro');
  assert.deepEqual(e.fija.opacidad, [0, 0, 1, 0], 'solo se ve su foto');
  assert.ok(e.fija.fotoArriba > 0 && e.fija.fotoArriba < 200, `la foto está pegada arriba: ${e.fija.fotoArriba}`);
  assert.equal(e.destapa.pantallas, 4, 'una pantalla por paso');
  assert.deepEqual(e.destapa.clip.slice(1), ['none', 'inset(50% 0px 0px)', 'inset(100% 0px 0px)'], `destape a mitad: ${e.destapa.clip}`);
  assert.ok(e.destapa.arriba.every((x) => x === 0), 'los pasos quedan pegados arriba');
  writeFileSync('tests/out/historias-escritorio-destapa.png', await d.takeScreenshot(), 'base64');
  ok++; console.log('OK   Firefox 1280: se apilan, foto fija con el paso del centro y destape al ritmo del scroll');

  // Dentro de un iframe aislado como la Vista previa (sandbox="allow-scripts", srcdoc): manda el paso del CENTRO, no el que
  // asoma por abajo (con IntersectionObserver + rootMargin fallaba: el navegador ignora el rootMargin ahí; m3nt41, 2026-12-04)
  const b64 = Buffer.from(html).toString('base64');
  writeFileSync('tests/out/historias-marco.html', `<!doctype html><body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:100vw;height:100vh"></iframe><script>document.querySelector('iframe').srcdoc=new TextDecoder().decode(Uint8Array.from(atob("${b64}"),(c)=>c.charCodeAt(0)))</script>`);
  await d.get(pathToFileURL(resolve('tests/out/historias-marco.html')).href); await new Promise((r) => setTimeout(r, 900));
  await d.switchTo().frame(0);
  const enMarco = await d.executeAsyncScript(`const listo = arguments[arguments.length - 1];
    const fi = document.querySelectorAll('[data-hs]')[1]; const pasos = [...fi.children]; const res = [];
    (async () => { for (const k of [1, 2]) { pasos[k].children[1].scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 400));
      res.push(pasos.findIndex((p) => p.classList.contains('on'))); } listo(res); })();`);
  await d.switchTo().defaultContent();
  assert.deepEqual(enMarco, [1, 2], `en el iframe de la Vista previa se enciende el paso del centro: ${enMarco}`);
  ok++; console.log('OK   Vista previa (iframe aislado): la foto fija sigue al paso del centro');

  // Imán (la foto fija nace con él): a medio camino entre dos pasos se asienta; si la rueda corta un asentamiento, sigue vivo;
  // fuera de la historia no tira de la página (m3nt41, 2026-12-04: "en Firefox el imán a veces no funciona")
  await d.get(url); await new Promise((r) => setTimeout(r, 700));
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  const rueda = (dy) => d.actions().scroll(300, 400, 0, dy, Origin.VIEWPORT).perform();
  const centroDe = (k) => d.executeScript(`const tx = document.querySelectorAll('[data-hs]')[1].children[${k}].children[1]; return tx.getBoundingClientRect().top + scrollY + tx.offsetHeight / 2 - innerHeight / 2`);
  const [q1, q2, q3] = [await centroDe(1), await centroDe(2), await centroDe(3)];
  await d.executeScript(`scrollTo(0, ${q1 + (q2 - q1) * 0.45})`); await esperar(300); await rueda(30); await esperar(2500);
  const y1 = await d.executeScript('return scrollY');
  assert.ok(Math.abs(y1 - q1) < 3, `a medio camino se asienta en el paso más cercano: ${y1} (pasos ${q1}, ${q2})`);
  await d.executeScript(`scrollTo(0, ${q2 - 150})`); await esperar(250); await rueda(20); await esperar(330); await rueda(60); await esperar(2500);
  await d.executeScript(`scrollTo(0, ${q3 - 120})`); await esperar(200); await rueda(20); await esperar(2500);
  const y2 = await d.executeScript('return scrollY');
  assert.ok(Math.abs(y2 - q3) < 3, `tras cortar un asentamiento con la rueda, el imán sigue vivo: ${y2} (paso ${q3})`);
  await d.executeScript('scrollTo(0, 200)'); await esperar(200); await rueda(20); await esperar(1500);
  const y3 = await d.executeScript('return scrollY');
  assert.ok(y3 < 400, `lejos de la historia no tira de la página: ${y3}`);
  ok++; console.log('OK   Imán: se asienta a medio camino, sobrevive a la rueda y no secuestra el resto de la página');

  // Teléfono
  await d.manage().window().setRect({ width: 390, height: 844 });
  await d.get(url); await new Promise((r) => setTimeout(r, 600));
  const m = await d.executeScript('return [innerWidth, document.documentElement.scrollWidth]');
  const tm = await medir(d);
  assert.equal(tm.desborde, 0, `sin barra horizontal en el teléfono (${m})`);
  assert.equal(tm.fija.rejilla, 'flex', 'foto fija: en el teléfono, uno bajo otro');
  assert.ok(tm.fija.opacidad.every((o) => o === 1), 'y todas las fotos se ven');
  assert.equal(tm.destapa.clip[2], 'inset(50% 0px 0px)');
  writeFileSync('tests/out/historias-movil-destapa.png', await d.takeScreenshot(), 'base64');
  ok++; console.log('OK   Firefox 390: sin desbordes, foto fija uno bajo otro, destape igual');
} finally { await d.quit(); }

// Reducir movimiento: las tres historias quedan en el flujo normal con todo visible.
const o = opcionesFirefox();
o.setPreference('ui.prefersReducedMotion', 1);
const d2 = await new Builder().forBrowser('firefox').setFirefoxOptions(o).build();
try {
  await d2.manage().window().setRect({ width: 1280, height: 860 });
  await d2.get(url); await new Promise((r) => setTimeout(r, 600));
  const r = await d2.executeScript(`return [...document.querySelectorAll('[data-hs]')].map((historia) =>
    [...historia.children].every((paso) => {
      const foto = getComputedStyle(paso.children[0]), texto = getComputedStyle(paso.children[1]);
      return getComputedStyle(paso).position !== 'sticky' && getComputedStyle(paso).clipPath === 'none'
        && foto.position !== 'sticky' && foto.opacity === '1' && texto.opacity === '1';
    }))`);
  assert.deepEqual(r, [true, true, true], 'los pasos, fotos y textos de todas las historias quedan visibles');
  ok++; console.log('OK   Reducir movimiento: las tres historias se ven enteras, paso tras paso');
} finally { await d2.quit(); }

// En el editor (Esencial): al seleccionar la caja «Historia», la pestaña Animación enseña el grupo con su imán
const d3 = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  const pe = normalizePage({ ...createPage(), children: [createBlock('scene', 'fija')] });
  await abrirEditor(d3, pe);
  await seleccionarNodo(d3, pe, cajaDe(pe.children[0]));
  await d3.executeScript(`document.querySelector('#inspector [data-tab="movimiento"]').click()`); await new Promise((r) => setTimeout(r, 200));
  const r = await d3.executeScript(`const g = document.querySelector('#inspector section.anim[data-grupo="historia"]');
    return g && { visible: g.getClientRects().length > 0, on: g.classList.contains('on'), iman: g.querySelector('[data-a="historia.iman"]')?.value, efecto: g.querySelector('[data-a="historia.effect"]')?.value }`);
  assert.deepEqual(r, { visible: true, on: true, iman: 'si', efecto: 'fija' }, JSON.stringify(r));
  ok++; console.log('OK   Editor (Esencial): la caja «Historia» enseña su grupo, con el efecto y el imán');
} finally { await d3.quit(); }

console.log(`\n${ok} comprobaciones OK`);
