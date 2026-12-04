// Modo Esencial / Completo (core/modo.js). Firefox real sobre dist/editor.html (Selenium).
// Comprueba: (1) un navegador automatizado arranca en Completo (los demás tests no cambian); (2) en Esencial el inspector NO
// ofrece lo escondido del inventario (hover Agrandar…, entradas Zoom…, curvas a mano, duración, Estados, Ligado al scroll,
// guía larga de IA, JSON del nodo) y en Completo sí; (3) lo que un elemento YA usa se sigue viendo en Esencial (hover Agrandar,
// curva bezier con sus números, duración propia, Estados); (4) el botón de la barra cambia el modo, se recuerda al recargar
// y no toca la página (mismo JSON guardado y mismo export).
// Ejecutar: npm run build && node tests/modo-esencial.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';
const LS_MODO = 'editor-landings:modo';
let ok = 0; const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };

// Página: un botón limpio, uno que ya usa cosas que el Esencial no ofrece, y un contenedor con un estado
const pagina = n('page', { name: 'Página', content: { title: 'Modo' } });
const normal = n('button', { name: 'Normal', content: { text: 'Normal', href: '#' } });
const usado = n('button', { name: 'Usado', content: { text: 'Usado', href: '#' } });
usado.animation = { hover: { effect: 'grow' }, appear: { effect: 'up', duration: 1.4, ease: 'bezier' } };
const foto = n('image', { name: 'Foto' }); // su hover no lo maneja ninguna receta: el desplegable suelto se ve en Esencial
const caja = n('container', { name: 'Caja' });
caja.animation = { variants: [{ id: 'e1', name: 'Encima', trigger: 'hover', duration: 0.3, delay: 0, ease: 'suave', props: { opacity: '0.5' } }] };
pagina.children.push(n('section', { name: 'Sec', styles: { padding: '40px' }, children: [normal, usado, foto, caja] }));

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1500, height: 1000 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript(`localStorage.removeItem('${LS_MODO}'); localStorage.setItem('editor-landings:pestana','todo'); localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pagina));
  await d.get(url); await esperar(700);

  const modo = () => d.executeScript('return document.body.dataset.modo');
  const guardada = async () => { await esperar(450); return JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)); };
  const seleccionar = async (nombre) => {
    let id = null; walk(await guardada(), (x) => { if (x.name === nombre) id = x.id; });
    await d.executeScript(`document.querySelector('#preview [data-id="${id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
    await esperar(300);
  };
  // lo que ofrece el inspector para el elemento seleccionado (solo lo VISIBLE)
  const leer = () => d.executeScript(`
    const ins = document.querySelector('#inspector');
    const ve = (e) => !!e && e.getClientRects().length > 0;
    const ops = (k) => [...ins.querySelectorAll('[data-a="' + k + '"] option')].map((o) => o.value);
    return { hover: ops('hover.effect'), appear: ops('appear.effect'), ease: ops('appear.ease'),
      campos: [...ins.querySelectorAll('[data-a^="appear."]')].map((e) => e.dataset.a),
      grupos: [...ins.querySelectorAll('section.anim[data-grupo]')].map((s) => s.dataset.grupo),
      estados: !!ins.querySelector('[data-grupo="variants"]'),
      json: ve(ins.querySelector('details.json')),
      guia: ve(document.querySelector('#btn-ia-copiar')) || !!document.querySelector('#btn-ia-copiar:not(.solo-completo)') };`);

  // ---- 1. Navegador automatizado: Completo por defecto ----
  v(await modo() === 'completo', 'sin preferencia y con navigator.webdriver: arranca en Completo');

  // ---- 2. Completo: se ofrece todo ----
  await seleccionar('Normal');
  let r = await leer();
  v(r.hover.includes('grow') && r.hover.includes('bgrow'), 'Completo: hover ofrece Agrandar y Fondo que crece');
  v(r.appear.includes('zoom') && r.appear.includes('rotate'), 'Completo: Al aparecer ofrece Zoom y Rotar');
  v(r.grupos.includes('scrolllink'), 'Completo: se ofrece "Ligado al scroll"');
  v(r.estados, 'Completo: se ofrece Estados');
  v(r.json, 'Completo: se ve el JSON del nodo');
  const antes = JSON.stringify(await guardada());

  // ---- 3. Esencial con el botón de la barra ----
  await d.executeScript("document.querySelector('#modo-esencial').click()"); await esperar(300);
  v(await modo() === 'esencial', 'el botón Esencial cambia el modo');
  v(await d.executeScript("return document.querySelector('#modo-esencial').getAttribute('aria-pressed')") === 'true', 'el botón Esencial queda marcado (aria-pressed)');
  r = await leer();
  // botón limpio: aparecer, hover, presionar y foco los manejan las recetas (un solo mando por cosa, 2026-12-04)
  v(!['appear', 'hover', 'press', 'focus'].some((g) => r.grupos.includes(g)), 'Esencial: un botón limpio no enseña los desplegables sueltos que cubren las recetas');
  v(await d.executeScript("return [...document.querySelectorAll('#inspector .receta')].map(x=>x.dataset.receta).join()") === 'suave,lado,boton', 'Esencial: en su lugar, sus recetas');
  v(!r.grupos.includes('scrolllink') && !r.estados, 'Esencial: sin "Ligado al scroll" ni Estados');
  await seleccionar('Foto');
  r = await leer();
  v(!['grow', 'shrink', 'tilt', 'glow', 'bright', 'bgrow'].some((x) => r.hover.includes(x)), 'Esencial: hover sin Agrandar, Encoger, Inclinar, Resplandor, Aclarar ni Fondo que crece');
  v(['lift', 'tint'].every((x) => r.hover.includes(x)), 'Esencial: hover de la foto con Elevar y Tinte');
  await seleccionar('Normal');
  v(!r.json, 'Esencial: el JSON del nodo no se ve');
  v(!(await d.executeScript("return document.querySelector('#btn-ia-copiar').getClientRects().length > 0 || getComputedStyle(document.querySelector('#btn-ia-copiar')).display !== 'none'")), 'Esencial: "Copiar guía para IA" escondido en Archivo');
  v(JSON.stringify(await guardada()) === antes, 'cambiar de modo no toca la página guardada');

  // ---- 4. Esencial: lo que ya se usa se sigue viendo ----
  await seleccionar('Usado');
  r = await leer();
  v(r.hover.includes('grow') && !r.hover.includes('bgrow'), 'Esencial: el hover Agrandar que ya usa se ve (y los otros escondidos no)');
  v(!['zoom', 'blur', 'flip', 'rotate'].some((x) => r.appear.includes(x)) && r.appear.includes('fade') && r.appear.includes('up'), 'Esencial: su Al aparecer (hecho a mano) se ve, sin Zoom, Desenfoque, Voltear ni Rotar');
  v(r.ease.includes('bezier') && !r.ease.includes('springreal'), 'Esencial: su curva bezier se ve; Spring real no se ofrece');
  v(r.campos.includes('appear.duration') && r.campos.includes('appear.bx1'), 'Esencial: su duración propia y los números de la bezier se ven');
  v(!r.campos.includes('appear.delay') && !r.campos.includes('appear.distance'), 'Esencial: retraso y distancia (sin valor propio) no se ofrecen');
  await seleccionar('Caja');
  v((await leer()).estados, 'Esencial: el contenedor con un estado sigue enseñando Estados');

  // ---- 5. Se recuerda al recargar; export igual en los dos modos ----
  await d.navigate().refresh(); await esperar(700);
  v(await modo() === 'esencial', 'el modo Esencial se recuerda al recargar');
  const g = await guardada();
  v(exportHTML(g) === exportHTML(JSON.parse(antes)), 'el export es el mismo en Esencial que en Completo');
  await d.executeScript("document.querySelector('#modo-completo').click()"); await esperar(300);
  v(await modo() === 'completo', 'el botón Completo vuelve a Completo');
  await d.executeScript(`localStorage.removeItem('${LS_MODO}')`);
  console.log(`\n${ok} comprobaciones OK`);
} finally {
  await d.quit();
}
