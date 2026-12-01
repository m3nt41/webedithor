// Superponer (core/apilar.js): mide dónde queda cada cosa en el lienzo y en el export, en escritorio y móvil, y prueba el panel.
// Ejecutar: npm run build && node tests/apilar.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Builder, Key } from 'selenium-webdriver';
import { createNode as n, walk, normalizePage } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { cssApilar } from '../src/core/apilar.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';

// ---- Lógica ----
const hijo = (name, styles = {}, mobile = {}) => n('container', { name, styles: { width: '100px', height: '60px', background: '#c00', ...styles }, mobile });
const pagina = (styles, mobile = {}, hijos = [hijo('A'), hijo('B', { alignSelf: 'center', justifySelf: 'center' }), hijo('C', { alignSelf: 'end', justifySelf: 'end' })]) => {
  const p = n('page', { name: 'P', content: { title: 'T' } });
  p.children.push(n('section', { name: 'S', styles: { padding: '20px', ...styles }, mobile, children: hijos }));
  return p;
};
igual(cssApilar('.x', n('section', { styles: { apilar: 'no' } })), { base: [], movil: [] }, 'sin apilar no genera nada');
v(!/grid-area/.test(exportHTML(pagina({}))), 'el export de una página sin apilar no cambia');
for (const [que, f] of [['marquesina', (s) => { s.type = 'container'; s.content.marquesina = {}; }], ['escena', (s) => { s.animation = { scene: { steps: '3' } }; }], ['menú móvil', (s) => { s.content.menuMovil = true; }]]) {
  const s = n('section', { styles: { apilar: 'si' } }); f(s); igual(cssApilar('.x', s).base, [], `una ${que} no se apila`);
}
{ const q = normalizePage(JSON.parse(JSON.stringify(pagina({ apilar: 'zzz' }, { apilar: 'no' })))); igual([q.children[0].styles.base.apilar, q.children[0].styles.mobile.apilar], [undefined, 'no'], 'se valida al abrir'); }

const dir = mkdtempSync(join(tmpdir(), 'apilar-'));
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
const MEDIR = `const s=arguments[0],b=s.getBoundingClientRect(),c=getComputedStyle(s),x0=b.left+parseFloat(c.paddingLeft),y0=b.top+parseFloat(c.paddingTop),x1=b.right-parseFloat(c.paddingRight),y1=b.bottom-parseFloat(c.paddingBottom);
  const H=(v,a,z)=>Math.abs(v-a)<=1?0:Math.abs(v-z)<=1?2:Math.abs(v-(a+z)/2)<=1?1:'?';
  return [...s.children].map(e=>{const r=e.getBoundingClientRect();return [H(r.top,y0,y1-r.height),H(r.left,x0,x1-r.width)].join('')});`;
try {
  // ---- Export ----
  const enExport = async (p, ancho) => {
    const f = join(dir, 'x.html'); writeFileSync(f, exportHTML(p)); await d.get(pathToFileURL(f).href);
    // el ancho de teléfono se mide dentro de un iframe (Firefox no estrecha tanto la ventana)
    await d.executeScript(`document.body.innerHTML='';const i=document.createElement('iframe');i.style.cssText='border:0;width:${ancho}px;height:700px';i.src=location.href;document.body.append(i);return new Promise(r=>i.onload=r)`);
    await d.switchTo().frame(0);
    const r = await d.executeScript(MEDIR.replace('arguments[0]', "document.querySelector('section')"));
    await d.switchTo().defaultContent();
    return r;
  };
  await d.manage().window().setRect({ width: 1300, height: 900 });
  const alto = { minHeight: '400px' };
  igual(await enExport(pagina({ apilar: 'si', ...alto }), 1000), ['00', '11', '22'], 'export: arriba-izquierda, centro y abajo-derecha');
  igual(await enExport(pagina({ apilar: 'si', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '30px', ...alto }), 1000), ['00', '11', '22'], 'export: pisa el flex que tuviera');
  igual(await enExport(pagina({ apilar: 'si', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', ...alto }), 1000), ['00', '11', '22'], 'export: pisa las columnas que tuviera');
  igual(await enExport(pagina({ apilar: 'si', ...alto }, { display: 'flex' }), 390), ['00', '11', '22'], 'móvil: sigue apilado aunque tenga otro display guardado');
  igual((await enExport(pagina({ apilar: 'si', display: 'flex', flexDirection: 'column', gap: '10px' }, { apilar: 'no' }, [hijo('A'), hijo('B'), hijo('C')]), 390)).map((x) => x[1]), ['0', '0', '0'], 'móvil sin apilar: vuelve a su columna');
  {
    const p = pagina({ apilar: 'si', display: 'flex', flexDirection: 'column', gap: '10px' }, { apilar: 'no' }, [hijo('A'), hijo('B'), hijo('C')]);
    const f = join(dir, 'y.html'); writeFileSync(f, exportHTML(p)); await d.get(pathToFileURL(f).href);
    const ys = async (ancho) => { await d.executeScript(`document.body.innerHTML='<iframe style="border:0;width:${ancho}px;height:700px"></iframe>';const i=document.body.firstChild;i.src=location.href;return new Promise(r=>i.onload=r)`); await d.switchTo().frame(0); const r = await d.executeScript(`return [...document.querySelector('section').children].map(e=>Math.round(e.getBoundingClientRect().top))`); await d.switchTo().defaultContent(); return r; };
    igual(await ys(390), [20, 90, 160], 'móvil sin apilar: uno bajo otro con su separación');
    await d.get(pathToFileURL(f).href); igual(await ys(1000), [20, 20, 20], 'y en escritorio, apilados');
  }
  igual(await enExport(pagina({}, { apilar: 'si', minHeight: '300px' }), 390), ['00', '11', '22'], 'solo móvil apilado');
  igual((await enExport(pagina({ apilar: 'si', ...alto }, {}, [hijo('A'), hijo('B', { gridArea: '2 / 1' })]), 1000))[1][0] !== '0', true, 'un hijo con su propia celda la conserva');

  // ---- Panel ----
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const p = pagina({ display: 'flex', flexDirection: 'column', gap: '10px', minHeight: '400px' }, {}, [hijo('A'), n('heading', { name: 'T', content: { text: 'Hola', level: 2 }, styles: { margin: '0 auto 10px' } }), hijo('C')]);
  const ids = {}; walk(p, (x) => { ids[x.name] = x.id; });
  await d.manage().window().setRect({ width: 1500, height: 950 });
  await d.get(url);
  await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo');localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(p));
  await d.get(url); await esperar(900);
  const guardada = async () => { await esperar(500); return JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)); };
  const nodo = async (nombre) => { let r; walk(await guardada(), (x) => { if (x.name === nombre) r = x; }); return r; };
  const sel = async (nombre) => { await d.executeScript(`document.querySelector('#preview [data-id="${ids[nombre]}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(300); };
  const disp = async (val) => { await d.executeScript(`const s=document.querySelector('#inspector [data-s="display"]');s.value='${val}';s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))`); await esperar(400); };
  const verDisp = () => d.executeScript(`return document.querySelector('#inspector [data-s="display"]').value`);
  const punto = async (f, c) => { await d.executeScript(`document.querySelector('#inspector [data-punto="${f},${c}"]').click()`); await esperar(350); };
  const puntoOn = () => d.executeScript(`return document.querySelector('#inspector .puntos .on')?.dataset.punto`);
  const lienzo = () => d.executeScript(MEDIR.replace('arguments[0]', `document.querySelector('#preview [data-id="${ids.S}"]')`));
  const deshacer = async () => { await d.executeScript('document.activeElement.blur()'); await d.actions({ async: true }).keyDown(Key.CONTROL).sendKeys('z').keyUp(Key.CONTROL).perform(); await esperar(500); };

  await sel('A'); v(await d.executeScript(`return !document.querySelector('#inspector [data-puntos]')`), 'sin superponer no hay 9 puntos');
  await sel('S'); await disp('apilar');
  { const s = (await nodo('S')).styles.base; igual([s.apilar, s.display, s.gap], ['si', 'flex', '10px'], 'Superpuestos se guarda y conserva lo que había'); }
  igual([await verDisp(), await d.executeScript(`return !!document.querySelector('#inspector [data-s="flexDirection"], #inspector [data-s="gap"]')`)], ['apilar', false], 'el panel lo muestra y esconde lo que no se usa');
  await sel('A'); igual(await puntoOn(), '0,0', 'un hijo nace arriba a la izquierda');
  await punto(2, 1); igual((await lienzo())[0], '21', 'punto abajo-centro: el lienzo lo mueve');
  igual([(await nodo('A')).styles.base.alignSelf, (await nodo('A')).styles.base.justifySelf, await puntoOn()], ['end', 'center', '2,1'], 'y se guarda');
  await deshacer(); igual((await lienzo())[0], '00', 'un Ctrl+Z lo devuelve');
  await sel('T'); await punto(0, 2); igual((await lienzo())[1], '02', 'un título con margen automático también va a su punto');
  igual((await nodo('T')).styles.base.margin, '0 0px 10px', 'y solo pierde el margen automático');
  // los nueve
  await sel('C'); const res = [];
  for (const f of [0, 1, 2]) for (const c of [0, 1, 2]) { await punto(f, c); res.push((await lienzo())[2]); }
  igual(res, ['00', '01', '02', '10', '11', '12', '20', '21', '22'], 'los nueve puntos');
  // capas
  const orden = async () => (await nodo('S')).children.map((x) => x.name).join('');
  const capa = async (z) => { await d.executeScript(`document.querySelector('#inspector [data-capa-z="${z}"]').click()`); await esperar(350); };
  await sel('A'); await capa(1); igual(await orden(), 'TAC', 'Al frente sube una capa');
  await capa(1); await capa(1); igual(await orden(), 'TCA', 'y en lo más alto se queda');
  await capa(-1); igual(await orden(), 'TAC', 'Al fondo baja una capa');
  // móvil
  await sel('S');
  const antes = JSON.stringify((await nodo('S')).styles.base);
  await d.executeScript(`document.querySelector('#vista-mobile').click()`); await esperar(500);
  igual(await verDisp(), '', 'móvil: igual que escritorio');
  await disp('flex'); { const s = (await nodo('S')).styles; igual([s.mobile.apilar, s.mobile.display, JSON.stringify(s.base)], ['no', 'flex', antes], 'móvil: se puede dejar de superponer sin tocar el escritorio'); }
  igual(await d.executeScript(`return getComputedStyle(document.querySelector('#preview [data-id="${ids.S}"]')).display`), 'flex', 'móvil: el lienzo lo muestra en columna');
  await disp(''); igual((await nodo('S')).styles.mobile, {}, 'móvil: vuelve a igual que escritorio');
  await sel('A'); await punto(1, 1); { const s = (await nodo('A')).styles; v(s.mobile.alignSelf === 'center' && s.base.alignSelf !== 'center', 'móvil: el punto se guarda aparte'); }
  await d.executeScript(`document.querySelector('#vista-desktop, #vista-escritorio')?.click()`); await esperar(400);
  await sel('S'); await disp('flex'); { const s = (await nodo('S')).styles.base; igual([s.apilar, s.display], [undefined, 'flex'], 'quitarlo vuelve a Fila o columna'); }
} finally { await d.quit(); rmSync(dir, { recursive: true, force: true }); }
console.log(`\n${ok} comprobaciones OK`);
