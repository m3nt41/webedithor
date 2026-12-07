// "Paso de escena" en el inspector (Firefox real, dist/editor.html): el panel se dibuja al elegir un hijo de una escena
// y avisa, mientras se teclea, si el Paso pasa del número de pasos. El valor escrito se respeta (no se recorta).
// Ejecutar: npm run build && node tests/escena-paso.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { createBlock } from '../src/blocks/index.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';
const pagina = n('page', { name: 'Página' });
const escena = createBlock('scene', 'textos'); // 3 pasos
pagina.children.push(escena);
const id = escena.children[1].id;

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1400, height: 1000 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo');localStorage.setItem('${LS}',arguments[0])`, JSON.stringify(pagina));
  await d.get(url); await esperar(700);
  await d.executeScript(`window.__err=[];addEventListener('error',e=>__err.push(e.message));`);
  // la tarjeta del paso, ya puesta, nace plegada en una línea: se despliega para teclear (fase 3 del panel)
  const elegir = async () => { await d.executeScript(`document.querySelector('#preview [data-id="${id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));document.querySelector('#insp-tab-movimiento')?.click();document.querySelector('#inspector [data-plegar="scenestep"][aria-expanded="false"]')?.click()`); await esperar(300); };
  const aviso = () => d.executeScript(`const p=document.querySelector('#inspector [data-aviso-paso]'); return p && !p.hidden ? p.textContent : ''`);
  const campo = () => d.findElement(By.css('#inspector [data-a="scenestep.step"]'));
  const teclear = async (v) => { const c = await campo(); await c.clear(); await c.sendKeys(v); await esperar(500); };
  const guardado = async () => { let r; walk(JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)), (x) => { if (x.id === id) r = x.animation.scenestep.step; }); return r; };

  await elegir();
  assert.deepEqual(await d.executeScript('return window.__err'), [], 'sin errores de JS al elegir un hijo de escena');
  assert.equal(await aviso(), '', 'paso 2 de 3: sin aviso');
  await teclear('5');
  assert.match(await aviso(), /La escena tiene 3 pasos/, 'avisa mientras se teclea');
  assert.equal(await guardado(), 5, 'no se recorta lo escrito');
  await d.get(url); await esperar(700); await elegir();
  assert.match(await aviso(), /3 pasos/, 'al volver a abrir también avisa');
  assert.equal(await guardado(), 5, 'abrir el panel no cambia el valor');
  await teclear('3');
  assert.equal(await aviso(), '', 'el aviso se quita');
  console.log('Todo OK (escena-paso)');
} finally {
  await d.quit();
}
