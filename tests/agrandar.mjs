// Firefox real sobre el HTML exportado. No depende de la red ni de fotografías externas.
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Builder, By, Key } from 'selenium-webdriver';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
import { createNode as n } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { normalizarAnimacion } from '../src/animations/normalizar.js';

const grid = n('container', {
  styles: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px' },
  mobile: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
  children: ['A', 'B', 'C', 'D'].map(text => n('container', {
    styles: { background: '#123456', color: '#ffffff', padding: '16px', borderRadius: '16px' },
    children: [n('heading', { content: { text, level: 2 } }), n('button', { content: { text: 'Link', href: '#fin' } })],
  })),
});
const page = n('page', { content: { lang: 'en' }, children: [
  n('section', { children: [grid] }), n('section', { content: { anchor: 'fin' }, styles: { minHeight: '120vh' } }),
] });
assert.doesNotMatch(exportHTML(page), /data-ag=|dialog\.ag/);
grid.animation = normalizarAnimacion({ agrandar: { effect: 'ancha', vel: 'lento' } }, 'container');
assert.deepEqual(grid.animation, { agrandar: { effect: 'ancha', vel: 'lento' } });
assert.doesNotMatch(exportHTML({ ...page, children: [{ ...grid, animation: { ...grid.animation, acordeon: { effect: 'una' } } }] }), /data-ag=/);
const html = exportHTML(page);
assert.match(html, /data-ag="960\|500"/);
const dir = mkdtempSync(join(tmpdir(), 'we-agrandar-'));
const file = join(dir, 'cards.html');
writeFileSync(file, html);
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  const js = code => d.executeScript(code);
  const first = () => d.findElement(By.css('[data-ag]'));
  const key = k => d.actions().sendKeys(k).perform();
  const waitClosed = () => d.wait(() => js("return !document.querySelector('dialog.ag')"), 2500);
  const vecinos = () => js(`return [...document.querySelectorAll('h2')].filter(h=>h.textContent!=='A').map(h=>{
    const {x,y,width,height}=h.parentElement.getBoundingClientRect();return [x,y,width,height]
  })`);
  await d.manage().window().setRect({ width: 1240, height: 850 });
  await d.get(pathToFileURL(file).href);
  const antes = await vecinos();
  const original = await first();
  await original.sendKeys(Key.ENTER);
  assert.equal(await js("return document.querySelector('dialog[open] > button').getAttribute('aria-label')"), 'Close');
  assert.deepEqual(await vecinos(), antes, 'ninguna vecina cambia de sitio');
  assert.equal(await js("return document.querySelector('[inert][aria-hidden=true] h2').textContent"), 'A');
  assert.equal(await js("return document.querySelectorAll('[data-ag]').length"), 4);
  assert.equal(await js("return document.querySelector('dialog [data-ag]').offsetWidth"), 960);
  await key(Key.ESCAPE);
  await waitClosed();
  assert.equal(await js('return document.activeElement === document.querySelector("[data-ag]")'), true);
  assert.deepEqual(await vecinos(), antes);
  await original.sendKeys(Key.SPACE);
  await js("document.querySelector('dialog > button').click()");
  await waitClosed();
  await d.manage().window().setRect({ width: 440, height: 780 });
  await original.click();
  assert.ok(await js("const r=document.querySelector('dialog').getBoundingClientRect();return r.left>=0 && r.right<=innerWidth && document.documentElement.scrollWidth<=innerWidth"));
  await js("document.querySelector('dialog [data-ag] h2').click()");
  await waitClosed();
  await d.findElement(By.css('[data-ag] a')).click();
  assert.equal(await js("return location.hash==='#fin' && !document.querySelector('dialog')"), true);
  // El lienzo sigue siendo editable. La interacción se prueba dentro de Vista previa.
  await d.manage().window().setRect({ width: 1400, height: 900 });
  delete grid.animation;
  const editor = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(editor);
  await d.executeScript("localStorage.setItem('editor-landings:pagina', arguments[0]); localStorage.setItem('editor-landings:pestana','todo')", JSON.stringify(page));
  await d.get(editor);
  await d.wait(() => js(`return !!document.querySelector('li[data-id="${grid.id}"] [data-capa-control="elegir"]')`), 4000);
  await js(`document.querySelector('li[data-id="${grid.id}"] [data-capa-control="elegir"]').click()`);
  await d.wait(() => js(`return !!document.querySelector('[data-a="agrandar.effect"]')`), 3000);
  await js(`const s = document.querySelector('[data-a="agrandar.effect"]'); s.value = 'normal'; s.dispatchEvent(new Event('input', { bubbles: true }))`);
  await d.wait(() => js("return JSON.parse(localStorage.getItem('editor-landings:pagina')).children[0].children[0].animation?.agrandar?.effect === 'normal'"), 3000);
  await d.findElement(By.id('btn-vista-previa')).click();
  await d.switchTo().frame(await d.findElement(By.id('vp-frame')));
  await d.wait(() => js("return !!document.querySelector('.ag-lista')"), 4000);
  await (await first()).click();
  assert.equal(await js("return document.querySelector('dialog[open]').offsetWidth"), 640);
  await key(Key.ESCAPE);
  await waitClosed();
  await d.switchTo().defaultContent();
  assert.equal(await js("return !!document.querySelector('#vp-frame')"), true, 'Escape cierra solo la tarjeta');
  console.log('OK agrandar: export, teclado, foco, vecinas, enlaces, móvil, inspector y Vista previa');
} finally {
  await d.quit();
  unlinkSync(file);
  rmdirSync(dir);
}
