import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Builder, By, until } from 'selenium-webdriver';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
import { aplicarEstilosPagina, paletaDePagina } from '../src/core/estilos-pagina.js';
import { createNode as n } from '../src/core/tree.js';

const titulo = n('heading', { content: { level: 1, text: 'Estudio de muestra' }, styles: { color: '#ABC', fontFamily: 'Impact, sans-serif' }, mobile: { color: '#112233', fontFamily: 'Georgia, serif' } });
const boton = n('button', {
  content: { text: 'Conocer el estudio', href: '#abc' },
  styles: { color: '#1234', background: 'linear-gradient(90deg, #abc, #112233)', border: '1px solid #abc' },
});
boton.animation = { focus: { effect: 'ring', color: '#ABC' } };
const foto = n('image', { content: { src: 'https://example.test/foto.png#abc', alt: 'Estudio' } });
const seccion = n('section', { content: { anchor: 'abc' }, children: [titulo, boton, foto], styles: { background: '#112233' } });
const pagina = n('page', { content: { title: 'Estudio de muestra', lang: 'es' }, children: [seccion] });

assert.deepEqual(paletaDePagina(pagina), [['#aabbcc', 4], ['#112233', 3]]);
const copia = structuredClone(pagina);
assert.ok(aplicarEstilosPagina(copia, [['#abc', '#112233'], ['#112233', '#AABBCC']], {
  titulos: 'system-ui, sans-serif', texto: '"Courier New", monospace',
}));
const [seccionNueva] = copia.children;
const [tituloNuevo, botonNuevo, fotoNueva] = seccionNueva.children;
assert.equal(seccionNueva.styles.base.background, '#aabbcc');
assert.equal(tituloNuevo.styles.base.color, '#112233');
assert.equal(tituloNuevo.styles.mobile.color, '#aabbcc');
assert.equal(tituloNuevo.styles.mobile.fontFamily, 'system-ui, sans-serif');
assert.equal(botonNuevo.styles.base.background, 'linear-gradient(90deg, #112233, #aabbcc)');
assert.equal(botonNuevo.styles.base.border, '1px solid #112233');
assert.equal(botonNuevo.styles.base.color, '#1234');
assert.equal(botonNuevo.animation.focus.color, '#112233');
assert.equal(botonNuevo.styles.base.fontFamily, '"Courier New", monospace');
assert.equal(botonNuevo.content.href, '#abc');
assert.equal(fotoNueva.content.src, foto.content.src);
assert.equal(titulo.styles.base.color, '#ABC');
assert.equal(aplicarEstilosPagina(copia, [['#abc', 'red;display:none']], {}), 0);
console.log('OK paleta: equivalencias HEX, intercambio simultáneo, estados y cambios separados de títulos y texto');

const URL = pathToFileURL(resolve('dist/editor.html')).href;
const LS = 'editor-landings:pagina';
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  const el = (selector) => d.findElement(By.css(selector));
  const js = (code, ...args) => d.executeScript(code, ...args);
  const esperar = (fn) => d.wait(fn, 5000);
  const abrir = async () => {
    await (await el('#btn-pagina')).click();
    await (await el('[data-estilos-pagina]')).click();
    await d.wait(until.elementLocated(By.id('estilos-pagina')));
  };
  const delLienzo = () => js('return document.querySelector("#preview h1").style.color');
  const enPrevia = async (fn) => {
    await d.switchTo().frame(await el('#estilos-pagina iframe'));
    try { return await fn(); } finally { await d.switchTo().defaultContent(); }
  };
  const tituloPrevio = () => enPrevia(() => js('const h = document.querySelector("h1"); return h && [getComputedStyle(h).color, getComputedStyle(h).fontFamily, innerWidth]'));
  const cambios = async () => {
    const color = await el('[data-color="#aabbcc"]');
    await color.clear();
    await color.sendKeys('#005577');
    await (await el('select[name="titulos"] option[value="system-ui, sans-serif"]')).click();
    await esperar(async () => (await tituloPrevio())?.[0] === 'rgb(0, 85, 119)');
  };
  await d.manage().window().setRect({ width: 1360, height: 960 });
  await d.get(URL);
  const ejemplo = structuredClone(pagina);
  ejemplo.children[0].children.pop(); // El recorrido de interfaz no depende de red.
  await js('localStorage.setItem(arguments[0], arguments[1])', LS, JSON.stringify(ejemplo));
  await d.navigate().refresh();
  await abrir();
  assert.equal(await (await el('.ep-aplicar')).isEnabled(), false);
  const original = await delLienzo();
  await cambios();
  assert.deepEqual(await tituloPrevio(), ['rgb(0, 85, 119)', 'system-ui, sans-serif', 1120]);
  assert.equal(await delLienzo(), original);
  await (await el('.ep-original-btn')).click();
  await esperar(async () => (await tituloPrevio())?.[0] === original);
  await (await el('.ep-original-btn')).click();
  await (await el('[data-vista="mobile"]')).click();
  await esperar(async () => (await tituloPrevio())?.[2] === 390);
  assert.deepEqual(await tituloPrevio(), ['rgb(17, 34, 51)', 'system-ui, sans-serif', 390]);
  await (await el('.ep-restaurar')).click();
  await esperar(async () => (await tituloPrevio())?.[1] === 'Georgia, serif');
  assert.equal(await (await el('.ep-aplicar')).isEnabled(), false);
  await (await el('.ep-cancelar')).click();
  await esperar(async () => !await js('return Boolean(document.querySelector("#estilos-pagina"))'));
  assert.equal(await delLienzo(), original);
  assert.equal(await (await el('#btn-undo')).isEnabled(), false);
  await abrir();
  await cambios();
  await (await el('.ep-aplicar')).click();
  assert.equal(await delLienzo(), 'rgb(0, 85, 119)');
  assert.equal(await js('return document.querySelector("#preview h1").style.fontFamily'), 'system-ui, sans-serif');
  await (await el('#btn-undo')).click();
  assert.equal(await delLienzo(), original);
  assert.equal(await (await el('#btn-undo')).isEnabled(), false);
  await (await el('#btn-redo')).click();
  await esperar(async () => (await js('return JSON.parse(localStorage.getItem(arguments[0])).children[0].children[0].styles.base.color', LS)) === '#005577');
  await d.navigate().refresh();
  assert.equal(await delLienzo(), 'rgb(0, 85, 119)');
  console.log('OK Estilos de página: vista real en ambos anchos, original, descarte, aplicación, un deshacer y persistencia');
} finally {
  await d.quit();
}
