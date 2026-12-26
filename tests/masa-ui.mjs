// Prueba en Firefox real de PÁGINAS EN MASA (ui/masa.js), con la landing del café como plantilla. Una sola pantalla:
// columnas ya conectadas al abrir, escribir y pegar en la hoja (celdas en rojo, la línea de ayuda), la vista previa de la
// fila, «+ Columna» (conectar y renombrar), pedir los datos a una IA (emparejar columnas), quitar columna, móvil, ZIP,
// deshacer desde el editor y la página vacía. Ejecutar: node tests/masa-ui.mjs  (necesita dist/editor.html: npm run build)
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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
const columnasVistas = () => d.executeScript('return [...document.querySelectorAll("#lotes .lt-colnombre")].map((e) => e.firstChild.textContent.trim())');
const celda = (f, c) => $(`#lotes [data-f="${f}"][data-c="${c}"]`);
const srcdoc = () => d.executeScript('return document.getElementById("lt-frame").srcdoc');
const puntos = () => d.executeScript('return [...document.querySelectorAll("#lotes .lt-punto")].map((e) => e.className.replace("lt-punto", "").trim())');
/** Pega un bloque de celdas (como al copiar de una hoja de cálculo) en una celda de la hoja. Firefox no deja leer un
 *  DataTransfer sintético (getData da ''), así que el evento lleva un clipboardData propio. */
const pegar = (f, c, texto) => d.executeScript(`const i = document.querySelector('#lotes [data-f="${f}"][data-c="${c}"]'); i.focus();
  const ev = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(ev, 'clipboardData', { value: { getData: () => arguments[0] } });
  i.dispatchEvent(ev);`, texto);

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
  await d.manage().window().setRect({ width: 1400, height: 900 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript('localStorage.clear(); localStorage.setItem("editor-landings:pagina", arguments[0])', PAGINA);
  await d.get(url); await esperar(1000);
  await d.executeScript(`window.__err=[];addEventListener('error',e=>__err.push(e.message));window.confirm=()=>true;document.querySelectorAll('.toast,#toast-ia').forEach(t=>t.remove())`);

  // ---- abrir: ya viene con lo típico conectado, y la página del editor no cambia ----
  await $('#menu-archivo summary').click(); await esperar(150);
  v((await $('#btn-masa').getText()).includes('Páginas en masa'), 'el menú Archivo tiene "Páginas en masa…"');
  await $('#btn-masa').click(); await esperar(500);
  v(await d.executeScript('return !!document.getElementById("lotes")'), 'abre a pantalla completa');
  v((await columnasVistas()).join() === 'nombre,titulo,subtitulo,foto,whatsapp', 'trae conectado lo típico: ' + (await columnasVistas()).join(', '));
  let p = await guardada();
  v(p.content.lotes.columnas.length === 5 && !JSON.stringify(p).includes('{{'), 'las conexiones se guardan en la página, que no lleva huecos');
  v(JSON.stringify(p).includes('"Café de Barva"'), 'los textos de la plantilla siguen ahí');
  v((await $('#lt-cual').getText()).includes('plantilla') && sinEtiquetas(await srcdoc()).includes('Café de Barva'), 'sin datos, la vista previa es la plantilla');
  v(!(await $('#lt-zip').isEnabled()), 'sin filas, el ZIP está apagado');
  v((await celda(0, 'titulo').getAttribute('placeholder')) === 'Café de Barva', 'la celda vacía enseña lo de la plantilla en gris');

  // ---- escribir y pegar ----
  await celda(0, 'nombre').sendKeys('Ñandú'); await esperar(300);
  v((await $$('#lotes .lt-hoja tbody tr')).length === 2, 'al escribir en la última fila aparece otra libre debajo');
  v(await d.executeScript(`const f=document.querySelectorAll('#lotes .lt-hoja tbody tr');document.activeElement.blur();const ph=getComputedStyle(f[1].querySelector('input'),'::placeholder').color;return !f[0].classList.contains('vacia')&&f[1].classList.contains('vacia')&&f[1].querySelector('.lt-n').title!==''&&(ph==='transparent'||ph==='rgba(0, 0, 0, 0)')`), 'la fila vacía se ve vacía (sin el gris de la plantilla) y dice que no sale página');
  await celda(0, 'nombre').click();
  v((await puntos())[0] === 'aviso', 'fila con celdas vacías: punto ámbar (usa algo de la plantilla)');
  v(await d.executeScript('return document.activeElement.dataset.c === "nombre" && document.activeElement.value === "Ñandú"'), 'el foco sigue en la celda tras repintar');
  await esperar(500);
  v((await $('#lt-cual').getText()).includes('01-nandu.html') && (await srcdoc()).includes('Ñandú'), 'la vista previa enseña esa fila: ' + await $('#lt-cual').getText());
  await pegar(1, 'nombre', 'Doña Rosa\tSoda Doña Rosa de Heredia centro norte\t\tnofoto\t123\nLa Cigüeña\tPastelería La Cigüeña\t\t\t50633334444\n');
  await esperar(400);
  v((await $$('#lotes .lt-hoja tbody tr')).length === 4, 'pegar desde una hoja de cálculo reparte las filas (y deja una libre)');
  v((await $$('#lotes .lt-hoja td.mal')).length === 3, 'en rojo: título largo, foto y WhatsApp que no valen');
  v((await puntos()).slice(0, 3).join() === 'aviso,mal,aviso', 'puntos por fila: ' + (await puntos()).join(','));
  v((await $('#lt-resumen').getText()).includes('3 páginas') && (await $('#lt-resumen').getText()).includes('1 con problemas'), 'arriba: ' + await $('#lt-resumen').getText());
  const t1 = celda(1, 'titulo');
  await t1.click(); await esperar(150);
  const info = await $('#lt-celda').getText();
  v(info.includes('38 de 25 caracteres') && info.includes('Hero › Título'), 'la línea de abajo cuenta y dice dónde sale: ' + info);
  v((await $('#lt-problemas').getText()).includes('foto'), 'junto a la vista previa, los problemas de esa fila');
  await t1.clear(); await t1.sendKeys('Soda Doña Rosa'); await esperar(150);
  v(!(await d.executeScript('return document.querySelector(\'#lotes [data-f="1"][data-c="titulo"]\').parentElement.classList.contains("mal")')), 'al arreglarla deja de estar en rojo');
  await esperar(400);
  v(JSON.parse(await d.executeScript('return localStorage.getItem("editor-landings:lotes")')).porPagina[(await guardada()).id].hoja.filas[1].titulo === 'Soda Doña Rosa', 'la hoja se guarda sola (con su página)');

  // ---- pegar texto normal y «Copiar a todas las filas» ----
  const prosa = await d.executeScript(`const i = document.querySelector('#lotes [data-f="0"][data-c="subtitulo"]'); i.focus();
    const ev = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(ev, 'clipboardData', { value: { getData: () => arguments[0] } });
    i.dispatchEvent(ev); return ev.defaultPrevented;`, 'Pan de masa madre, café y repostería.\nTodos los días.\n');
  v(!prosa, 'pegar un texto con comas y saltos de línea lo pega el navegador en la celda (no lo reparte)');
  await celda(0, 'subtitulo').click(); await celda(0, 'subtitulo').sendKeys('Pan recién hecho cada mañana en el barrio.'); await esperar(150);
  await $('#lt-celda [data-copiar]').click(); await esperar(300);
  const subs = await d.executeScript('return [...document.querySelectorAll(\'#lotes [data-c="subtitulo"]\')].map((i) => i.value)');
  v(subs.join('|') === 'Pan recién hecho cada mañana en el barrio.|Pan recién hecho cada mañana en el barrio.|Pan recién hecho cada mañana en el barrio.|', '«Copiar a todas las filas» la pone en todas las páginas (no en la fila libre)');

  // ---- + Columna: conectar otro sitio y renombrarla ----
  await $('#lt-col-nueva').click(); await esperar(250);
  await $('#lt-pop-filtro').sendKeys('segunda'); await esperar(250);
  await $('#lt-pop [data-k]').click(); await esperar(300);
  v((await columnasVistas()).includes('segunda_linea'), 'marcar un sitio crea su columna (segunda_linea)');
  // (Selenium: clear() lanza un «change» con el campo vacío y la lista se repinta; se escribe el valor directamente)
  await d.executeScript('const i = document.getElementById("lt-pop-nombre"); i.value = "Línea 2"; i.dispatchEvent(new Event("change"))'); await esperar(300);
  v((await columnasVistas()).includes('linea_2') && (await guardada()).content.lotes.columnas.some((c) => c.col === 'linea_2'), 'renombrar la columna (y se normaliza: Línea 2 → linea_2)');
  await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(150);
  v(await d.executeScript('return document.getElementById("lt-pop").hidden && !!document.getElementById("lotes")'), 'Esc cierra la lista, no la pantalla');

  // ---- pedir los datos a una IA: emparejar columnas con otro nombre ----
  await $('#lt-ia').click(); await esperar(200);
  const instruccion = await $('#lt-ia-txt').getAttribute('value');
  v(instruccion.includes('nombre;titulo;subtitulo;foto;whatsapp;linea_2') && /Máximo 25 caracteres/.test(instruccion), 'la instrucción trae las columnas exactas y los máximos');
  const borrador = instruccion.replace('[pega aquí un párrafo por negocio]', 'La Esquina es una panadería de Heredia.');
  await d.executeScript(`
    const campo = document.querySelector('#lt-ia-txt');
    campo.value = arguments[0];
    campo.dispatchEvent(new Event('input'));
  `, borrador);
  v(await $('#lt-ia-txt').isEnabled() && !(await $('#lt-ia-txt').getAttribute('readonly')), 'la instrucción de IA es editable');
  await $('#lt-ia-cerrar').click();
  await $('#lt-ia').click();
  v((await $('#lt-ia-txt').getAttribute('value')) === borrador, 'la instrucción editada se conserva al volver a abrir el panel');
  await $('#lt-ia-restablecer').click();
  v((await $('#lt-ia-txt').getAttribute('value')) === instruccion, 'Restablecer recupera la instrucción de la plantilla');
  await d.executeScript('document.getElementById("lt-ia-resp").value = arguments[0]', 'Claro, aquí está:\n```\nNombre del negocio;Teléfono;titulo;notas\nLa Esquina;50622223333;Panadería La Esquina;abre domingos\n```');
  await $('#lt-ia-ok').click(); await esperar(400);
  const filasAhora = await d.executeScript('return [...document.querySelectorAll("#lotes .lt-hoja tbody tr")].map((tr) => tr.querySelector("[data-c=nombre]").value)');
  v(filasAhora.join() === 'Ñandú,Doña Rosa,La Cigüeña,La Esquina,', 'pegar la respuesta añade al final: ' + filasAhora.join(','));
  v((await celda(3, 'whatsapp').getAttribute('value')) === '50622223333', '«Teléfono» se emparejó solo con whatsapp');
  v(await d.executeScript('return [...document.querySelectorAll("#lotes .lt-hoja th.sin .lt-colnombre")].some((e) => e.textContent.includes("notas"))'), '«notas» queda sin conectar (no cambia nada)');
  await $('#lotes [data-quitarcol="notas"]').click(); await esperar(250);
  v(!(await columnasVistas()).includes('notas'), 'quitar una columna');

  // ---- vista previa: escritorio a 1280 reducido, móvil a 390 ----
  v(await d.executeScript('const f = document.getElementById("lt-frame"); return f.style.width === "1280px" && f.style.transform.startsWith("scale(")'), 'escritorio: la página se dibuja a 1280 px y se reduce para caber');
  await $('#lt-mov').click(); await esperar(200);
  v(await d.executeScript('return Math.round(document.getElementById("lt-frame").getBoundingClientRect().width) === 390'), 'móvil: 390 px');
  await $('#lt-esc').click();

  // ---- la cuarta página se puede bajar sola y también va en el ZIP ----
  await celda(3, 'nombre').click();
  const descarga = await d.executeScript(`
    const click = HTMLAnchorElement.prototype.click;
    let nombre;
    HTMLAnchorElement.prototype.click = function () { nombre = this.download; };
    try { document.querySelector('#lt-una').click(); }
    finally { HTMLAnchorElement.prototype.click = click; }
    return nombre;
  `);
  v(descarga === '04-la-esquina.html', 'la cuarta página se puede descargar por separado');
  // Se intercepta el Blob del ZIP y se abre aquí.
  await d.executeScript(`window.__zip=null;const o=URL.createObjectURL;URL.createObjectURL=(b)=>{if(b.type==='application/zip')b.arrayBuffer().then(a=>{let s='';new Uint8Array(a).forEach(x=>s+=String.fromCharCode(x));window.__zip=btoa(s)});return o(b)};`);
  v((await $('#lt-zip').getText()).includes('(4)'), 'el botón dice cuántas páginas salen (las filas vacías no cuentan)');
  await $('#lt-zip').click();
  let zip = null;
  for (let i = 0; i < 60 && !zip; i++) { await esperar(150); zip = await d.executeScript('return window.__zip'); }
  v(zip, 'se descarga un ZIP');
  const dentro = leerZip(Buffer.from(zip, 'base64'));
  v(Object.keys(dentro).join() === '01-nandu.html,02-dona-rosa.html,03-la-ciguena.html,04-la-esquina.html', 'una página por fila: ' + Object.keys(dentro).join(', '));
  v(Object.values(dentro).every((h) => /^<!doctype html>/i.test(h) && !h.includes('lotes')), 'páginas completas, sin las conexiones dentro');
  v(sinEtiquetas(dentro['02-dona-rosa.html']).includes('Soda Doña Rosa') && dentro['02-dona-rosa.html'].includes('wa.me/50600000000'), 'WhatsApp malo → el de la plantilla');
  v(dentro['02-dona-rosa.html'].includes('photo-1521017432531'), 'foto mala → la de la plantilla');
  v(dentro['03-la-ciguena.html'].includes('wa.me/50633334444'), 'cada página con su WhatsApp');

  // ---- quitar filas sin deslizar: la × está en el número; la tabla no salta; «Deshacer» ----
  const llenas = () => d.executeScript(`return [...document.querySelectorAll('#lotes .lt-hoja tbody tr')].filter(tr=>[...tr.querySelectorAll('input')].some(i=>i.value.trim())).length`);
  v(await d.executeScript(`const td=document.querySelector('#lotes .lt-hoja tbody td.lt-n');return getComputedStyle(td).position==='sticky'&&!document.querySelector('#lotes .lt-quitar')&&!!td.querySelector('.lt-x')`), 'la × de la fila está en el número (fijo a la izquierda), no en una columna al final');
  v(await d.executeScript(`const f=document.querySelectorAll('#lotes .lt-hoja tbody tr');return !f[f.length-1].querySelector('.lt-x')`), 'la fila libre del final no tiene × (no hay nada que quitar)');
  // «+ Añadir fila» añade una fila de verdad, y esa fila nueva (vacía, la última) SÍ tiene × (antes no: m3nt41 no podía quitarla)
  const nFilas = () => d.executeScript(`return document.querySelectorAll('#lotes .lt-hoja tbody tr').length`);
  const antesN = await nFilas();
  await $('#lt-fila-nueva').click(); await esperar(150);
  const conX = () => d.executeScript(`return [...document.querySelectorAll('#lotes .lt-hoja tbody tr')].map(f=>!!f.querySelector('.lt-x'))`);
  let xs = await conX();
  v((await nFilas()) === antesN + 1 && xs.at(-1) && xs.at(-2), '«+ Añadir fila» añade una fila, y la nueva y la libre de encima tienen ×: ' + xs.join());
  await $(`#lotes [data-quitar="${antesN}"]`).click(); await esperar(250);
  xs = await conX();
  v((await nFilas()) === antesN && !xs.at(-1), 'al quitarla vuelve a quedar una sola fila libre, sin ×');
  await d.executeScript(`document.getElementById('lt-deshacer').hidden=true`);
  v(await d.executeScript(`const c=getComputedStyle(document.querySelector('#lotes .lt-tabla-caja'));return c.colorScheme==='dark'&&parseFloat(c.paddingBottom)>=8`), 'barra de la tabla oscura y con hueco bajo la última fila');
  const x0 = await d.executeScript(`const c=document.querySelector('#lotes .lt-tabla-caja');c.scrollLeft=120;return c.scrollLeft`);
  await celda(3, 'titulo').click(); await esperar(100);
  v(await d.executeScript(`return getComputedStyle(document.querySelector('#lotes [data-quitar="3"]')).opacity==='1'`), 'en la fila donde estás, la × se ve');
  await d.executeScript(`document.querySelector('#lotes .lt-tabla-caja').scrollLeft=arguments[0]`, x0);
  await $('#lotes [data-quitar="3"]').click(); await esperar(250);
  v((await llenas()) === 3, 'la × quita la fila');
  v((await d.executeScript(`return document.querySelector('#lotes .lt-tabla-caja').scrollLeft`)) === x0, 'y la tabla no vuelve al principio (sigue deslizada en ' + x0 + ')');
  v((await $('#lt-deshacer').isDisplayed()) && (await $('#lt-deshacer').getText()).includes('Fila 4 quitada'), 'aviso con «Deshacer»: ' + await $('#lt-deshacer').getText());
  await $('#lt-deshacer button').click(); await esperar(250);
  v((await llenas()) === 4 && (await celda(3, 'nombre').getAttribute('value')) === 'La Esquina', 'Deshacer la devuelve');
  await $('#lt-vaciar').click(); await esperar(250);
  v((await llenas()) === 0 && !(await $$('#lt-vaciar')).length, '«Vaciar hoja» deja la hoja en blanco (y el botón se va)');
  await $('#lt-deshacer button').click(); await esperar(250);
  v((await llenas()) === 4, 'y Deshacer devuelve las 4 filas');
  v(await d.executeScript(`const c=document.querySelector('#lotes .lt-tabla-caja'),b=document.querySelector('#lotes .lt-bajo');return b.getBoundingClientRect().top-c.getBoundingClientRect().bottom<20`), '«+ Añadir fila» queda justo debajo de las filas (la barra de deslizar también)');

  // ---- cerrar, deshacer desde el editor ----
  await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(150);
  v(!(await d.executeScript('return !!document.getElementById("lotes")')), 'Esc cierra');
  await $('#btn-undo').click(); await esperar(150);
  const cols = (await guardada()).content.lotes.columnas.map((c) => c.col);
  v(cols.includes('segunda_linea') && !cols.includes('linea_2'), 'deshacer en el editor deshace el último cambio de columnas (el nombre)');

  // ---- una hoja por página: otra página empieza con la hoja vacía; al volver, vuelve la suya ----
  const conDatos = () => d.executeScript(`return [...document.querySelectorAll('#lotes .lt-hoja tbody tr')].filter(tr=>[...tr.querySelectorAll('input')].some(i=>i.value.trim())).length`);
  const abrirOtraVez = async (id) => {
    await d.executeScript('const p = JSON.parse(localStorage.getItem("editor-landings:pagina")); p.id = arguments[0]; localStorage.setItem("editor-landings:pagina", JSON.stringify(p))', id);
    await d.get(url); await esperar(800);
    await d.executeScript(`document.querySelectorAll('.toast,#toast-ia').forEach(t=>t.remove())`);
    await $('#menu-archivo summary').click(); await $('#btn-masa').click(); await esperar(400);
  };
  const idOriginal = (await guardada()).id;
  await abrirOtraVez('otrapagina1');
  v((await conDatos()) === 0 && (await $$('#lotes .lt-hoja tbody tr')).length === 1, 'otra página: la hoja empieza vacía (no arrastra las filas de la anterior)');
  await celda(0, 'nombre').sendKeys('Solo de esta'); await esperar(500);
  await abrirOtraVez(idOriginal);
  v((await conDatos()) === 4, 'al volver a la primera página vuelven sus 4 filas');
  await abrirOtraVez('otrapagina1');
  v((await celda(0, 'nombre').getAttribute('value')) === 'Solo de esta' && (await conDatos()) === 1, 'y la otra conserva la suya');
  // la hoja del formato de antes (una sola para todo) no se pierde: se la queda la página que abra Páginas en masa
  await d.executeScript('localStorage.setItem("editor-landings:lotes", JSON.stringify({ hoja: { columnas: [], filas: [{ nombre: "Vieja" }] } }))');
  await abrirOtraVez('otrapagina2');
  v((await celda(0, 'nombre').getAttribute('value')) === 'Vieja', 'la hoja guardada a la antigua aparece');
  await celda(0, 'titulo').sendKeys('x'); await esperar(500);
  v(await d.executeScript('const g = JSON.parse(localStorage.getItem("editor-landings:lotes")); return !!g.porPagina?.otrapagina2 && !g.hoja && !g.porPagina["*"]'), 'y se guarda ya con su página');
  await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(150);

  // ---- página vacía ----
  await d.executeScript('const p = JSON.parse(arguments[0]); p.children = []; delete p.content.lotes; localStorage.setItem("editor-landings:pagina", JSON.stringify(p))', PAGINA);
  await d.get(url); await esperar(800);
  await d.executeScript(`window.__err=[];addEventListener('error',e=>__err.push(e.message));document.querySelectorAll('.toast,#toast-ia').forEach(t=>t.remove())`);
  await $('#menu-archivo summary').click(); await $('#btn-masa').click(); await esperar(300);
  v((await $('#lotes .lt-vacia').getText()).includes('vacía'), 'con la página vacía, explica que primero hay que armarla');
  v((await guardada()).content.lotes === undefined, 'y no guarda conexiones en una página vacía');

  // ---- con el editor en inglés, las columnas que se proponen solas también van en inglés ----
  await d.executeScript('localStorage.setItem("editor-landings:idioma", "en"); localStorage.setItem("editor-landings:pagina", arguments[0])', PAGINA);
  await d.get(url); await esperar(800);
  await d.executeScript(`window.__err=[];addEventListener('error',e=>__err.push(e.message));document.querySelectorAll('.toast,#toast-ia').forEach(t=>t.remove())`);
  await $('#menu-archivo summary').click(); await $('#btn-masa').click(); await esperar(400);
  v((await columnasVistas()).join() === 'name,title,subtitle,photo,whatsapp', 'en inglés: ' + (await columnasVistas()).join(', '));
  v(await d.executeScript(`const t=document.querySelector('#lotes .lt-hoja thead').textContent;return t.includes('Hero › Title')&&!t.includes('Título')`), 'en inglés, «dónde sale» también: Hero › Title');
  mkdirSync('tests/out', { recursive: true });
  const archivoCSV = resolve('tests/out/masa-columnas-repetidas.csv');
  writeFileSync(archivoCSV, 'Name;Title;title\r\nNiebla;Visible title;Tab only title\r\n');
  await $('#lt-archivo').sendKeys(archivoCSV);
  await d.wait(async () => (await columnasVistas()).includes('title_2'), 5000);
  v((await celda(0, 'title').getAttribute('value')) === 'Visible title'
    && (await celda(0, 'title_2').getAttribute('value')) === 'Tab only title', 'al subir el CSV, conserva las dos columnas del mismo nombre');
  await $('#lotes [data-pop="title_2"]').click();
  const idPagina = (await guardada()).id;
  await $(`#lt-pop [data-k="${idPagina}:title"]`).click();
  await $('#lt-pop-ok').click();
  await d.wait(async () => (await srcdoc()).includes('<title>Tab only title</title>'), 5000);
  v(sinEtiquetas(await srcdoc()).includes('Visible title'), 'se pueden conectar por separado el título visible y el de la pestaña');
  await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(200);
  v(await d.executeScript(`const n=[...document.querySelectorAll('#arbol span[title]')].map(s=>s.textContent);return n.includes('Questions')&&n.includes('Testimonials')&&n.includes('Navbar')&&!n.some(x=>/Preguntas|Testimonios|Galería|Título/.test(x))`), 'en inglés, Capas enseña los nombres en inglés');
  v(await d.executeScript(`return JSON.parse(localStorage.getItem('editor-landings:pagina')).children.some(s=>JSON.stringify(s).includes('"name":"Título"'))`), 'y la página guardada no cambia (los nombres siguen igual por dentro)');
  v((await d.executeScript('return window.__err')).length === 0, 'sin errores de JavaScript');
  console.log(`\n${ok} comprobaciones OK`);
} finally { await d.quit(); }
