// Pestañas del inspector (Contenido / Estilo / Animación / Todo), Firefox real sobre dist/editor.html.
//  - La elegida se distingue por la barra, aria-selected y su panel (no solo por el color, WCAG 1.4.1).
//  - Contraste (WCAG 2.1): textos ≥ 4,5:1 (1.4.3); barra ≥ 3:1 frente al fondo del panel (1.4.11).
//  - Flechas del teclado. Los grupos plegados se recuerdan entre sesiones.
// Ejecutar: npm run build && node tests/inspector-acordeon.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By, Key } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina', LSN = 'editor-landings:niveles';
const pagina = n('page', { name: 'Página', content: { title: 'Mi página' } });
pagina.children.push(n('section', { name: 'Sec', styles: { padding: '10px' }, children: [n('container', { name: 'Cont' }), n('button', { name: 'Btn', content: { text: 'Pulsa', href: '#' } })] }));

// ---- contraste WCAG 2.1 (luminancia relativa y razón, fórmulas del criterio 1.4.3) ----
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const razon = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const rgb = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number);

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1400, height: 1100 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript(`localStorage.removeItem('${LSN}'); localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pagina));
  await d.get(url); await esperar(800);
  let btn = null; walk(pagina, (x) => { if (x.name === 'Btn') btn = x; });
  const sel = async (id) => { await d.executeScript(`document.querySelector('#preview [data-id="${id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`, id); await esperar(200); };
  await sel(btn.id);

  // Datos visuales de una pestaña: lo que distingue la elegida de las demás
  const visual = (k) => d.executeScript(`
    const b = document.querySelector('#insp-tab-' + arguments[0]), cs = getComputedStyle(b);
    let fondo = cs.backgroundColor, el = b;
    while ((/rgba\\(.*, 0\\)|transparent/.test(fondo)) && el.parentElement) { el = el.parentElement; fondo = getComputedStyle(el).backgroundColor; }
    return { sel: b.getAttribute('aria-selected'), tab: b.tabIndex, texto: cs.color, fondo, barra: cs.borderBottomColor, panel: !!document.getElementById(b.getAttribute('aria-controls'))?.offsetParent };`, k);
  const fondoPanel = await d.executeScript(`return getComputedStyle(document.querySelector('#inspector')).backgroundColor`);

  // 1) La elegida se distingue por la barra de abajo (no solo por el color del texto), aria-selected y su panel a la vista
  const a = await visual('contenido'), b = await visual('estilo');
  assert.deepEqual([a.sel, a.tab, a.panel], ['true', 0, true], 'Contenido elegida');
  assert.deepEqual([b.sel, b.tab, b.panel], ['false', -1, false], 'Estilo no');
  assert.ok(/, 0\)|transparent/.test(b.barra) && !/, 0\)|transparent/.test(a.barra), 'solo la elegida tiene barra');

  // 2) Contraste WCAG: texto ≥ 4,5:1 (1.4.3) y barra ≥ 3:1 (1.4.11)
  const rA = razon(rgb(a.texto), rgb(a.fondo)), rB = razon(rgb(b.texto), rgb(b.fondo)), rBarra = razon(rgb(a.barra), rgb(fondoPanel));
  console.log(`  contraste: elegida ${rA.toFixed(2)}:1 · otra ${rB.toFixed(2)}:1 · barra ${rBarra.toFixed(2)}:1`);
  assert.ok(rA >= 4.5 && rB >= 4.5 && rBarra >= 3, 'contraste de las pestañas');
  // y de los textos pequeños del panel: etiquetas, ayudas y títulos de los efectos
  await d.executeScript("document.querySelector('#insp-tab-todo').click()"); await esperar(150);
  for (const css of ['.campo label', '.anim-tit', '.atajos-t', '.insp-tipo', '.ruta button', '.cat', 'details.grupo > summary h3']) {
    const c = await d.executeScript(`const e=document.querySelector('#inspector ' + arguments[0]); if(!e) return null; let f=getComputedStyle(e).backgroundColor,x=e; while(/rgba\\(.*, 0\\)|transparent/.test(f)&&x.parentElement){x=x.parentElement;f=getComputedStyle(x).backgroundColor} return [getComputedStyle(e).color,f]`, css);
    assert.ok(c, 'no existe ' + css);
    const r = razon(rgb(c[0]), rgb(c[1]));
    assert.ok(r >= 4.5, `${css}: contraste ${r.toFixed(2)}:1`);
  }

  // 3) Teclado: flechas entre pestañas, con el foco en la elegida
  await d.executeScript("const t=document.querySelector('#insp-tab-contenido');t.click();t.focus()"); await esperar(100);
  await d.actions().sendKeys(Key.ARROW_RIGHT).perform(); await esperar(150);
  assert.equal((await visual('estilo')).sel, 'true', 'flecha derecha: Estilo');
  assert.equal(await d.executeScript('return document.activeElement.id'), 'insp-tab-estilo', 'el foco sigue a la pestaña');
  await d.actions().sendKeys(Key.ARROW_LEFT, Key.ARROW_LEFT).perform(); await esperar(150);
  assert.equal((await visual('todo')).sel, 'true', 'flecha izquierda desde la primera: Todo');

  // 4) Plegar un grupo se recuerda entre elementos y sesiones
  await d.executeScript("document.querySelector('#insp-tab-estilo').click()"); await esperar(100);
  await d.findElement(By.css('#inspector [data-grupo="medidas"] > summary')).click(); await esperar(150);
  assert.equal(await d.executeScript("return localStorage.getItem('editor-landings:grupos')"), '["medidas"]');
  await d.get(url); await esperar(800); await sel(btn.id);
  assert.equal(await d.executeScript("return document.querySelector('#inspector [data-grupo=\"medidas\"]').open"), false, 'sigue plegado tras recargar');

  // 5) Un valor raro guardado (o el de la versión vieja) no rompe nada
  await d.executeScript("localStorage.setItem('editor-landings:grupos','{\"a\":1}');localStorage.setItem('editor-landings:pestana','xx');localStorage.setItem('editor-landings:niveles','{\"esencial\":false}')");
  await d.get(url); await esperar(800); await sel(btn.id);
  assert.equal((await visual('contenido')).sel, 'true', 'arranca en Contenido');

  console.log('OK pestañas del inspector: la elegida se distingue sin depender del color, contraste ≥ 4,5:1 (texto) y ≥ 3:1 (barra), teclado, grupos plegados que se recuerdan y valores raros que no rompen');
} finally { await d.quit(); }
