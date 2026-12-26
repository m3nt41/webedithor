// PÁGINAS EN MASA (menú Archivo): UNA pantalla, sin pasos.
//   Izquierda → la hoja: cada fila es una página y cada columna cambia un sitio de la plantilla (su cabecera dice dónde).
//               La primera vez ya trae conectado lo típico (nombre, título, subtítulo, foto, WhatsApp: columnasAuto).
//               «+ Columna» o un clic en una cabecera abre la lista de sitios de la página para conectar (como Canva).
//               Celda vacía = lo de la plantilla (placeholder gris). Lo que no cabe o no vale, en rojo, al momento.
//               Se escribe a mano, se pega desde una hoja de cálculo, se sube un CSV o se le piden los datos a una IA.
//   Derecha   → la página de la fila donde estás, tal cual saldrá (el HTML exportado real), en escritorio o móvil.
//   Arriba    → Descargar ZIP con una página por fila.
// La plantilla es la página del editor y NO se toca: las conexiones van en page.content.lotes (con deshacer, viajan en
// su .json) y la hoja se guarda en este navegador (localStorage). La lógica vive en core/masa.js.

import { t as tr } from '../i18n/index.js';
import { getState, subscribe, mutate } from '../core/store.js';
import {
  casillasDe, columnasDe, columnasAuto, lotesDe, grupoDe, sugerirColumna, clave, emparejar,
  leerCSV, celdasDe, extraerCSV, escribirCSV, revisarHoja, filaVacia, nombresDeArchivo, paginaDeFila, generarPaginas,
  esDemo, CONTACTO_EMPRESAS,
  crearZip, instruccionIA, MAX_FILAS,
} from '../core/masa.js';
import { descargar } from '../export/exporter.js';
import { conPuente } from './vistaprevia.js';
import { toast } from './plania.js';

const GUARDADO = 'editor-landings:lotes';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const corto = (s, n = 60) => { const x = String(s ?? '').replace(/\s+/g, ' ').trim(); return x.length > n ? `${x.slice(0, n - 1)}…` : x; };

// ---- la hoja (se guarda sola en este navegador, UNA POR PÁGINA) ----
// hoja.columnas = columnas que trajo la hoja y no están conectadas (se ven detrás de las conectadas); hoja.filas = datos.
// En localStorage: { porPagina: { <id de la página>: { hoja, t } } }. Así «Página nueva» empieza con la hoja vacía y,
// si vuelves a una página (deshacer, abrir su .json), vuelve su hoja. Se guardan las MAX_HOJAS usadas más recientes.
const MAX_HOJAS = 20;
const VIEJA = '*'; // la hoja del formato de antes (una sola, sin página): se la queda la primera página que abra Páginas en masa
function leerTodo() {
  try {
    const g = JSON.parse(localStorage.getItem(GUARDADO) ?? 'null');
    if (g?.porPagina && typeof g.porPagina === 'object') return g.porPagina;
    if (g?.hoja && typeof g.hoja === 'object') return { [VIEJA]: { hoja: g.hoja, t: 0 } };
  } catch { /* guardado roto: se empieza de cero */ }
  return {};
}
function limpiarHoja(h) {
  if (!h || typeof h !== 'object') return { columnas: [], filas: [] };
  return { columnas: Array.isArray(h.columnas) ? h.columnas.map(clave).filter(Boolean) : [], filas: Array.isArray(h.filas) ? h.filas.filter((f) => f && typeof f === 'object' && !Array.isArray(f)) : [] };
}
function cargar(id) {
  const todo = leerTodo();
  return { id, hoja: limpiarHoja(todo[id]?.hoja ?? todo[VIEJA]?.hoja) };
}
let estado = { id: null, hoja: { columnas: [], filas: [] } };
let temporizador = 0;
function guardarYa() {
  clearTimeout(temporizador); temporizador = 0;
  if (!estado.id) return;
  const todo = leerTodo();
  delete todo[VIEJA];
  todo[estado.id] = { hoja: estado.hoja, t: Date.now() };
  const ids = Object.keys(todo).sort((x, y) => (todo[y].t ?? 0) - (todo[x].t ?? 0));
  for (const id of ids.slice(MAX_HOJAS)) delete todo[id];
  try { localStorage.setItem(GUARDADO, JSON.stringify({ porPagina: todo })); } catch { /* sin sitio */ }
}
const guardar = () => { clearTimeout(temporizador); temporizador = setTimeout(guardarYa, 300); };
/** Si la página ya no es la de la hoja (página nueva, deshacer, abrir otro .json), se cambia a la hoja de esa página. */
function hojaDeEstaPagina() {
  const id = getState().page.id;
  if (estado.id === id) return false;
  if (estado.id && temporizador) guardarYa();
  estado = cargar(id);
  filaVista = 0;
  borradorIA = null;
  return true;
}

let capa = null;
let desuscribir = null;
let filaVista = 0;       // la fila cuya página se ve a la derecha
let movil = false;
let iaAbierta = false;
let borradorIA = null;   // la instrucción editada sobrevive al repintado de la hoja
let pop = null;          // la lista para conectar: { col (null = columna nueva), filtro, verEnlaces, ancla }
let tVista = 0;
let vigia = null;        // ResizeObserver del escenario: reescala la vista previa si cambia el tamaño
const ANCHO_ESCRITORIO = 1280; // la vista de escritorio se dibuja a este ancho y se reduce para caber (miniatura fiel)

const page = () => getState().page;
const columnas = () => columnasDe(page(), estado.hoja.columnas);
const filas = () => estado.hoja.filas;
const vacia = () => !(page().children ?? []).length;
/** Siempre queda una fila vacía al final para escribir la siguiente página (como la fila libre de una hoja de cálculo). */
function filaLibreAlFinal(cols) {
  const fs = filas();
  if (!fs.length || !filaVacia(cols, fs.at(-1))) fs.push({});
}

/** Cambia las conexiones de la página (dentro de un mutate: va al historial de deshacer). */
function tocarLotes(fn) {
  mutate((p) => {
    const l = lotesDe(p);
    fn(l);
    p.content.lotes = { columnas: l };
  });
}

export function abrirDialogoMasa() {
  if (capa) return capa;
  estado = { id: null, hoja: { columnas: [], filas: [] } }; // se relee del guardado (por si otra pestaña lo cambió)
  hojaDeEstaPagina();
  // la primera vez, la hoja ya viene con lo típico conectado (no toca lo que se ve: solo guarda las conexiones)
  if (!vacia() && page().content?.lotes === undefined) tocarLotes((l) => { l.push(...columnasAuto(page())); });
  capa = document.createElement('div');
  capa.id = 'lotes';
  capa.setAttribute('role', 'dialog');
  capa.setAttribute('aria-modal', 'true');
  capa.setAttribute('aria-labelledby', 'lt-titulo');
  capa.innerHTML = `
    <header class="lt-barra">
      <h2 id="lt-titulo">${tr('masa.titulo')} <span class="lt-beta">beta</span></h2>
      ${esDemo() ? `<span class="lt-demo">${tr('masa.demoEmpresas')}
        <a href="https://wa.me/${CONTACTO_EMPRESAS.whatsapp}?text=${encodeURIComponent(tr('masa.demoMensaje'))}" target="_blank" rel="noopener">WhatsApp</a> ·
        <a href="mailto:${CONTACTO_EMPRESAS.correo}?subject=${encodeURIComponent(tr('masa.demoAsunto'))}">${tr('masa.demoCorreo')}</a></span>` : ''}
      <span class="lt-acciones">
        <button type="button" id="lt-subir">${tr('masa.subir')}</button>
        <button type="button" id="lt-ia" aria-expanded="false">${tr('masa.pedirIA')}</button>
        <button type="button" id="lt-bajar-csv">${tr('masa.bajarCSV')}</button>
      </span>
      <span class="espacio"></span>
      <span class="lt-resumen" id="lt-resumen" aria-live="polite"></span>
      <button type="button" class="primario" id="lt-zip"></button>
      <button type="button" id="lt-cerrar">${tr('masa.volver')}</button>
    </header>
    <div class="lt-cuerpo">
      <section class="lt-izq"></section>
      <section class="lt-der">
        <div class="lt-herr">
          <span class="lt-cual" id="lt-cual"></span>
          <span class="espacio"></span>
          <span class="grupo" role="group" aria-label="${tr('previa.modo')}">
            <button type="button" class="vista" id="lt-esc">${tr('comun.escritorio')}</button>
            <button type="button" class="vista" id="lt-mov">${tr('comun.movil')}</button>
          </span>
          <button type="button" id="lt-una">${tr('masa.bajarUna')}</button>
        </div>
        <ul class="lt-problemas" id="lt-problemas" hidden></ul>
        <div class="lt-escenario"><iframe id="lt-frame" title="${tr('masa.marco')}" sandbox="allow-scripts"></iframe></div>
      </section>
    </div>
    <div class="lt-pop" id="lt-pop" role="dialog" aria-modal="false" hidden></div>
    <div class="lt-deshacer" id="lt-deshacer" role="status" hidden></div>
    <input type="file" id="lt-archivo" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values" hidden>`;
  document.body.append(capa);
  const $ = (s) => capa.querySelector(s);
  $('#lt-cerrar').addEventListener('click', cerrarMasa);
  $('#lt-subir').addEventListener('click', () => $('#lt-archivo').click());
  $('#lt-ia').addEventListener('click', () => { iaAbierta = !iaAbierta; pintar(); if (iaAbierta) capa.querySelector('#lt-ia-txt')?.focus(); });
  $('#lt-bajar-csv').addEventListener('click', bajarHoja);
  $('#lt-zip').addEventListener('click', bajarZip);
  $('#lt-esc').addEventListener('click', () => { movil = false; pintarVista(); });
  $('#lt-mov').addEventListener('click', () => { movil = true; pintarVista(); });
  $('#lt-una').addEventListener('click', () => {
    const cols = columnas();
    const nombre = nombresDeArchivo(cols, filas())[filaVista];
    if (nombre) descargar(nombre, paginaDeFila(page(), cols, filas()[filaVista]));
  });
  $('#lt-archivo').addEventListener('change', async (e) => {
    const archivo = e.target.files[0];
    e.target.value = '';
    if (archivo) importar(await leerArchivo(archivo), 'archivo');
  });
  // Esc cierra aunque el foco se haya caído al <body> tras un repintado (en la ventana y en captura: antes que los atajos del editor)
  addEventListener('keydown', alEsc, true);
  addEventListener('pointerdown', fueraDelPop, true);
  // Si la página cambia (deshacer, una conexión nueva…), se vuelve a pintar
  desuscribir = subscribe(() => { if (capa) { hojaDeEstaPagina(); pintar(); pintarPop(); } });
  vigia = new ResizeObserver(() => ajustarEscala());
  vigia.observe($('.lt-escenario'));
  filaVista = 0;
  pintar();
  capa.querySelector('.lt-hoja [data-f="0"]')?.focus();
  return capa;
}

function alEsc(e) {
  if (e.key !== 'Escape') return;
  if (pop) { e.preventDefault(); e.stopPropagation(); cerrarPop(); return; }
  if (e.target.closest?.('textarea')) return; // en una caja de texto, Esc es del navegador
  e.preventDefault(); e.stopPropagation();
  cerrarMasa();
}

export function cerrarMasa() {
  if (!capa) return;
  removeEventListener('keydown', alEsc, true);
  removeEventListener('pointerdown', fueraDelPop, true);
  desuscribir?.(); desuscribir = null;
  vigia?.disconnect(); vigia = null;
  clearTimeout(tVista); clearTimeout(tDeshacer);
  capa.remove(); capa = null; pop = null;
  borradorIA = null;
  document.querySelector('#menu-archivo summary')?.focus();
}

// =====================================================================================================
// PINTAR
// =====================================================================================================
const mensajeProblema = (p) => (p.tipo === 'larga' ? tr('masa.pLarga', { largo: p.largo, limite: p.limite })
  : p.tipo === 'vacia' ? tr('masa.p_vacia', { ejemplo: corto(p.ejemplo, 40) }) : tr(`masa.p_${p.tipo}`));

function pintar() {
  const izq = capa.querySelector('.lt-izq');
  capa.classList.toggle('sin-plantilla', vacia());
  if (vacia()) {
    izq.innerHTML = `<div class="lt-vacia"><p><strong>${tr('masa.vacia1')}</strong></p><p>${tr('masa.vacia2')}</p>
      <button type="button" class="primario" id="lt-ir-editor">${tr('masa.volver')}</button></div>`;
    izq.querySelector('#lt-ir-editor').addEventListener('click', cerrarMasa);
    pintarResumen(null);
    return;
  }
  const cols = columnas();
  filaLibreAlFinal(cols);
  filaVista = Math.min(filaVista, filas().length - 1);
  // si el foco estaba en una celda, vuelve a ella tras repintar (con el cursor donde estaba)
  const act = document.activeElement;
  const foco = act?.dataset?.f != null && izq.contains(act) ? { f: act.dataset.f, c: act.dataset.c, s: act.selectionStart, e: act.selectionEnd } : null;
  const r = revisarHoja(cols, filas());
  // dónde estaba deslizada la tabla (se recupera al final: quitar o añadir una fila no te devuelve al principio)
  const cajaVieja = izq.querySelector('.lt-tabla-caja');
  const desliz = cajaVieja ? { x: cajaVieja.scrollLeft, y: cajaVieja.scrollTop } : null;

  const cabecera = cols.map((c) => {
    if (c.tipo === 'archivo') return `<th class="sin"><span class="lt-colnombre">${esc(c.col)}</span><small>${tr('masa.col_archivo')}</small>${botonQuitar(c)}</th>`;
    const donde = c.conectada ? tr('masa.salEn', { donde: c.usos[0] + (c.usos.length > 1 ? ` +${c.usos.length - 1}` : '') }) : tr('masa.sinConectar');
    const lim = c.limite != null ? ` · ≤${c.limite}` : '';
    return `<th class="${c.conectada ? '' : 'sin'}"><button type="button" class="lt-colbtn" data-pop="${esc(c.col)}" title="${esc(c.conectada ? c.usos.join('\n') : tr('masa.conectar'))}" aria-label="${esc(`${c.col}: ${c.conectada ? tr('masa.cambiarDonde') : tr('masa.conectar')}`)}">
      <span class="lt-colnombre">${esc(c.col)} <span aria-hidden="true">▾</span></span><small>${esc(donde)}${lim}</small></button>${botonQuitar(c)}</th>`;
  }).join('');
  // la × de quitar la fila vive en el número (aparece al pasar el ratón o al estar en la fila): nunca hay que deslizar para llegar
  const ultima = filas().length - 1;
  // sin ×: solo la fila libre automática (la última, vacía, con la de encima escrita o sola). Las vacías que añade
  // «+ Añadir fila» sí la llevan: si no, la que acababas de añadir no se podía quitar
  const libre = (i) => i === ultima && !r.estado[i] && (i === 0 || !!r.estado[i - 1]);
  const cuerpo = filas().slice(0, MAX_FILAS + 1).map((f, i) => `<tr class="${i === filaVista ? 'activa' : ''}${r.estado[i] ? '' : ' vacia'}"><td class="lt-n" title="${r.estado[i] ? '' : tr('masa.filaVacia')}"><span class="lt-punto ${r.estado[i] ?? ''}" aria-hidden="true"></span>${i + 1}${libre(i) ? '' : `<button type="button" class="lt-x" data-quitar="${i}" title="${tr('masa.quitarFila')}" aria-label="${tr('masa.quitarFila')} ${i + 1}">×</button>`}</td>${cols.map((c) => {
    const p = r.problemas.get(`${i}:${c.col}`);
    const mal = p && p.tipo !== 'vacia';
    const ph = c.conectada ? corto(c.ejemplo, 48) : '';
    return `<td class="${mal ? 'mal' : ''}"><input data-f="${i}" data-c="${esc(c.col)}" value="${esc(f[c.col] ?? '')}" placeholder="${esc(ph)}" ${mal ? `title="${esc(mensajeProblema(p))}"` : ''} aria-label="${esc(`${c.col}, ${tr('masa.fila')} ${i + 1}`)}" spellcheck="false" autocomplete="off"></td>`;
  }).join('')}</tr>`).join('');
  const hayDatos = filas().some((f) => !filaVacia(cols, f));

  izq.innerHTML = `
    <div class="lt-sobre"><p class="lt-intro">${tr('masa.intro')}</p>
      <button type="button" id="lt-col-nueva" title="${tr('masa.masColumnaTitulo')}">${tr('masa.masColumna')}</button></div>
    ${iaAbierta ? cajaIA(cols) : ''}
    ${r.recortadas ? `<p class="lt-aviso">${tr('masa.recortadas', { max: MAX_FILAS, n: r.recortadas })}</p>` : ''}
    <div class="lt-tabla-caja"><table class="lt-hoja">
      <thead><tr><th class="lt-n">#</th>${cabecera}</tr></thead>
      <tbody>${cuerpo}</tbody>
    </table></div>
    <div class="lt-bajo"><button type="button" id="lt-fila-nueva">${tr('masa.filaNueva')}</button>
      ${hayDatos ? `<button type="button" id="lt-vaciar" title="${tr('masa.vaciarHojaTitulo')}">${tr('masa.vaciarHoja')}</button>` : ''}</div>
    <p class="lt-celda" id="lt-celda" aria-live="polite">${tr('masa.celdaAyuda')}</p>`;
  capa.querySelector('#lt-ia').setAttribute('aria-expanded', String(iaAbierta));
  capa.querySelector('#lt-ia').classList.toggle('activo', iaAbierta);
  pintarResumen(r);
  enganchar(izq, cols);
  if (desliz) { const caja = izq.querySelector('.lt-tabla-caja'); caja.scrollLeft = desliz.x; caja.scrollTop = desliz.y; }
  if (foco) {
    const el = izq.querySelector(`[data-f="${foco.f}"][data-c="${CSS.escape(foco.c)}"]`);
    if (el) { el.focus({ preventScroll: !!desliz }); try { el.setSelectionRange(foco.s, foco.e); } catch { /* */ } }
  }
  pintarVista();
}

const botonQuitar = (c) => `<button type="button" class="lt-colx" data-quitarcol="${esc(c.col)}" title="${esc(tr('masa.quitarColumna', { col: c.col }))}" aria-label="${esc(tr('masa.quitarColumna', { col: c.col }))}">×</button>`;

function cajaIA(cols) {
  const conectadas = cols.filter((c) => c.conectada);
  if (!conectadas.length) return `<div class="lt-caja"><p>${tr('masa.iaSinColumnas')}</p></div>`;
  return `<div class="lt-caja" id="lt-caja-ia">
    <p id="lt-ia-ayuda">${tr('masa.ia_a')}</p>
    <div class="lt-fila-ia"><textarea id="lt-ia-txt" rows="6" spellcheck="false" aria-label="${esc(tr('masa.instruccionIA'))}" aria-describedby="lt-ia-ayuda"></textarea>
      <button type="button" id="lt-ia-copiar">${tr('masa.copiarInstruccion')}</button>
      <button type="button" id="lt-ia-restablecer">${tr('masa.restablecerInstruccion')}</button></div>
    <p>${tr('masa.ia_b')}</p>
    <textarea id="lt-ia-resp" rows="4" spellcheck="false" placeholder="${esc(conectadas.map((c) => c.col).join(';'))}"></textarea>
    <div class="lt-caja-bot"><button type="button" id="lt-ia-cerrar">${tr('comun.cerrar')}</button>
      <button type="button" class="primario" id="lt-ia-ok">${tr('masa.ponerEnHoja')}</button></div>
  </div>`;
}

/** Arriba: cuántas páginas salen y cuántas tienen algo que mirar; el botón del ZIP con el número. */
function pintarResumen(r) {
  const el = capa.querySelector('#lt-resumen');
  const zip = capa.querySelector('#lt-zip');
  const n = r?.paginas ?? 0;
  zip.textContent = tr('masa.descargar', { n });
  zip.disabled = !n;
  zip.title = r && !n ? tr('masa.ningunaPagina') : '';
  capa.querySelector('#lt-bajar-csv').disabled = !r;
  capa.querySelector('#lt-ia').disabled = !r;
  capa.querySelector('#lt-subir').disabled = !r;
  if (!r || !n) { el.textContent = r ? tr('masa.ningunaPagina') : ''; return; }
  const partes = [tr(n === 1 ? 'masa.saleUna' : 'masa.salen', { n })];
  if (r.malas) partes.push(`<span class="mal">${tr('masa.conProblemas', { n: r.malas })}</span>`);
  if (r.avisos) partes.push(`<span class="aviso">${tr('masa.conAvisos', { n: r.avisos })}</span>`);
  if (!r.malas && !r.avisos) partes.push(`<span class="bien">${tr('masa.todoBien')}</span>`);
  el.innerHTML = partes.join(' · ');
}

/** Derecha: la página de la fila donde estás (si la fila está vacía, la plantilla tal cual). */
function pintarVista() {
  if (!capa || vacia()) return;
  const cols = columnas();
  const f = filas()[filaVista] ?? {};
  const nombre = nombresDeArchivo(cols, filas())[filaVista];
  capa.querySelector('#lt-cual').innerHTML = nombre ? tr('masa.vistaFila', { n: filaVista + 1, archivo: `<code>${esc(nombre)}</code>` }) : tr('masa.vistaPlantilla');
  capa.querySelector('#lt-una').disabled = !nombre;
  capa.querySelector('#lt-esc').classList.toggle('activo', !movil);
  capa.querySelector('#lt-mov').classList.toggle('activo', movil);
  capa.querySelector('#lt-esc').setAttribute('aria-pressed', String(!movil));
  capa.querySelector('#lt-mov').setAttribute('aria-pressed', String(movil));
  capa.querySelector('.lt-escenario').classList.toggle('movil', movil);
  ajustarEscala();
  // problemas de esta fila: primero lo que está mal, luego lo que sale de la plantilla
  const r = revisarHoja(cols, filas());
  const ps = nombre ? cols.map((c) => [c.col, r.problemas.get(`${filaVista}:${c.col}`)]).filter(([, p]) => p).sort((a, b) => (a[1].tipo === 'vacia') - (b[1].tipo === 'vacia')) : [];
  const ul = capa.querySelector('#lt-problemas');
  ul.hidden = !ps.length;
  ul.innerHTML = ps.map(([k, p]) => `<li class="${p.tipo === 'vacia' ? 'aviso' : 'mal'}"><code>${esc(k)}</code> ${esc(mensajeProblema(p))}</li>`).join('');
  const html = conPuente(paginaDeFila(page(), cols, f));
  const frame = capa.querySelector('#lt-frame');
  if (frame.srcdoc !== html) frame.srcdoc = html; // solo si cambió: si no, parpadea
}
/** Escritorio: el iframe mide 1280 px de ancho (la página se ve como en un portátil) y se reduce con scale hasta caber.
 *  Móvil: 390 px a tamaño real (solo se reduce si el panel es más estrecho que eso). */
function ajustarEscala() {
  const caja = capa?.querySelector('.lt-escenario');
  const frame = capa?.querySelector('#lt-frame');
  if (!caja || !frame) return;
  const ancho = movil ? 390 : ANCHO_ESCRITORIO;
  const k = Math.min(1, caja.clientWidth / ancho);
  frame.style.width = `${ancho}px`;
  frame.style.height = `${caja.clientHeight / k}px`;
  frame.style.transform = k < 1 ? `scale(${k})` : '';
}
/** Aviso abajo con «Deshacer» (al quitar una fila o vaciar la hoja): sin ventanitas de «¿seguro?», y si fue sin querer, vuelve. */
let tDeshacer = 0;
function avisoDeshacer(texto, filasAntes) {
  const el = capa?.querySelector('#lt-deshacer');
  if (!el) return;
  const id = estado.id;
  const otro = document.getElementById('toast-ia'); // un aviso anterior (p. ej. «ZIP listo») saldría en el mismo sitio, encima
  if (otro) otro.hidden = true;
  el.innerHTML = `<span>${esc(texto)}</span><button type="button">${tr('masa.deshacer')}</button>`;
  el.hidden = false;
  el.querySelector('button').addEventListener('click', () => {
    if (estado.id === id) { estado.hoja.filas = filasAntes; guardar(); pintar(); vistaLuego(); }
    el.hidden = true;
    clearTimeout(tDeshacer);
  });
  clearTimeout(tDeshacer);
  tDeshacer = setTimeout(() => { el.hidden = true; }, 8000);
}
const vistaLuego = () => { clearTimeout(tVista); tVista = setTimeout(() => pintarVista(), 350); };

// =====================================================================================================
// LA HOJA: escribir, pegar, filas y columnas
// =====================================================================================================
function enganchar(izq, cols) {
  const $ = (s) => izq.querySelector(s);
  const info = Object.fromEntries(cols.map((c) => [c.col, c]));
  $('#lt-col-nueva').addEventListener('click', (e) => abrirPop(null, e.currentTarget));
  izq.querySelectorAll('[data-pop]').forEach((b) => b.addEventListener('click', () => abrirPop(b.dataset.pop, b)));
  izq.querySelectorAll('[data-quitarcol]').forEach((b) => b.addEventListener('click', () => quitarColumna(b.dataset.quitarcol)));
  $('#lt-fila-nueva').addEventListener('click', () => {
    filas().push({});
    guardar(); pintar();
    const ult = izq.querySelectorAll('tbody tr');
    ult[ult.length - 1]?.querySelector('input')?.focus();
  });
  izq.querySelectorAll('[data-quitar]').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.quitar);
    const antes = structuredClone(filas());
    filas().splice(i, 1);
    guardar(); pintar(); vistaLuego();
    avisoDeshacer(tr('masa.filaQuitada', { n: i + 1 }), antes);
  }));
  $('#lt-vaciar')?.addEventListener('click', () => {
    const antes = structuredClone(filas());
    estado.hoja.filas = [];
    filaVista = 0;
    guardar(); pintar(); vistaLuego();
    avisoDeshacer(tr('masa.hojaVaciada'), antes);
    izq.querySelector('[data-f="0"]')?.focus();
  });
  // caja de la IA
  const instruccion = $('#lt-ia-txt');
  if (instruccion) {
    const original = instruccionIA(cols);
    const restablecer = $('#lt-ia-restablecer');
    instruccion.value = borradorIA ?? original;
    restablecer.disabled = instruccion.value === original;
    instruccion.addEventListener('input', () => {
      borradorIA = instruccion.value === original ? null : instruccion.value;
      restablecer.disabled = borradorIA === null;
    });
    restablecer.addEventListener('click', () => {
      borradorIA = null;
      instruccion.value = original;
      restablecer.disabled = true;
      instruccion.focus();
    });
    $('#lt-ia-copiar').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(instruccion.value); } catch { instruccion.select(); document.execCommand?.('copy'); }
      toast(tr('masa.instruccionCopiada'), false, 4000);
    });
  }
  $('#lt-ia-cerrar')?.addEventListener('click', () => { iaAbierta = false; pintar(); });
  $('#lt-ia-ok')?.addEventListener('click', () => importar($('#lt-ia-resp').value, 'pegado'));
  // el botón «Copiar a todas las filas» de la línea de abajo (se pinta y repinta con ella)
  $('#lt-celda').addEventListener('mousedown', (e) => { if (e.target.closest('[data-copiar]')) e.preventDefault(); }); // que la celda no pierda el foco
  $('#lt-celda').addEventListener('click', (e) => {
    const b = e.target.closest('[data-copiar]');
    if (b) copiarATodas(Number(b.dataset.copiar), b.dataset.copiarCol);
  });

  // La línea de abajo cuenta la celda donde estás: columna, fila, caracteres y dónde sale en la página
  const contar = (inp) => {
    const k = inp.dataset.c, c = info[k], i = Number(inp.dataset.f);
    const v = inp.value.trim();
    const partes = [`<code>${esc(k)}</code> · ${tr('masa.fila')} ${i + 1}`];
    if (c?.limite != null) partes.push(`<span class="${v.length > c.limite ? 'mal' : ''}">${tr('masa.caracteres', { n: v.length, max: c.limite })}</span>`);
    const p = revisarHoja(cols, filas()).problemas.get(`${i}:${k}`);
    if (p && p.tipo !== 'larga') partes.push(`<span class="${p.tipo === 'vacia' ? 'aviso' : 'mal'}">${esc(mensajeProblema(p))}</span>`);
    if (c?.conectada) partes.push(tr('masa.salEn', { donde: esc(c.usos.join(' · ')) }));
    else if (c) partes.push(tr(c.tipo === 'archivo' ? 'masa.col_archivo' : 'masa.sinConectar'));
    // con algo escrito y más páginas, se ofrece ponerlo en todas
    const otras = filas().some((f, j) => j !== i && !filaVacia(cols, f));
    const boton = v && otras ? ` <button type="button" class="lt-copiar" data-copiar="${i}" data-copiar-col="${esc(k)}" title="${esc(tr('masa.copiarTodasTitulo'))}">${tr('masa.copiarTodas')}</button>` : '';
    izq.querySelector('#lt-celda').innerHTML = partes.join(' — ') + boton;
  };
  izq.querySelectorAll('[data-f]').forEach((inp) => {
    inp.addEventListener('focus', () => {
      contar(inp);
      const i = Number(inp.dataset.f);
      if (i !== filaVista) {
        filaVista = i;
        izq.querySelectorAll('tbody tr').forEach((tr2, j) => tr2.classList.toggle('activa', j === i));
        pintarVista();
      }
    });
    // escribir: se guarda y se revisa SOLO esa fila (sin repintar la tabla: el foco y el cursor siguen ahí)
    inp.addEventListener('input', () => {
      const i = Number(inp.dataset.f), k = inp.dataset.c;
      filas()[i][k] = inp.value;
      guardar();
      const r = revisarHoja(cols, filas());
      const p = r.problemas.get(`${i}:${k}`);
      const mal = p && p.tipo !== 'vacia';
      inp.parentElement.className = mal ? 'mal' : '';
      if (mal) inp.title = mensajeProblema(p); else inp.removeAttribute('title');
      const fila = inp.closest('tr');
      fila.querySelector('.lt-punto').className = `lt-punto ${r.estado[i] ?? ''}`;
      fila.classList.toggle('vacia', !r.estado[i]);
      fila.querySelector('.lt-n').title = r.estado[i] ? '' : tr('masa.filaVacia');
      contar(inp);
      pintarResumen(r);
      // al escribir en la última fila (la libre) aparece otra libre debajo
      if (i === filas().length - 1 && inp.value.trim()) { filaLibreAlFinal(cols); guardar(); pintar(); }
      else vistaLuego();
    });
    // Intro = a la celda de abajo (como en una hoja de cálculo)
    inp.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const abajo = izq.querySelector(`[data-f="${Number(inp.dataset.f) + (e.shiftKey ? -1 : 1)}"][data-c="${CSS.escape(inp.dataset.c)}"]`);
      abajo?.focus();
    });
    // pegar: lo copiado de Excel o Google Sheets (celdas separadas por tabuladores) se reparte desde esta celda hacia la
    // derecha y abajo; una tabla con nombres de columnas (la respuesta de una IA) se importa. Cualquier otro texto, aunque
    // traiga saltos de línea o comas, lo pega el navegador tal cual en la celda.
    inp.addEventListener('paste', (e) => {
      const texto = (e.clipboardData?.getData('text/plain') ?? '').replace(/[\r\n]+$/, '');
      const tabla = texto.includes('\t') || (texto.includes('\n') && pareceCabecera(texto.split(/\r?\n/, 1)[0]));
      if (!tabla) return;
      e.preventDefault();
      pegarBloque(texto, Number(inp.dataset.f), inp.dataset.c, cols);
    });
  });
}

/** ¿Una línea parece la fila de títulos de una hoja nuestra? (al menos la mitad de sus celdas son columnas conocidas
 *  o parecidas: "Teléfono" → whatsapp). Se parte por tabulador, punto y coma o coma. */
function pareceCabecera(linea) {
  const celdas = celdasDe(linea)[0] ?? [];
  if (celdas.length < 2) return false;
  const { mapa, sueltas } = emparejar(celdas, page());
  const casan = Object.keys(mapa).length - sueltas.length;
  return casan > 0 && casan >= celdas.length / 2;
}

/** «Copiar a todas las filas»: el valor de una celda pasa a esa columna en todas las páginas (las filas con datos). */
function copiarATodas(i, col) {
  const cols = columnas();
  const v = filas()[i]?.[col] ?? '';
  let n = 0;
  filas().forEach((f, j) => { if (j !== i && !filaVacia(cols, f)) { f[col] = v; n++; } });
  guardar(); pintar();
  toast(tr(n === 1 ? 'masa.copiadaUna' : 'masa.copiadas', { n }), false, 3500);
  capa.querySelector(`[data-f="${i}"][data-c="${CSS.escape(col)}"]`)?.focus();
}

/** Pega un bloque de celdas. Si su primera fila son nombres de columnas (o parecidos: "Teléfono"), se importa como hoja;
 *  si no, se reparte por posición (por tabuladores, nunca por comas) desde la celda donde se pegó. */
function pegarBloque(texto, fila, col, cols) {
  if (pareceCabecera(texto.split(/\r?\n/, 1)[0])) { importar(texto, 'pegado'); return; }
  const celdas = celdasDe(texto, '\t');
  if (!celdas.length) return;
  const nombres = cols.map((c) => c.col);
  const j0 = nombres.indexOf(col);
  celdas.forEach((filaC, r) => {
    while (filas().length <= fila + r) filas().push({});
    filaC.forEach((v, q) => { const k = nombres[j0 + q]; if (k) filas()[fila + r][k] = v.trim(); });
  });
  guardar(); pintar();
  capa.querySelector(`[data-f="${fila}"][data-c="${CSS.escape(col)}"]`)?.focus();
}

/** Usa un texto (CSV subido, tabla pegada o respuesta de una IA) como datos. Las columnas se emparejan solas con las de
 *  la plantilla (por nombre o parecido: «Teléfono» → whatsapp); las que no encajan quedan «sin conectar».
 *  Subir un archivo con la hoja ya llena pregunta si reemplazar; pegar añade al final. */
function importar(texto, origen) {
  const cols = columnas();
  const hoja = leerCSV(origen === 'archivo' ? texto : extraerCSV(texto, cols.map((c) => c.col)));
  if (!hoja.filas.length) { toast(tr('masa.sinFilas'), true, 5000); return; }
  const { mapa, nuevas, sueltas } = emparejar(hoja.columnas, page());
  if (nuevas.length) tocarLotes((l) => { l.push(...nuevas); });
  const nuevasFilas = hoja.filas.map((f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [mapa[k] ?? k, v])));
  estado.hoja.columnas = [...new Set([...estado.hoja.columnas, ...sueltas])];
  const llenas = filas().filter((f) => !filaVacia(columnasDe(page(), estado.hoja.columnas), f));
  const reemplazar = !llenas.length || (origen === 'archivo' && confirm(tr('masa.reemplazarHoja', { n: llenas.length })));
  estado.hoja.filas = reemplazar ? nuevasFilas : [...llenas, ...nuevasFilas];
  filaVista = reemplazar ? 0 : llenas.length;
  guardar();
  iaAbierta = false;
  const n = nuevasFilas.length;
  const sinConectar = sueltas.filter((k) => k !== 'archivo'); // «archivo» no se conecta: da el nombre del archivo
  toast(tr(n === 1 ? 'masa.leidaUna' : 'masa.leidas', { n }) + (sinConectar.length ? ` ${tr('masa.leidasSueltas', { lista: sinConectar.join(', ') })}` : ''), false, 6000);
  pintar();
}

/** Texto de un archivo subido. Excel guarda el "CSV" normal en la codificación de Windows (no UTF-8): si no es UTF-8
 *  válido se lee como windows-1252, para que "Café" no salga como "CafÃ©". */
async function leerArchivo(archivo) {
  const bytes = await archivo.arrayBuffer();
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('windows-1252').decode(bytes); }
}

function quitarColumna(col) {
  const conDatos = filas().some((f) => String(f[col] ?? '').trim());
  if (conDatos && !confirm(tr('masa.quitarColumnaSeguro', { col }))) return;
  filas().forEach((f) => { delete f[col]; });
  estado.hoja.columnas = estado.hoja.columnas.filter((k) => k !== col);
  guardar();
  if (lotesDe(page()).some((c) => c.col === col)) tocarLotes((l) => { const i = l.findIndex((c) => c.col === col); l.splice(i, 1); });
  else pintar();
}

function bajarHoja() {
  const cols = columnas();
  descargar(tr('masa.archivoCSV'), escribirCSV(cols.map((c) => c.col), filas().filter((f) => !filaVacia(cols, f))), 'text/csv');
}

async function bajarZip(e) {
  const b = e.currentTarget;
  const ventana = capa;
  const cols = columnas();
  const plantilla = page();
  const hoja = filas().map((f) => ({ ...f }));
  b.disabled = true; b.textContent = tr('masa.generando');
  await new Promise((res) => setTimeout(res, 30)); // que se pinte "Generando…" antes del trabajo pesado
  try {
    const paginas = generarPaginas(plantilla, cols, hoja);
    const zip = await crearZip(paginas);
    const url = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }));
    const a = document.createElement('a');
    a.href = url; a.download = tr('masa.archivoZip');
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(tr(paginas.length === 1 ? 'masa.listaUna' : 'masa.listas', { n: paginas.length }), false, 4000);
  } catch (err) {
    toast(tr('masa.errorGenerar', { error: err.message }), true, 8000);
  }
  if (capa === ventana) pintarResumen(revisarHoja(columnas(), filas()));
}

// =====================================================================================================
// CONECTAR: la lista de sitios de la página (se abre desde «+ Columna» o desde la cabecera de una columna)
// =====================================================================================================
function abrirPop(col, ancla) {
  pop = { col, filtro: '', verEnlaces: false, ancla, desdeNueva: !col };
  pintarPop();
  capa.querySelector('#lt-pop-filtro')?.focus();
}
function cerrarPop() {
  if (!pop) return;
  const col = pop.col;
  pop = null;
  capa.querySelector('#lt-pop').hidden = true;
  capa.querySelector(col ? `[data-pop="${CSS.escape(col)}"]` : '#lt-col-nueva')?.focus();
}
function fueraDelPop(e) {
  if (!pop || !capa) return;
  if (e.target.closest('#lt-pop') || e.target.closest('[data-pop], #lt-col-nueva')) return;
  cerrarPop();
}

function pintarPop() {
  const el = capa?.querySelector('#lt-pop');
  if (!el) return;
  if (!pop) { el.hidden = true; return; }
  const p = page();
  const cols = columnas();
  const yo = pop.col ? cols.find((c) => c.col === pop.col) : null;
  if (pop.col && !yo) { cerrarPop(); return; } // la columna ya no existe (deshacer)
  const conectadas = lotesDe(p);
  const dueno = new Map(conectadas.flatMap((c) => c.en.map((k) => [k, c.col])));
  const mias = new Set(yo ? (conectadas.find((c) => c.col === yo.col)?.en ?? []) : []);
  const grupo = yo?.conectada ? yo.tipo : null; // una columna no mezcla textos con fotos
  const f = pop.filtro.toLowerCase();
  const enfocado = el.contains(document.activeElement) ? document.activeElement.id || document.activeElement.dataset.k : null;

  let seccion = null;
  const items = [];
  for (const c of casillasDe(p)) {
    if (grupo && grupoDe(c.tipo) !== grupo) continue;
    if (!pop.verEnlaces && !f && !mias.has(c.k) && (c.tipo === 'enlace' || c.tipo === 'alt')) continue;
    if (f && !`${c.seccion} ${c.nombre} ${c.valor}`.toLowerCase().includes(f)) continue;
    if (c.seccion !== seccion) { seccion = c.seccion; items.push(`<p class="lt-pop-sec">${esc(seccion)}</p>`); }
    const otra = dueno.get(c.k);
    const tipo = tr(`masa.tipo_${c.tipo}`);
    const ultimo = String(c.nombre).split('›').at(-1).trim().replace(/\s*\d+$/, '').toLowerCase();
    items.push(`<label class="lt-pop-item ${mias.has(c.k) ? 'si' : ''}"><input type="checkbox" data-k="${esc(c.k)}" ${mias.has(c.k) ? 'checked' : ''}>
      <span class="lt-pop-nombre">${esc(c.nombre)}${tipo.toLowerCase() !== ultimo && c.seccion !== tr('masa.laPagina') ? ` <small>${esc(tipo)}</small>` : ''}${otra && otra !== pop.col ? ` <em>${esc(tr('masa.enOtra', { col: otra }))}</em>` : ''}</span>
      <span class="lt-pop-valor">${c.valor ? esc(corto(c.valor, 70)) : `<i>${tr('masa.sinTexto')}</i>`}</span></label>`);
  }
  el.innerHTML = `
    <h3>${esc(yo ? tr('masa.popColumna', { col: yo.col }) : tr('masa.popNueva'))}</h3>
    ${yo ? `<label class="lt-pop-campo">${tr('masa.nombreColumna')} <input id="lt-pop-nombre" value="${esc(yo.col)}" spellcheck="false" autocomplete="off"></label>` : ''}
    <p class="lt-pop-ayuda">${tr('masa.popAyuda')}</p>
    <div class="lt-pop-herr"><input type="search" id="lt-pop-filtro" placeholder="${tr('masa.buscar')}" aria-label="${tr('masa.buscar')}" value="${esc(pop.filtro)}">
      <label><input type="checkbox" id="lt-pop-enlaces" ${pop.verEnlaces ? 'checked' : ''}> ${tr('masa.verEnlaces')}</label></div>
    <div class="lt-pop-lista">${items.join('') || `<p class="lt-pop-nada">${tr('masa.nadaCoincide')}</p>`}</div>
    <div class="lt-pop-bot"><button type="button" class="primario" id="lt-pop-ok">${tr('masa.listo')}</button></div>`;
  el.hidden = false;
  colocarPop(el);

  el.querySelector('#lt-pop-ok').addEventListener('click', cerrarPop);
  const filtro = el.querySelector('#lt-pop-filtro');
  filtro.addEventListener('input', () => { pop.filtro = filtro.value; pintarPop(); const g = capa.querySelector('#lt-pop-filtro'); g.focus(); g.setSelectionRange(g.value.length, g.value.length); });
  el.querySelector('#lt-pop-enlaces').addEventListener('change', (e) => { pop.verEnlaces = e.target.checked; pintarPop(); });
  el.querySelectorAll('[data-k]').forEach((ch) => ch.addEventListener('change', () => conectar(ch.dataset.k, ch.checked)));
  const nombre = el.querySelector('#lt-pop-nombre');
  if (nombre) {
    nombre.addEventListener('change', () => renombrar(yo.col, nombre.value));
    nombre.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); nombre.blur(); } });
  }
  if (enfocado) (el.querySelector(`#${CSS.escape(enfocado)}`) ?? el.querySelector(`[data-k="${CSS.escape(enfocado)}"]`))?.focus();
}

/** La lista sale debajo del botón que la abrió, sin salirse de la pantalla. */
function colocarPop(el) {
  // abierta desde «+ Columna», se queda ahí aunque ya haya creado la columna (si no, saltaría de sitio)
  const ancla = (pop.col && !pop.desdeNueva ? capa.querySelector(`[data-pop="${CSS.escape(pop.col)}"]`) : capa.querySelector('#lt-col-nueva')) ?? pop.ancla;
  const r = ancla?.getBoundingClientRect?.() ?? { left: 40, bottom: 120 };
  const ancho = Math.min(520, innerWidth - 24);
  el.style.width = `${ancho}px`;
  el.style.left = `${Math.max(12, Math.min(r.left, innerWidth - ancho - 12))}px`;
  el.style.top = `${Math.min(r.bottom + 6, innerHeight - 260)}px`;
  el.style.maxHeight = `${innerHeight - Math.min(r.bottom + 6, innerHeight - 260) - 12}px`;
}

/** Marca o desmarca un sitio de la página para la columna abierta. En la lista nueva, el primero crea la columna con
 *  un nombre que lo describe. Un sitio que era de otra columna se muda a esta. */
function conectar(k, si) {
  const cas = casillasDe(page()).find((c) => c.k === k);
  if (!cas) return;
  if (!pop.col) {
    if (!si) return;
    const usadas = columnas().map((c) => c.col);
    const col = sugerirColumna(cas, usadas);
    pop.col = col;
    tocarLotes((l) => { l.forEach((c) => { c.en = c.en.filter((x) => x !== k); }); l.push({ col, en: [k] }); });
    capa.querySelector(`[data-pop="${CSS.escape(col)}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); // que se vea la columna nueva
    return;
  }
  const col = pop.col;
  tocarLotes((l) => {
    l.forEach((c) => { if (c.col !== col) c.en = c.en.filter((x) => x !== k); });
    let yo = l.find((c) => c.col === col);
    if (!yo) { yo = { col, en: [] }; l.push(yo); } // era una columna de la hoja sin conectar
    yo.en = si ? [...new Set([...yo.en, k])] : yo.en.filter((x) => x !== k);
  });
  if (estado.hoja.columnas.includes(col) && lotesDe(page()).some((c) => c.col === col)) {
    estado.hoja.columnas = estado.hoja.columnas.filter((x) => x !== col); // ya es de la página
    guardar();
  }
}

/** Cambia el nombre de una columna (los datos de la hoja se mudan con ella). No deja repetir ni usar «archivo». */
function renombrar(viejo, valor) {
  const nuevo = clave(valor);
  const existe = columnas().some((c) => c.col === nuevo);
  if (!nuevo || nuevo === viejo || nuevo === 'archivo' || existe) { pintarPop(); return; }
  filas().forEach((f) => { if (viejo in f) { f[nuevo] = f[viejo]; delete f[viejo]; } });
  estado.hoja.columnas = estado.hoja.columnas.map((k) => (k === viejo ? nuevo : k));
  guardar();
  pop.col = nuevo;
  if (lotesDe(page()).some((c) => c.col === viejo)) tocarLotes((l) => { l.find((c) => c.col === viejo).col = nuevo; });
  else { pintar(); pintarPop(); }
}
