// Galería con filtro (animations/filtro.js + motor viaje.js): export, Firefox real (viaje suave, interrumpir, teclado,
// sin JS, reducir movimiento, teléfono), inspector y lienzo.
// Ejecutar: npm run build && node tests/filtro.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Builder, Key } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { normalizarAnimacion } from '../src/animations/normalizar.js';
import { SCRIPT_FILTRO, categorias } from '../src/animations/filtro.js';
import { efectosParaNodo } from '../src/animations/copiar.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';

const F = (x = {}) => ({ effect: 'fundido', vel: 'medio', rebote: 'suave', ...x });
// [nombre, categorías]: A y D son Web; B, D y F Logos; C y E Fotos
const OBRAS = [['A', 'Web'], ['B', 'Logos'], ['C', 'Fotos'], ['D', 'web, Logos'], ['E', 'Fotos'], ['F', 'Logos']];
const tarjeta = ([nombre, cats]) => Object.assign(n('container', { name: nombre, styles: { minHeight: '120px', background: '#24a', color: '#fff', padding: '10px' }, children: [n('text', { name: `T${nombre}`, content: { text: nombre } })] }), { animation: cats ? { filtroitem: { cats } } : null });
const pagina = (f, { obras = OBRAS, mas = {}, content = {} } = {}) => {
  const p = n('page', { name: 'P', content: { title: 'T', ...content } });
  p.children.push(n('section', { name: 'S', styles: { display: 'flex', flexDirection: 'column', padding: '40px' }, children: [
    Object.assign(n('container', { name: 'G', styles: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', ...mas }, mobile: { gridTemplateColumns: '1fr 1fr' }, children: obras.map(tarjeta) }), { animation: f ? { filtro: f } : null }),
    n('text', { name: 'Debajo', content: { text: 'debajo' }, styles: { margin: '0' } })] }));
  return p;
};

// ---- Export ----
const html = exportHTML(pagina(F()));
v(html.includes('data-fl="fundido|medio|suave"') && html.includes(SCRIPT_FILTRO), 'export: atributo y script');
igual(categorias(pagina(F()).children[0].children[0]).map((c) => c.texto), ['Web', 'Logos', 'Fotos'], 'categorías en orden de aparición; "web" y "Web" son la misma');
v(html.includes('data-fc="c1 c2"') && (html.match(/type="radio"/g) || []).length === 4 && html.includes('value="" checked'), 'export: cada tarjeta con sus claves y 4 botones (Todos + 3), Todos marcado');
v(exportHTML(pagina(F(), { content: { lang: 'en' } })).includes('>All</span>'), 'export: "Todos" según el idioma');
v(exportHTML(pagina(F({ todos: 'Todo' }))).includes('>Todo</span>'), 'export: texto propio del botón de todos');
v(!/fl-|data-fl|data-fc/.test(exportHTML(pagina(null))), 'export: sin galería con filtro no viaja nada');
// Se mide sin \r: Git en Windows puede dejar los .js con CRLF y el script viaja tal cual (1 byte más por línea, mismo código)
v(!/<\/script/i.test(SCRIPT_FILTRO) && SCRIPT_FILTRO.replace(/\r/g, '').length < 7000, `el script es corto (${SCRIPT_FILTRO.replace(/\r/g, '').length} bytes, sin contar los saltos de línea de Windows)`);
v(exportHTML(pagina(F({ effect: 'zz', vel: '"><b>', rebote: 'x' }))).includes('data-fl="fundido|medio|suave"'), 'export: un valor raro no llega al HTML');
v(exportHTML(pagina(F(), { obras: [['A', '<img src=x onerror=alert(1)>']] })).includes('&lt;img'), 'export: el nombre de una categoría va escapado');
{ const m = pagina(F()); m.children[0].children[0].animation.mazo = { effect: 'abajo' }; v(!/data-fl/.test(exportHTML(m)), 'un mazo no puede ser también galería con filtro'); }
igual(normalizarAnimacion({ filtro: { effect: 'sube', vel: 'nada', todos: 'Todo' } }, 'container'), { filtro: { effect: 'sube', todos: 'Todo' } }, 'se guarda y se valida al abrir');
igual(normalizarAnimacion({ filtroitem: { cats: 'Web, Logos' } }, 'image'), { filtroitem: { cats: 'Web, Logos' } }, 'la categoría de un hijo se guarda');
{
  const g = pagina(F()).children[0].children[0], suelto = n('container', {});
  v(efectosParaNodo({ filtroitem: { cats: 'Web' } }, suelto, g).anim?.filtroitem && !efectosParaNodo({ filtroitem: { cats: 'Web' } }, suelto, n('container', {})).anim, 'pegar efectos: la categoría solo se pega dentro de una galería con filtro');
}

const dir = mkdtempSync(join(tmpdir(), 'filtro-'));
const f = join(dir, 'x.html');
const cargar = async (d, p) => { writeFileSync(f, exportHTML(p)); await d.get('data:text/html,x'); await d.get(pathToFileURL(f).href); await esperar(300); };
/** Nombres de las tarjetas que se ven (display distinto de none y sin estar yéndose). */
const visibles = (d) => d.executeScript(`return [...document.querySelectorAll('[data-fl]>:not(.fl-b)')].filter(e=>getComputedStyle(e).display!=='none'&&getComputedStyle(e).position!=='absolute').map(e=>e.textContent.trim()).join()`);
const pulsar = (d, i) => d.executeScript(`document.querySelectorAll('.fl-b label')[${i}].click()`);
const limpio = (d) => d.executeScript(`const c=document.querySelector('[data-fl]');return [...c.children].every(e=>!e.getAnimations().length&&!e.style.cssText)&&!c.getAnimations().length`);

let d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1200, height: 900 });
  await cargar(d, pagina(F()));
  igual(await visibles(d), 'A,B,C,D,E,F', 'empieza con todas');
  v(await d.executeScript(`const b=document.querySelector('.fl-b').getBoundingClientRect(),c=document.querySelector('[data-fl]').getBoundingClientRect(),t=document.querySelector('[data-fl]>:not(.fl-b)').getBoundingClientRect();return Math.abs(b.width-c.width)<1&&t.top>=b.bottom`), 'la barra ocupa toda la fila de arriba');
  // Viaje: a medio camino hay animaciones; B sale fuera del flujo en su sitio; E viaja desde su sitio de antes
  const sitio = (nombre) => d.executeScript(`const e=[...document.querySelectorAll('[data-fl]>*')].find(x=>x.textContent.trim()==='${nombre}').getBoundingClientRect();return [Math.round(e.left),Math.round(e.top)]`);
  const e0 = await sitio('E'), b0 = await sitio('B'), debajo0 = await d.executeScript(`return document.querySelector('section>:last-child').getBoundingClientRect().top`);
  // Fotos: C y E. TODO lo de "a medio camino" se mide dentro de la página, dos fotogramas después del clic: con el equipo
  // cargado, lo que tarda Selenium en ir y volver bastaba para que la que se va ya hubiera terminado (fallo de la suite)
  const medio = await d.executeScript(`document.querySelectorAll('.fl-b label')[3].click();return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const l=[...document.querySelectorAll('[data-fl]>:not(.fl-b)')],E=l.find(x=>x.textContent.trim()==='E');
    r({anims:l.filter(e=>e.getAnimations().length).length,saleAbs:getComputedStyle(l[1]).position,bTop:Math.round(l[1].getBoundingClientRect().top),debajo:document.querySelector('section>:last-child').getBoundingClientRect().top,eTop:Math.round(E.getBoundingClientRect().top)})})))`);
  const debajoYa = medio.debajo, e1 = [0, medio.eTop];
  v(medio.anims >= 3 && medio.saleAbs === 'absolute', `a medio camino: ${medio.anims} tarjetas animándose; la que se va, fuera del flujo`);
  v(Math.abs(medio.bTop - b0[1]) < 2, 'la que se va se queda en su sitio mientras se funde');
  v(e1[1] < e0[1] && e1[1] > e0[1] - 400, 'E viaja (no salta)');
  v(Math.abs(debajoYa - debajo0) < 2, 'lo de debajo espera a que las que se van se fundan (no las pisa)');
  await esperar(200);
  const debajo1 = await d.executeScript(`return document.querySelector('section>:last-child').getBoundingClientRect().top`);
  await esperar(700);
  const debajo2 = await d.executeScript(`return document.querySelector('section>:last-child').getBoundingClientRect().top`);
  v(debajo1 < debajo0 - 2 && debajo1 > debajo2 + 2, 'y luego sube suave, sin saltar');
  igual(await visibles(d), 'C,E', 'al final: solo las de Fotos');
  v(await limpio(d), 'al final no queda nada puesto (ni animaciones ni estilos inline)');
  // Interrumpir: Logos y, a medias, Web
  await pulsar(d, 2); await esperar(150); await pulsar(d, 1); await esperar(900);
  igual(await visibles(d), 'A,D', 'interrumpido a medias: acaba en lo último que se pulsó');
  v(await limpio(d), 'interrumpido: tampoco queda nada puesto');
  // Teclado: flechas entre los radios
  await d.executeScript(`document.querySelectorAll('.fl-b input')[1].focus()`);
  await d.switchTo().activeElement().sendKeys(Key.ARROW_RIGHT); await esperar(900);
  igual(await visibles(d), 'B,D,F', 'teclado: la flecha pasa al siguiente filtro');
  v(await d.executeScript(`return document.activeElement.matches('.fl-b input')&&getComputedStyle(document.activeElement.nextElementSibling).outlineStyle!=='none'`), 'teclado: se ve dónde está el foco');
  await pulsar(d, 0); await esperar(900);
  igual(await visibles(d), 'A,B,C,D,E,F', 'Todos: vuelven todas');
  // REGLA: nada se escala (el texto escalado se redibuja feo en Firefox y Chrome). Tarjetas que crecen al filtrar +
  // "Se funden y suben": a medio camino ninguna animación usa scale/rotate/transform, la que crece se destapa con
  // clip-path y el título de una tarjeta mide lo mismo que en reposo.
  // (en cuadrícula las tarjetas no cambian de ancho: la barra ocupa todas las columnas; en una fila flexible sí crecen)
  await cargar(d, pagina(F({ effect: 'sube' })));
  await d.executeScript(`const st=document.createElement('style');st.textContent='[data-fl]{display:flex!important;flex-wrap:wrap}[data-fl]>:not(.fl-b){flex:1 1 200px}';document.head.append(st)`);
  const regla = await d.executeScript(`const t=[...document.querySelectorAll('[data-fl]>:not(.fl-b)')].find(x=>x.textContent.trim()==='C'),h0=t.firstElementChild.getBoundingClientRect().height,w0=t.getBoundingClientRect().width;
    document.querySelectorAll('.fl-b label')[3].click();
    return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const an=document.getAnimations(),kf=an.flatMap(a=>a.effect.getKeyframes());
      r({escala:kf.filter(k=>'scale' in k||'rotate' in k||'transform' in k).length,recorte:kf.some(k=>'clipPath' in k),sube:kf.some(k=>k.translate==='0px 14px'),h:t.firstElementChild.getBoundingClientRect().height,h0,w0,w1:t.getBoundingClientRect().width})})))`);
  v(regla.escala === 0, `regla: ninguna animación escala ni gira (${regla.escala} con scale/rotate/transform)`);
  v(regla.w1 > regla.w0 + 20 && regla.recorte, `la que crece (${Math.round(regla.w0)} → ${Math.round(regla.w1)} px) se destapa con un recorte`);
  v(Math.abs(regla.h - regla.h0) < 1, `su texto mide lo mismo a medio camino (${regla.h.toFixed(1)} = ${regla.h0.toFixed(1)} px)`);
  await esperar(900);
  const vuelven = await d.executeScript(`document.querySelectorAll('.fl-b label')[0].click();return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const kf=document.getAnimations().flatMap(a=>a.effect.getKeyframes());r([kf.some(k=>k.translate==='0px 14px'),kf.filter(k=>'scale' in k||'rotate' in k||'transform' in k).length])})))`);
  igual(vuelven, [true, 0], 'las que vuelven a entrar suben un poco (no crecen) y nada escala');
  await esperar(900);
  v(await limpio(d), 'y al final no queda nada puesto');
  // Teléfono: cabe
  const ifr = async (fn) => { await d.executeScript(`document.body.innerHTML='<iframe style="border:0;width:360px;height:700px"></iframe>';const i=document.body.firstChild;i.src=location.href.split('#')[0];return new Promise(r=>i.onload=r)`); await d.switchTo().frame(0); await esperar(300); const r = await d.executeScript(fn); await d.switchTo().defaultContent(); return r; };
  igual(await ifr(`return [document.documentElement.scrollWidth<=innerWidth, getComputedStyle(document.querySelector('[data-fl]')).gridTemplateColumns.split(' ').length]`), [true, 2], 'teléfono: cabe y usa sus 2 columnas');

  // ---- Inspector y lienzo ----
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const pg = pagina(null, { obras: [['A', ''], ['B', '']] });
  const ids = {}; walk(pg, (x) => { ids[x.name] = x.id; });
  await d.manage().window().setRect({ width: 1500, height: 900 });
  await d.get(url); await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo');localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pg)); await d.get(url); await esperar(900);
  const elegir = async (id) => { await d.executeScript(`document.querySelector('#preview [data-id="${id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(300); };
  await elegir(ids.A);
  v(!(await d.executeScript(`return !!document.querySelector('[data-a="filtroitem.cats"]')`)), 'inspector: fuera de una galería con filtro no se ofrece la categoría');
  await elegir(ids.G);
  await d.executeScript(`const s=document.querySelector('[data-a="filtro.effect"]');s.value='sube';s.dispatchEvent(new Event('input',{bubbles:true}))`); await esperar(700);
  igual(await d.executeScript(`return [...document.querySelectorAll('[data-a^="filtro."]')].map(s=>s.dataset.a.slice(7)).join()`), 'effect,vel,rebote,todos', 'inspector: sus opciones');
  v(await d.executeScript(`return document.querySelector('[data-grupo="filtro"]').textContent.includes('Falta ponerle categoría')`), 'inspector: avisa si nada tiene categoría');
  await elegir(ids.A);
  await d.executeScript(`const s=document.querySelector('[data-a="filtroitem.cats"]');s.value='Web, Logos';s.dispatchEvent(new Event('input',{bubbles:true}))`); await esperar(700);
  { let r; walk(JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)), (x) => { if (x.name === 'A') r = x; }); igual(r.animation.filtroitem, { cats: 'Web, Logos' }, 'inspector: la categoría se guarda'); }
  igual(await d.executeScript(`return [...document.querySelectorAll('#preview .fl-b .fl-o')].map(e=>e.textContent).join()`), 'Todos,Web,Logos', 'lienzo: la barra se ve con sus botones');
  await elegir(ids.B);
  v(await d.executeScript(`return document.querySelector('[data-grupo="filtroitem"]').textContent.includes('Web, Logos')`), 'inspector: en las demás dice qué categorías hay');
  v(await d.executeScript(`document.querySelector('#preview .fl-b span').dispatchEvent(new MouseEvent('click',{bubbles:true}));return new Promise(r=>setTimeout(()=>r(document.querySelector('#preview .sel')?.dataset.id==='${ids.G}'),300))`), 'lienzo: un clic en la barra selecciona la galería');
} finally { await d.quit(); }

for (const [pref, val, que] of [['javascript.enabled', false, 'nojs'], ['ui.prefersReducedMotion', 1, 'quieto']]) {
  const op = opcionesFirefox(); op.setPreference(pref, val);
  d = await new Builder().forBrowser('firefox').setFirefoxOptions(op).build();
  try {
    await d.manage().window().setRect({ width: 1200, height: 900 });
    await cargar(d, pagina(F()));
    if (que === 'nojs') {
      await d.findElement({ css: '.fl-b label:nth-child(2)' }).click(); await esperar(100);
      igual(await visibles(d), 'A,D', 'sin JS: el filtro funciona igual (CSS)');
    } else {
      await pulsar(d, 3); await esperar(60);
      igual(await visibles(d), 'C,E', 'reducir movimiento: cambia al instante');
      v(await limpio(d), 'reducir movimiento: sin animaciones');
    }
  } finally { await d.quit(); }
}
rmSync(dir, { recursive: true, force: true });
console.log(`\n${ok} comprobaciones OK`);
