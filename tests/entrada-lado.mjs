// Entrada "desde el lado" (2026-12-04, hoja de ruta paso 2, entrada C): Recorrido "Todo su ancho" + curva "Deslizar"
// en Al aparecer y en Cascada. Lógica en Node y, después, el export en un Firefox de prueba: posición mientras espera,
// sin barra de scroll horizontal, fotogramas a medio camino (se guardan en tests/out/entrada-lado-*.png para mirarlos).
// Ejecutar: node tests/entrada-lado.mjs
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder } from 'selenium-webdriver';
import { createPage, createNode, normalizePage } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { GRUPOS_ANIM } from '../src/animations/index.js';
import { duraMovimiento, curvaFundido, entraDeLado } from '../src/animations/base.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
import { columnas, trenFila, MOVIL_MAX } from '../src/animations/tren.js';
import { BREAKPOINT_MOVIL } from '../src/export/exporter.js';

let ok = 0;
const t = (nombre, fn) => { fn(); ok++; console.log('OK  ', nombre); };
const DESLIZA = { recorrido: 'ancho', ease: 'deslizar', duration: 1.2 };

function paginaPrueba() {
  const sec = createNode('section', { styles: { padding: '80px 24px', display: 'flex', flexDirection: 'column', gap: '24px', background: '#f4efe6' } });
  const caja = createNode('container', { name: 'Caja', styles: { background: '#b4471f', padding: '40px', width: '320px', height: '160px' } });
  caja.animation = { appear: { effect: 'left', ...DESLIZA } };
  const der = createNode('container', { name: 'Derecha', styles: { background: '#1f1a14', height: '120px', width: '280px', alignSelf: 'flex-end' } });
  der.animation = { appear: { effect: 'right', ...DESLIZA } };
  const tit = createNode('heading', { name: 'Título', content: { text: 'Título que solo se funde' } });
  tit.animation = { appear: { effect: 'right', ...DESLIZA } };
  const fila = createNode('container', { name: 'Fila', styles: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '16px' } });
  fila.children = [1, 2, 3].map((i) => createNode('container', { name: `T${i}`, styles: { background: '#d9c9a8', height: '180px' } }));
  fila.children.push(createNode('text', { name: 'Texto', content: { text: 'Párrafo de la cascada: solo se funde.' } }));
  fila.animation = { stagger: { effect: 'left', ...DESLIZA, step: 0.12 } };
  sec.children = [caja, der, tit, fila];
  const alta = createNode('section', { styles: { height: '120vh', background: '#fff' } });
  return normalizePage({ ...createPage(), children: [alta, sec, createNode('section', { styles: { height: '100vh' } })] });
}

// ---- Lógica ----
t('normalizar: "recorrido" se guarda si es válido y se borra si es raro', () => {
  const p = paginaPrueba();
  assert.equal(p.children[1].children[0].animation.appear.recorrido, 'ancho');
  const raro = createNode('container'); raro.animation = { appear: { effect: 'left', recorrido: 'mucho' } };
  assert.ok(!('recorrido' in normalizePage({ ...createPage(), children: [createNode('section', { children: [raro] })] }).children[0].children[0].animation.appear));
});

t('Deslizar: movimiento 0,9 de la duración y fundido con su curva; las demás curvas no cambian', () => {
  assert.equal(duraMovimiento(1.2, { ease: 'deslizar' }), 1.08);
  assert.equal(duraMovimiento(0.8, { ease: 'suave' }), 0.4);
  assert.equal(curvaFundido({ ease: 'deslizar' }), 'cubic-bezier(.33,1,.68,1)');
  assert.equal(curvaFundido({ ease: 'suave' }), 'linear');
});

t('campos: Recorrido solo desde un lado y nunca en un título o párrafo; con "Todo su ancho" se esconde Distancia', () => {
  const ap = GRUPOS_ANIM.find((g) => g.id === 'appear');
  const rec = ap.campos.find((f) => f.key === 'recorrido');
  const dist = ap.campos.find((f) => f.key === 'distance');
  const caja = createNode('container'), tit = createNode('heading');
  assert.ok(rec.cuando({}, 'left', caja) && rec.cuando({}, 'right', caja));
  assert.ok(!rec.cuando({}, 'up', caja) && !rec.cuando({}, 'fade', caja));
  assert.ok(!rec.cuando({}, 'left', tit), 'título suelto: no se ofrece');
  assert.ok(dist.cuando({}, 'left') && !dist.cuando({ recorrido: 'ancho' }, 'left') && dist.cuando({ recorrido: 'ancho' }, 'up'));
  assert.ok(!GRUPOS_ANIM.find((g) => g.id === 'text').campos.some((f) => f.key === 'recorrido'), 'la animación de texto no lo tiene');
});

t('en tren: columnas de la caja, turno fila por fila y el corte de móvil igual al del exportador', () => {
  assert.equal(MOVIL_MAX, BREAKPOINT_MOVIL);
  assert.equal(columnas({ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }), 3);
  assert.equal(columnas({ display: 'grid', gridTemplateColumns: '1fr minmax(0, 2fr) 200px' }), 3);
  assert.equal(columnas({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }), null);
  assert.equal(columnas({ display: 'flex' }), Infinity);
  assert.equal(columnas({ display: 'flex', flexDirection: 'column' }), 1);
  assert.equal(columnas({}), 1);
  // 3 columnas, 5 hijos: fila 1 = 2,1,0 · fila 2 = 4,3
  assert.deepEqual([0, 1, 2, 3, 4].map((k) => trenFila(k, 3, 5)), [2, 1, 0, 4, 3]);
  assert.deepEqual([0, 1, 2].map((k) => trenFila(k, Infinity, 3)), [2, 1, 0]);
  assert.deepEqual([0, 1, 2].map((k) => trenFila(k, null, 3)), [2, 1, 0], 'sin saber las columnas: una sola fila');
});

t('cascada desde la izquierda: en tren por defecto, "pagina" lo deja como antes, la derecha no cambia y en el teléfono con sus columnas', () => {
  const fila = (anim, mobile = {}) => {
    const f = createNode('container', { styles: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)' }, mobile, children: [1, 2, 3].map(() => createNode('container')) });
    f.animation = { stagger: { effect: 'left', recorrido: 'ancho', ...anim } };
    return exportHTML(normalizePage({ ...createPage(), children: [createNode('section', { children: [f] })] }));
  };
  const retrasos = (h) => [...h.matchAll(/:nth-child\((\d)\)\{--ad[^}]*?calc\(0s \+ (\d)\*0\.12s\)/g)].map((m) => +m[2]);
  assert.deepEqual(retrasos(fila({})), [2, 1, 0], 'en tren: sale primero la de la derecha');
  assert.deepEqual(retrasos(fila({ orden: 'pagina' })), [0, 1, 2]);
  assert.deepEqual(retrasos(fila({ effect: 'right' })), [0, 1, 2], 'desde la derecha el orden de la página ya es en tren');
  assert.ok(!fila({}).includes('max-width:768px){.'), 'sin cambio de columnas en móvil, sin reglas de móvil');
  const m = fila({}, { gridTemplateColumns: '1fr' });
  assert.match(m, /@media \(max-width:768px\)\{[^}]*:nth-child\(1\)\{animation-delay:calc\(0s \+ 0\*0\.12s\),calc\(0s \+ 0\*0\.12s\)\}/, 'en el teléfono (1 columna): de arriba abajo');
});

const html = exportHTML(paginaPrueba());
t('export: 100 %, el que espera solo con fundido, texto sin movimiento y la sección recorta en horizontal', () => {
  assert.match(html, /--ad:100%;will-change:translate,opacity;animation:a-fade 1\.2s cubic-bezier\(\.33,1,\.68,1\) 0s backwards paused\}/);
  assert.match(html, /\.in\{animation:a-left 1\.08s cubic-bezier\(\.25,\.8,\.25,1\)/);
  assert.equal((html.match(/overflow-x:clip/g) || []).length, 1, 'solo la sección que lo usa');
  // capa preparada: en la caja y en los 3 hijos-caja de la cascada; nunca en el título ni en el párrafo (solo se funden)
  assert.equal((html.match(/will-change:translate,opacity/g) || []).length, 5);
  assert.match(html, /:nth-child\(4\)\{--ad:100%;--ar:-90deg;animation:a-fade/);
  const p = paginaPrueba();
  assert.ok(entraDeLado(p.children[1].children[0]) && !entraDeLado(p.children[1].children[2]), 'el título no cuenta');
  // sin "Todo su ancho" el export de siempre no cambia
  const viejo = paginaPrueba(); delete viejo.children[1].children[0].animation.appear.recorrido;
  viejo.children[1].children[0].animation.appear.ease = 'suave';
  assert.match(exportHTML(viejo), /--ad:40px;--ar:-90deg;animation:a-left 0\.6s cubic-bezier\(\.22,1,\.36,1\) 0s backwards paused,a-fade 1\.2s linear/);
});

// ---- Firefox ----
mkdirSync('tests/out', { recursive: true });
const archivo = resolve('tests/out/entrada-lado.html');
writeFileSync(archivo, html);
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1280, height: 900 });
  await d.get(pathToFileURL(archivo).href);
  const caja = '.n0 > section:nth-of-type(2) > :nth-child(1)';
  // mientras espera (fuera de pantalla): en su sitio, invisible, y ninguna barra de scroll horizontal
  const espera = await d.executeScript(`const s=document.querySelectorAll('section')[1]; const c=s.children[0], r=s.children[1];
    return [Math.round(c.getBoundingClientRect().left), getComputedStyle(c).opacity, getComputedStyle(c).translate, document.documentElement.scrollWidth<=document.documentElement.clientWidth, c.classList.contains('in')]`);
  assert.equal(espera[0], 24, 'mientras espera no está desplazada (el detector la ve)');
  assert.equal(espera[1], '0'); assert.equal(espera[4], false);
  ok++; console.log('OK   Firefox: mientras espera está en su sitio e invisible');
  // entra en pantalla: se pausa todo a medio camino y se guardan fotogramas
  await d.executeScript("document.querySelectorAll('section')[1].scrollIntoView({block:'start'})");
  await d.wait(async () => d.executeScript("return document.querySelectorAll('section')[1].children[0].classList.contains('in')"), 3000);
  for (const [nombre, ms] of [['a', 150], ['b', 400], ['c', 700], ['d', 1500]]) {
    const r = await d.executeScript(`document.getAnimations().forEach(a=>{a.pause();a.currentTime=${ms}});
      const s=document.querySelectorAll('section')[1]; const c=s.children[0], tt=s.children[2], f=s.children[3];
      return {cajaX:Math.round(c.getBoundingClientRect().left), tituloT:getComputedStyle(tt).translate, hijoX:Math.round(f.children[0].getBoundingClientRect().left),
        pisan:Math.max(...[0,1].map(i=>Math.round(f.children[i].getBoundingClientRect().right-f.children[i+1].getBoundingClientRect().left))), textoT:getComputedStyle(f.children[3]).translate,
        sinBarra:document.documentElement.scrollWidth<=document.documentElement.clientWidth,
        raros:document.getAnimations().flatMap(a=>a.effect.getKeyframes()).filter(k=>'scale' in k||'rotate' in k||'transform' in k).length}`);
    console.log(`     ${ms} ms:`, JSON.stringify(r));
    assert.equal(r.tituloT, 'none', 'el título no se mueve'); assert.equal(r.textoT, 'none', 'el párrafo de la cascada no se mueve');
    assert.ok(r.sinBarra, 'sin barra de scroll horizontal'); assert.equal(r.raros, 0, 'nada escala ni gira');
    if (ms === 150) assert.ok(r.cajaX < 24 - 100, 'a 150 ms la caja aún viene de lejos');
    if (ms === 1500) assert.equal(r.cajaX, 24, 'al final, en su sitio');
    assert.ok(r.pisan <= 0, `en tren, las tarjetas de la fila no se pisan (${r.pisan} px)`);
    writeFileSync(`tests/out/entrada-lado-${nombre}-${ms}ms.png`, await d.takeScreenshot(), 'base64');
  }
  ok++; console.log('OK   Firefox: fotogramas a medio camino (tests/out/entrada-lado-*.png)');
} finally { await d.quit(); }
console.log(`\n${ok} comprobaciones OK`);
