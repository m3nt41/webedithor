// Prueba en Firefox real de PÁGINAS EN MASA (ui/masa.js), con la landing del café como plantilla:
// 1 · Qué cambia (marcar casillas, renombrar, WhatsApp, deshacer), 2 · Datos (pegar la respuesta de una IA, celdas en
// rojo, arreglar una celda, la instrucción para la IA), 3 · Resultado (vista previa, móvil, ZIP abierto aquí en Node).
// Ejecutar: node tests/masa-ui.mjs  (necesita dist/editor.html: npm run build)
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { Builder, By, Key } from 'selenium-webdriver';
import { opcionesFirefox } from '../tools/lib-tests.mjs';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
const $ = (c) => d.findElement(By.css(c));
const $$ = (c) => d.findElements(By.css(c));
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const PAGINA = JSON.stringify(JSON.parse(readFileSync('docs/demo-cafe.json', 'utf8')).page);
const sinEtiquetas = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' '); // el título se anima por palabras: va troceado en <span>
const guardada = async () => { await esperar(700); return d.executeScript('return JSON.parse(localStorage.getItem("editor-landings:pagina"))'); }; // el autoguardado espera un poco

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
/** Marca la casilla cuyo elemento empieza por `que` (en la tabla de «Qué cambia»). */
const marcar = (que) => d.executeScript(`const tr = [...document.querySelectorAll('#lotes .lt-casillas tbody tr')]
  .find((t) => t.querySelector('.lt-que')?.textContent.trim().startsWith(arguments[0])); tr.querySelector('[data-chk]').click();`, que);

try {
  await d.manage().window().setRect({ width: 1400, height: 900 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript('localStorage.clear(); localStorage.setItem("editor-landings:pagina", arguments[0])', PAGINA);
  await d.get(url); await esperar(1000);
  await d.executeScript(`window.__err=[];addEventListener('error',e=>__err.push(e.message));document.querySelectorAll('.toast,#toast-ia').forEach(t=>t.remove())`);

  // ---- abrir ----
  await $('#menu-archivo summary').click(); await esperar(150);
  v((await $('#btn-masa').getText()).includes('Páginas en masa'), 'el menú Archivo tiene "Páginas en masa…"');
  await $('#btn-masa').click(); await esperar(300);
  v(await d.executeScript('return !!document.getElementById("lotes")'), 'abre el espacio de trabajo a pantalla completa');
  v(await d.executeScript('return document.querySelector("#lotes [data-paso=plantilla]").classList.contains("activo")'), 'sin nada marcado, empieza en «Qué cambia»');
  v(!(await $('#lt-a-datos').isEnabled()), 'sin columnas, «Siguiente» está apagado');

  // ---- 1 · Qué cambia ----
  const textos = await d.executeScript('return [...document.querySelectorAll("#lotes .lt-que")].map((e) => e.textContent.trim())');
  v(textos.some((x) => x.startsWith('Foto de fondo')) && textos.some((x) => x.startsWith('Título')), 'lista la foto de fondo y los títulos');
  v(!textos.some((x) => x.includes('destino del botón')), 'los enlaces están escondidos por defecto');
  await marcar('Logo'); await esperar(150);
  await marcar('Título título principal'); await esperar(150);
  await marcar('Foto de fondo'); await esperar(150);
  let p = await guardada();
  const hero = p.children.find((s) => s.name === 'Hero');
  v(hero.styles.base.fondoImagen === '{{foto_fondo}}', 'la foto de fondo pasa a {{foto_fondo}} en la página de verdad');
  v(p.content.lotes?.columnas?.titulo?.ejemplo === 'Café de Barva' && p.content.lotes.columnas.titulo.limite === 25, 'guarda el ejemplo y el límite dentro de la página');
  // renombrar logo → nombre
  await d.executeScript(`const i = [...document.querySelectorAll('#lotes [data-col]')].find((x) => x.value === 'logo'); i.value = 'Nombre'; i.dispatchEvent(new Event('change'));`);
  await esperar(150);
  p = await guardada();
  v(JSON.stringify(p).includes('{{nombre}}') && !JSON.stringify(p).includes('{{logo}}'), 'renombrar la columna cambia el hueco (y la normaliza: Nombre → nombre)');
  await $('#lt-wa').click(); await esperar(150);
  v((await guardada()).content.lotes.whatsapp === true, 'el WhatsApp que cambia se guarda en la página');
  v((await $('#lotes .lt-resumen').getText()).includes('4 columnas'), 'cuenta 4 columnas (nombre, titulo, foto_fondo, whatsapp)');
  await $('#lt-solo').click(); await esperar(150);
  v((await $$('#lotes .lt-casillas tbody tr.cambia')).length === 3, '«Solo lo que cambia» deja las 3 casillas marcadas');

  // deshacer desde el editor: la casilla vuelve a su texto
  await $('#lt-cerrar').click(); await esperar(200);
  v(!(await d.executeScript('return !!document.getElementById("lotes")')), '«Volver al editor» cierra');
  await $('#btn-undo').click(); await esperar(150);
  v(!(await guardada()).content.lotes.whatsapp, 'deshacer en el editor deshace lo del WhatsApp');
  await $('#btn-redo').click(); await esperar(150);

  // ---- 2 · Datos ----
  await $('#menu-archivo summary').click(); await $('#btn-masa').click(); await esperar(300);
  v(await d.executeScript('return document.querySelector("#lotes [data-paso=datos]").classList.contains("activo")'), 'con columnas y sin filas, abre en «Datos»');
  await $('#lt-ia').click(); await esperar(150);
  const instruccion = await $('#lt-ia-txt').getAttribute('value');
  v(instruccion.includes('nombre;foto_fondo;titulo;whatsapp') && /Máximo 25 caracteres/.test(instruccion), 'la instrucción para la IA trae las columnas exactas y los máximos');
  await $('#lt-pegar').click(); await esperar(150);
  const respuestaIA = 'Claro, aquí tienes:\n```csv\nnombre;titulo;foto_fondo;whatsapp\nBarva;Café de Barva;https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1600;50688881111\n'
    + 'La Esquina;Panadería La Esquina de Heredia centro;nofoto;50622223333\nDoña Rosa;Soda Doña Rosa;;123\n```';
  await d.executeScript('document.getElementById("lt-pegar-txt").value = arguments[0]', respuestaIA);
  await $('#lt-pegar-ok').click(); await esperar(300);
  v((await $$('#lotes .lt-hoja tbody tr')).length === 3, 'lee las 3 filas de la respuesta de la IA (sin ``` ni la frase de antes)');
  v((await $$('#lotes .lt-hoja td.mal')).length === 3, 'marca en rojo las 3 celdas con problemas (título largo, foto y WhatsApp)');
  v((await $('#lt-resumen-datos').getText()).includes('3 celdas con problemas'), 'el resumen las cuenta');
  const celda = await $('#lotes [data-f="1"][data-c="titulo"]');
  await celda.click(); await esperar(100);
  const info = await $('#lt-celda').getText();
  v(info.includes('38 de 25 caracteres') && info.includes('Hero › Título'), 'la línea de abajo cuenta los caracteres y dice dónde sale: ' + info);
  await celda.clear(); await celda.sendKeys('La Esquina'); await esperar(150);
  v(!(await d.executeScript('return document.querySelector(\'#lotes [data-f="1"][data-c="titulo"]\').parentElement.classList.contains("mal")')), 'al arreglarla, deja de estar en rojo (sin perder el foco)');
  v(await d.executeScript('return document.activeElement.dataset.c === "titulo"'), 'el foco sigue en la celda');
  await esperar(400);
  v(JSON.parse(await d.executeScript('return localStorage.getItem("editor-landings:lotes")')).hoja.filas[1].titulo === 'La Esquina', 'la hoja se guarda sola');

  // ---- 3 · Resultado ----
  await $('#lt-a-resultado').click(); await esperar(600);
  const puntos = await d.executeScript('return [...document.querySelectorAll("#lotes .lt-punto")].map((e) => e.className.replace("lt-punto", "").trim())');
  v(puntos.join() === 'bien,mal,mal', 'lista de páginas con su estado: ' + puntos.join(', '));
  const src = await d.executeScript('return document.getElementById("lt-frame").srcdoc');
  v(sinEtiquetas(src).includes('Café de Barva') && src.includes('photo-1495474472287') && !src.includes('{{'), 'la vista previa es la página rellena (título y foto), sin huecos');
  await $('#lt-sig').click(); await esperar(400);
  const src2 = await d.executeScript('return document.getElementById("lt-frame").srcdoc');
  v(sinEtiquetas(src2).includes('La Esquina') && src2.includes('wa.me/50622223333'), 'la siguiente página con sus datos y su WhatsApp');
  v(src2.includes('photo-1521017432531'), 'la foto que no valía usa la de la plantilla');
  v((await $('#lotes .lt-problemas').getText()).includes('foto_fondo'), 'dice qué problemas tiene esa página');
  await $('#lt-mov').click(); await esperar(200);
  v(await d.executeScript('return document.getElementById("lt-frame").getBoundingClientRect().width === 390'), 'Móvil: la vista previa mide 390 px');

  // el ZIP (se intercepta el Blob y se abre aquí)
  await d.executeScript(`window.__zip=null;const o=URL.createObjectURL;URL.createObjectURL=(b)=>{if(b.type==='application/zip')b.arrayBuffer().then(a=>{let s='';new Uint8Array(a).forEach(x=>s+=String.fromCharCode(x));window.__zip=btoa(s)});return o(b)};`);
  v((await $('#lt-zip').getText()).includes('(3)'), 'el botón dice cuántas páginas salen');
  await $('#lt-zip').click();
  let zip = null;
  for (let i = 0; i < 60 && !zip; i++) { await esperar(150); zip = await d.executeScript('return window.__zip'); }
  v(zip, 'se descarga un ZIP');
  const dentro = leerZip(Buffer.from(zip, 'base64'));
  v(Object.keys(dentro).join() === 'barva.html,la-esquina.html,dona-rosa.html', 'una página por fila: ' + Object.keys(dentro).join(', '));
  v(Object.values(dentro).every((h) => !h.includes('{{') && /^<!doctype html>/i.test(h)), 'ninguna página lleva huecos sin rellenar');
  v(sinEtiquetas(dentro['dona-rosa.html']).includes('Soda Doña Rosa') && dentro['dona-rosa.html'].includes('wa.me/50600000000'), 'WhatsApp malo → el de la plantilla');

  // ---- cerrar ----
  await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(150);
  v(!(await d.executeScript('return !!document.getElementById("lotes")')), 'Esc cierra');
  v((await d.executeScript('return window.__err')).length === 0, 'sin errores de JavaScript');
  console.log(`\n${ok} comprobaciones OK`);
} finally { await d.quit(); }
