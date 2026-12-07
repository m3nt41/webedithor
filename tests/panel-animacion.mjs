// Pestaña Animación sin interruptor Esencial/Completo (m3nt41, 2026-12-07). Firefox real sobre dist/editor.html (Selenium).
// Comprueba: (1) ya no hay interruptor en la barra; (2) cada efecto es UNA tarjeta: apagada, una fila con su desplegable;
// puesta, una línea (título · efecto · ▶ · ×) que se despliega; (3) lo raro no se esconde, se ORDENA: opciones al final de la
// lista en «Más efectos» y grupos raros como «+ Nombre» al final (core/orden.js); (4) lo que ya se usa se ve (un hover
// Agrandar, una curva bezier con sus números y su duración a mano, que salen como «Otro» y con «Ajustes finos» abierto);
// (5) la nota de contexto (padre fijo) y el número de la pestaña; (6) mirar, desplegar y añadir con «+» no escribe nada.
// Ejecutar: npm run build && node tests/panel-animacion.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';
let ok = 0; const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };

// Página: un botón limpio, uno que ya usa cosas "raras", una foto y una caja con un estado; la sección está fija
const pagina = n('page', { name: 'Página', content: { title: 'Animación' } });
const normal = n('button', { name: 'Normal', content: { text: 'Normal', href: '#' } });
const usado = n('button', { name: 'Usado', content: { text: 'Usado', href: '#' } });
usado.animation = { hover: { effect: 'grow' }, appear: { effect: 'up', duration: 1.4, ease: 'bezier' } };
const foto = n('image', { name: 'Foto' });
const caja = n('container', { name: 'Caja' });
caja.animation = { variants: [{ id: 'e1', name: 'Encima', trigger: 'hover', duration: 0.3, delay: 0, ease: 'suave', props: { opacity: '0.5' } }] };
pagina.children.push(n('section', { name: 'Barra', styles: { padding: '40px', position: 'sticky', top: '0' }, children: [normal, usado, foto, caja] }));

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1500, height: 1000 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript(`localStorage.removeItem('editor-landings:pestana'); localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pagina));
  await d.get(url); await esperar(700);

  const guardada = async () => { await esperar(450); return await d.executeScript(`return localStorage.getItem('${LS}')`); };
  const seleccionar = async (nombre) => {
    let id = null; walk(JSON.parse(await guardada()), (x) => { if (x.name === nombre) id = x.id; });
    await d.executeScript(`document.querySelector('#preview [data-id="${id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
    await esperar(300);
    await d.executeScript("document.querySelector('#inspector [data-tab=movimiento]')?.click()"); await esperar(150);
  };
  const js = (s) => d.executeScript(s);
  const tarjeta = (g) => `#inspector section.anim[data-grupo="${g}"]`;
  const antes = await guardada();

  // ---- 1. Sin interruptor ----
  v(await js("return !document.querySelector('#modo-esencial, #modo-completo') && !document.body.dataset.modo"), 'la barra ya no tiene el interruptor Esencial / Completo');

  // ---- 2. Botón limpio: atajos, tarjetas de una fila y lo raro al final ----
  await seleccionar('Normal');
  v(await js("return [...document.querySelectorAll('#inspector .atajo')].map(b=>b.dataset.receta).join()") === 'suave,lado,boton', 'atajos del botón: Aparece suave, Entra desde el lado, Botón con vida');
  const grupos = await js("return [...document.querySelectorAll('#inspector section.anim[data-grupo]')].map(s=>s.dataset.grupo)");
  v(['appear', 'hover', 'press', 'focus'].every((g) => grupos.includes(g)), 'sus tarjetas se ven aunque haya atajos (los atajos solo rellenan)');
  v(await js(`return [...document.querySelectorAll('${tarjeta('hover')} .anim-cab > *')].length === 2 && !document.querySelector('${tarjeta('hover')} [data-plegar]')`), 'apagada: una fila, título y desplegable');
  const mas = await js("return [...document.querySelectorAll('#inspector [data-mas] [data-anadir]')].map(b=>b.dataset.anadir)");
  v(mas.includes('anim.scrolllink') && mas.includes('anim.variants'), `Ligado al scroll y Estados, al final como «+» (${mas})`);
  v(!grupos.includes('scrolllink') && !(await js("return !!document.querySelector('#inspector [data-grupo=variants]')")), '…y sin tarjeta mientras no se añadan');
  v(await js("return !!document.querySelector('#inspector details.json') && !!document.querySelector('#btn-ia-copiar')"), 'el JSON del nodo y «Copiar guía para IA» siguen ahí');
  // «+ Ligado al scroll»: enseña su tarjeta, sin escribir
  await js("document.querySelector('#inspector [data-anadir=\"anim.scrolllink\"]').click()"); await esperar(200);
  v(await js(`return !!document.querySelector('${tarjeta('scrolllink')}') && document.activeElement?.dataset?.a === 'scrolllink.effect'`), '«+ Ligado al scroll» enseña su tarjeta con el cursor en su desplegable');

  // ---- 3. Opciones raras: al final de la lista, en «Más efectos» ----
  await seleccionar('Foto');
  const ops = await js(`return [...document.querySelectorAll('${tarjeta('hover')} select[data-a="hover.effect"] option')].map(o=>o.value+(o.parentElement.tagName==='OPTGROUP'?'@mas':''))`);
  v(['grow', 'shrink', 'tilt', 'glow', 'bright', 'bgrow'].every((x) => ops.includes(`${x}@mas`)), 'hover: Agrandar, Encoger, Inclinar, Resplandor, Aclarar y Fondo que crece van en «Más efectos»');
  v(['lift', 'tint'].every((x) => ops.includes(x)), 'hover: Elevar y Tinte, arriba');
  v(ops.indexOf('grow@mas') > ops.indexOf('tint'), 'lo raro va al final de la lista');

  // ---- 4. Lo que ya se usa: tarjetas puestas, plegadas en una línea; lo raro a mano, a la vista ----
  await seleccionar('Usado');
  v(await js(`return ['appear','hover'].every(g=>{const s=document.querySelector('#inspector section.anim[data-grupo="'+g+'"]');return s.classList.contains('on') && s.querySelector('.anim-cuerpo').hidden})`), 'puestas: una línea cada una (el cuerpo plegado)');
  v(await js(`return !!document.querySelector('${tarjeta('appear')} [data-ver-anim]') && !!document.querySelector('${tarjeta('appear')} [data-quitar="appear"]')`), 'con ▶ Verlo aquí y × en la misma línea');
  v(await js("return document.querySelector('#inspector [data-tab=movimiento] .cuenta')?.textContent") === '2', 'la pestaña Animación dice cuántos efectos tiene (2)');
  await js(`document.querySelector('${tarjeta('appear')} [data-plegar]').click()`); await esperar(100);
  v(await js(`return !document.querySelector('${tarjeta('appear')} .anim-cuerpo').hidden && document.querySelector('${tarjeta('appear')} [data-plegar]').getAttribute('aria-expanded')==='true'`), 'el título la despliega');
  v(await js(`return document.querySelector('${tarjeta('appear')} [data-anim-t-otro]').classList.contains('on')`), 'una duración a mano (1,4 s) sale como «Otro» en Velocidad');
  v(await js(`const f=document.querySelector('${tarjeta('appear')} details.finos');return f.open && !!f.querySelector('[data-a="appear.bx1"]') && f.querySelector('[data-a="appear.duration"]').value==='1.4'`), 'su curva bezier abre «Ajustes finos» con sus números y sus segundos');
  const hov = await js(`return [...document.querySelectorAll('${tarjeta('hover')} select[data-a="hover.effect"] option')].find(o=>o.selected)?.value`);
  v(hov === 'grow', 'su hover Agrandar se ve elegido');
  await seleccionar('Caja');
  v(await js("return !!document.querySelector('#inspector [data-grupo=variants]') && ![...document.querySelectorAll('#inspector [data-anadir]')].some(b=>b.dataset.anadir==='anim.variants')"), 'la caja con un estado enseña Estados (no como «+»)');

  // ---- 5. Contexto: lo que le llega de arriba ----
  v(/Barra.*fij/i.test(await js("return document.querySelector('#inspector [data-contexto]')?.textContent ?? ''")), 'nota de contexto: su sección está fija al hacer scroll');
  v(await js("return !document.querySelector('#inspector .insp-cab .chips')"), '«Activo aquí» ya no ocupa la cabecera');

  // ---- 6. Nada de lo anterior escribió ----
  v(await guardada() === antes, 'mirar, desplegar y añadir con «+» no escribe nada en la página');
  console.log(`\n${ok} comprobaciones OK`);
} finally {
  await d.quit();
}
