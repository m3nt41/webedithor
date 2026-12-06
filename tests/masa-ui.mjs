// Prueba en Firefox real de PÁGINAS EN MASA: menú Archivo → diálogo, huecos detectados, avisos de la hoja y el ZIP
// que se descarga (se abre aquí en Node y se mira por dentro).
// Ejecutar: node tests/masa-ui.mjs  (necesita dist/editor.html: npm run build)
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { Builder, By, Key } from 'selenium-webdriver';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
import { createPage, createNode, normalizePage } from '../src/core/tree.js';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
const $ = (c) => d.findElement(By.css(c));
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };

// La plantilla: un título con {{nombre}} y la página con {{ciudad}} en el título
const p = createPage();
p.content.title = '{{nombre}} · {{ciudad}}';
const s = createNode('section', { name: 'Hero' });
s.children.push(createNode('heading', { content: { text: 'Bienvenidos a {{nombre}}', level: 1 } }));
p.children.push(s);
const PLANTILLA = JSON.stringify(normalizePage(p));

/** ZIP → { nombre: texto } (lectura mínima de las cabeceras locales). */
function leerZip(b) {
  const out = {}; let q = 0;
  while (b.readUInt32LE(q) === 0x04034b50) {
    const m = b.readUInt16LE(q + 8), cs = b.readUInt32LE(q + 18), nl = b.readUInt16LE(q + 26), xl = b.readUInt16LE(q + 28);
    const datos = b.subarray(q + 30 + nl + xl, q + 30 + nl + xl + cs);
    out[b.subarray(q + 30, q + 30 + nl).toString('utf8')] = (m === 8 ? inflateRawSync(datos) : datos).toString('utf8');
    q += 30 + nl + xl + cs;
  }
  return out;
}

try {
  await d.manage().window().setRect({ width: 1300, height: 900 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript('localStorage.clear(); localStorage.setItem("editor-landings:pagina", arguments[0])', PLANTILLA);
  await d.get(url); await esperar(800);
  await d.executeScript(`window.__err=[];addEventListener('error',e=>__err.push(e.message));`);

  // 1. En el menú Archivo, y abre el diálogo con los huecos de la página
  await $('#menu-archivo summary').click(); await esperar(150);
  v((await $('#btn-masa').getText()).includes('Páginas en masa'), 'el menú Archivo tiene "Páginas en masa…"');
  await $('#btn-masa').click(); await esperar(200);
  v(await d.executeScript('return document.getElementById("dlg-masa").open'), 'abre el diálogo');
  v(!(await d.executeScript('return document.getElementById("menu-archivo").open')), 'el menú se cierra al elegir');
  const campos = await $('#dlg-masa .masa-campos').getText();
  v(campos.includes('{{nombre}}') && campos.includes('{{ciudad}}'), 'enseña los huecos de la página: ' + campos);
  v(!(await $('#dlg-masa-ok').isEnabled()), 'sin hoja, el botón de descargar está apagado');

  // 2. Una hoja con problemas: avisa antes de generar nada
  await $('#dlg-masa-txt').sendKeys('nombre;extra\nCafé Barva;x\n');
  await esperar(150);
  const aviso = await $('#dlg-masa-msg').getText();
  v(/Sale 1 página/.test(aviso) && aviso.includes('cafe-barva.html'), 'cuenta las páginas y enseña el nombre del archivo');
  v(aviso.includes('{{ciudad}}') && aviso.includes('extra'), 'avisa del hueco sin columna y de la columna que sobra');
  v(await $('#dlg-masa-ok').isEnabled(), 'con avisos (no errores) se puede descargar');

  // 3. Una hoja que no vale: error y botón apagado
  await d.executeScript('const t=document.getElementById("dlg-masa-txt");t.value="nombre;ciudad\\n";t.dispatchEvent(new Event("input"))');
  v(/no tiene filas/.test(await $('#dlg-masa-msg').getText()) && !(await $('#dlg-masa-ok').isEnabled()), 'sin filas: error y no deja descargar');

  // 4. La hoja buena: descarga un ZIP con una página por fila
  await d.executeScript(`const t=document.getElementById("dlg-masa-txt");t.value="nombre;ciudad\\nCafé Barva;San José\\nLa Esquina;Heredia\\n";t.dispatchEvent(new Event("input"));
    window.__zip=null;const o=URL.createObjectURL;URL.createObjectURL=(b)=>{b.arrayBuffer().then(a=>{let s="";new Uint8Array(a).forEach(x=>s+=String.fromCharCode(x));window.__zip=btoa(s)});return o(b)};`);
  v((await $('#dlg-masa-ok').getText()).includes('(2)'), 'el botón dice cuántas páginas salen');
  await $('#dlg-masa-ok').click();
  let zip = null;
  for (let i = 0; i < 40 && !zip; i++) { await esperar(150); zip = await d.executeScript('return window.__zip'); }
  v(zip, 'se descarga un ZIP');
  const dentro = leerZip(Buffer.from(zip, 'base64'));
  v(Object.keys(dentro).join() === 'cafe-barva.html,la-esquina.html', 'una página por fila: ' + Object.keys(dentro).join(', '));
  v(dentro['cafe-barva.html'].includes('<title>Café Barva · San José</title>') && dentro['la-esquina.html'].includes('La Esquina'), 'cada página con sus datos');
  v(await d.executeScript('const t=document.getElementById("toast-ia");return !!t&&!t.hidden&&/2 páginas/.test(t.textContent)'), 'aviso "2 páginas descargadas"');
  v(!(await d.executeScript('return !!document.getElementById("dlg-masa")?.open')), 'el diálogo se cierra');

  // 5. Esc cierra y la página (la plantilla) no cambió
  await $('#menu-archivo summary').click(); await $('#btn-masa').click(); await esperar(150);
  await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(150);
  v(!(await d.executeScript('return !!document.getElementById("dlg-masa")?.open')), 'Esc cierra el diálogo');
  const guardada = await d.executeScript('return JSON.parse(localStorage.getItem("editor-landings:pagina")).content.title');
  v(guardada === '{{nombre}} · {{ciudad}}', 'la plantilla sigue igual');
  v((await d.executeScript('return window.__err')).length === 0, 'sin errores de JavaScript');
  console.log(`\n${ok} comprobaciones OK`);
} finally { await d.quit(); }
