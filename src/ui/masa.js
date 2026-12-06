// PÁGINAS EN MASA (menú Archivo): espacio de trabajo a pantalla completa, en tres pasos.
//   1 · Qué cambia  → la lista de todo lo rellenable de la página; un clic convierte una casilla en columna ({{hueco}}).
//                     Cambia la página DE VERDAD (con deshacer): la plantilla es la página del editor, y todo lo demás
//                     (diseño, fotos, animaciones) se retoca en el editor y sale igual en todas.
//   2 · Datos       → la hoja: tabla editable, subir/pegar CSV, pedirle los datos a una IA de chat y descargar el CSV.
//                     Cada celda se revisa al momento: lo que se sale del diseño, en rojo, ANTES de generar nada.
//   3 · Resultado   → cada página tal cual saldrá (el HTML exportado real en un iframe), y el ZIP.
// La lógica vive en core/masa.js. El ejemplo y el límite de cada columna van en la propia página (page.content.lotes,
// viajan en su .json); la hoja de datos se guarda en este navegador (localStorage).

import { t as tr } from '../i18n/index.js';
import { getState, subscribe, mutate } from '../core/store.js';
import {
  casillasDe, columnasDe, lotesDe, huecosDeTexto, ponerCasilla, limiteDe, sugerirColumna, usaWhatsapp, clave,
  leerCSV, extraerCSV, escribirCSV, revisarHoja, nombresDeArchivo, paginaDeFila, generarPaginas,
  crearZip, instruccionIA, MAX_FILAS, ESPECIALES,
} from '../core/masa.js';
import { descargar } from '../export/exporter.js';
import { conPuente } from './vistaprevia.js';
import { toast } from './plania.js';

const GUARDADO = 'editor-landings:lotes';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const corto = (s, n = 70) => { const x = String(s ?? '').replace(/\s+/g, ' ').trim(); return x.length > n ? `${x.slice(0, n - 1)}…` : x; };

// ---- la hoja (se guarda sola en este navegador) ----
function cargar() {
  try {
    const e = JSON.parse(localStorage.getItem(GUARDADO) ?? 'null');
    const h = e?.hoja;
    if (h && typeof h === 'object') {
      return { hoja: { columnas: Array.isArray(h.columnas) ? h.columnas.map(String) : [], filas: Array.isArray(h.filas) ? h.filas.filter((f) => f && typeof f === 'object' && !Array.isArray(f)) : [] } };
    }
  } catch { /* guardado roto: se empieza de cero */ }
  return { hoja: { columnas: [], filas: [] } };
}
let estado = cargar();
let temporizador = 0;
const guardar = () => { clearTimeout(temporizador); temporizador = setTimeout(() => { try { localStorage.setItem(GUARDADO, JSON.stringify(estado)); } catch { /* sin sitio */ } }, 300); };

/** Cambia lo que la página guarda de las páginas en masa (dentro de un mutate: va al historial de deshacer). */
function tocarLotes(p, fn) {
  const l = lotesDe(p);
  fn(l);
  p.content.lotes = l;
}

let capa = null;
let desuscribir = null;
let paso = 'plantilla';
let filaVista = 0;

const columnas = () => columnasDe(getState().page);
/** Columnas de la tabla: las de la plantilla y, detrás, las que traiga la hoja de más (archivo, o las que sobran). */
function columnasTabla(cols) {
  const deP = cols.map((c) => c.col);
  return [...deP, ...estado.hoja.columnas.filter((c) => !deP.includes(c))];
}

export function abrirDialogoMasa() {
  if (capa) return capa;
  estado = cargar();
  capa = document.createElement('div');
  capa.id = 'lotes';
  capa.setAttribute('role', 'dialog');
  capa.setAttribute('aria-modal', 'true');
  capa.setAttribute('aria-labelledby', 'lt-titulo');
  capa.innerHTML = `
    <header class="lt-barra">
      <h2 id="lt-titulo">${tr('masa.titulo')} <span class="lt-beta">beta</span></h2>
      <nav class="lt-pasos" role="tablist" aria-label="${tr('masa.pasos')}">
        <button type="button" role="tab" data-paso="plantilla">${tr('masa.paso1')}</button>
        <button type="button" role="tab" data-paso="datos">${tr('masa.paso2')} <span class="lt-num" id="lt-num-filas"></span></button>
        <button type="button" role="tab" data-paso="resultado">${tr('masa.paso3')}</button>
      </nav>
      <button type="button" id="lt-cerrar">${tr('masa.volver')}</button>
    </header>
    <div class="lt-cuerpo">
      <section data-panel="plantilla" role="tabpanel"></section>
      <section data-panel="datos" role="tabpanel" hidden></section>
      <section data-panel="resultado" role="tabpanel" hidden></section>
    </div>
    <input type="file" id="lt-archivo" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values" hidden>`;
  document.body.append(capa);
  capa.querySelector('#lt-cerrar').addEventListener('click', cerrarMasa);
  capa.querySelectorAll('[data-paso]').forEach((b) => b.addEventListener('click', () => irA(b.dataset.paso)));
  // Esc cierra aunque el foco se haya caído al <body> tras un repintado (en la ventana y en captura: antes que los atajos del editor)
  addEventListener('keydown', alEsc, true);
  capa.querySelector('#lt-archivo').addEventListener('change', async (e) => {
    const archivo = e.target.files[0];
    e.target.value = '';
    if (archivo) usarTexto(await leerArchivo(archivo), 'reemplazar');
  });
  // Si la página cambia (deshacer, o el paso 1), se vuelve a pintar lo que se ve
  desuscribir = subscribe(() => { if (capa) pintar(); });
  // Primera vez sin nada marcado: al paso 1; si ya hay columnas, a los datos (o al resultado si ya hay filas)
  irA(columnas().length ? (estado.hoja.filas.length ? 'resultado' : 'datos') : 'plantilla');
  capa.querySelector(`[data-paso="${paso}"]`).focus();
  return capa;
}

function alEsc(e) {
  if (e.key !== 'Escape' || e.target.closest?.('textarea')) return; // en una caja de texto, Esc es del navegador
  e.preventDefault(); e.stopPropagation();
  cerrarMasa();
}

export function cerrarMasa() {
  if (!capa) return;
  removeEventListener('keydown', alEsc, true);
  desuscribir?.(); desuscribir = null;
  capa.remove(); capa = null;
  document.querySelector('#menu-archivo summary')?.focus();
}

function irA(p) {
  paso = p;
  capa.querySelectorAll('[data-paso]').forEach((b) => { const on = b.dataset.paso === p; b.classList.toggle('activo', on); b.setAttribute('aria-selected', String(on)); });
  capa.querySelectorAll('[data-panel]').forEach((s) => { s.hidden = s.dataset.panel !== p; });
  pintar();
}

function pintar() {
  const cols = columnas();
  capa.querySelector('#lt-num-filas').textContent = estado.hoja.filas.length ? `(${estado.hoja.filas.length})` : '';
  if (paso === 'plantilla') pintarPlantilla(cols);
  else if (paso === 'datos') pintarDatos(cols);
  else pintarResultado(cols);
}

// =====================================================================================================
// 1 · QUÉ CAMBIA
// =====================================================================================================
let filtro = '';
let soloCambia = false;
let verEnlaces = false; // enlaces y textos alternativos: casi nunca cambian; escondidos salvo que ya cambien

/** ¿El valor es SOLO un hueco ("{{nombre}}")? Entonces la casilla se puede desmarcar y renombrar desde aquí. */
const esPuro = (v) => /^\s*\{\{[^{}]+\}\}\s*$/.test(v);

/** La etiqueta de tipo, salvo cuando repite el nombre ("Texto · texto"). */
function tipoVisible(c) {
  const tipo = tr(`masa.tipo_${c.tipo}`);
  const ultimo = c.nombre.split('›').at(-1).trim().replace(/\s*\d+$/, '').toLowerCase();
  return c.seccion === tr('masa.laPagina') || tipo.toLowerCase() === ultimo ? '' : tipo;
}

function pintarPlantilla(cols) {
  const panel = capa.querySelector('[data-panel="plantilla"]');
  const page = getState().page;
  const casillas = casillasDe(page);
  const usadas = cols.map((c) => c.col);
  const limites = Object.fromEntries(cols.map((c) => [c.col, c.limite]));
  const conWa = usaWhatsapp(page);
  const enfocado = panel.contains(document.activeElement) ? document.activeElement.dataset.k : null;

  const filas = [];
  let seccion = null;
  casillas.forEach((c, i) => {
    const huecos = huecosDeTexto(c.valor);
    const puro = huecos.length === 1 && esPuro(c.valor);
    if (soloCambia && !huecos.length) return;
    if (!verEnlaces && !huecos.length && (c.tipo === 'enlace' || c.tipo === 'alt')) return;
    if (filtro && !`${c.seccion} ${c.nombre} ${c.valor}`.toLowerCase().includes(filtro.toLowerCase())) return;
    if (c.seccion !== seccion) { seccion = c.seccion; filas.push(`<tr class="lt-sec"><th colspan="4">${esc(seccion)}</th></tr>`); }
    let contenido, lim = '';
    if (!huecos.length) {
      contenido = c.valor ? `<span class="lt-valor">${esc(corto(c.valor))}</span>` : `<span class="lt-vacio">${tr('masa.sinTexto')}</span>`;
      const l = limiteDe(c.tipo, c.valor);
      lim = l ? `≤${l}` : '';
    } else if (puro) {
      contenido = `<span class="lt-hueco">{{<input data-k="col${i}" data-col="${i}" value="${esc(huecos[0])}" aria-label="${tr('masa.nombreColumna')}" spellcheck="false">}}</span>`;
      lim = limites[huecos[0]] != null ? `≤${limites[huecos[0]]}` : '';
    } else {
      contenido = `<span class="lt-valor">${esc(corto(c.valor, 90))}</span> <span class="lt-mixto" title="${esc(tr('masa.mixtoTitulo'))}">${tr('masa.mixto')}</span>`;
      lim = huecos.map((h) => (limites[h] != null ? `${h} ≤${limites[h]}` : h)).join(' · ');
    }
    filas.push(`<tr class="${huecos.length ? 'cambia' : ''}">
      <td class="lt-chk"><input type="checkbox" data-k="chk${i}" data-chk="${i}" ${huecos.length ? 'checked' : ''} ${huecos.length && !puro ? 'disabled' : ''} aria-label="${esc(tr('masa.cambiaEn', { cosa: `${c.seccion} › ${c.nombre}` }))}"></td>
      <td class="lt-que">${esc(c.nombre)}${tipoVisible(c) ? ` <span class="lt-tipo">${tipoVisible(c)}</span>` : ''}</td>
      <td class="lt-contenido">${contenido}</td>
      <td class="lt-lim">${lim}</td></tr>`);
  });

  panel.innerHTML = `
    <div class="lt-intro">
      <p>${tr('masa.introPlantilla')}</p>
      <p class="lt-nota">${tr('masa.introPlantilla2')}</p>
    </div>
    <div class="lt-herr">
      <input type="search" id="lt-filtro" placeholder="${tr('masa.buscar')}" value="${esc(filtro)}" aria-label="${tr('masa.buscar')}">
      <label><input type="checkbox" id="lt-solo" ${soloCambia ? 'checked' : ''}> ${tr('masa.soloCambia')}</label>
      <label><input type="checkbox" id="lt-enlaces" ${verEnlaces ? 'checked' : ''}> ${tr('masa.verEnlaces')}</label>
      ${conWa ? `<label class="lt-wa"><input type="checkbox" id="lt-wa" ${lotesDe(page).whatsapp ? 'checked' : ''}> ${tr('masa.waCambia')}</label>` : ''}
      <span class="espacio"></span>
      <span class="lt-resumen">${cols.length ? tr(cols.length === 1 ? 'masa.colsUna' : 'masa.cols', { n: cols.length }) : tr('masa.sinCols')}</span>
      <button type="button" class="primario" id="lt-a-datos" ${cols.length ? '' : 'disabled'}>${tr('masa.siguienteDatos')}</button>
    </div>
    <div class="lt-tabla-caja"><table class="lt-casillas">
      <thead><tr><th>${tr('masa.cambia')}</th><th>${tr('masa.elemento')}</th><th>${tr('masa.contenido')}</th><th>${tr('masa.limite')}</th></tr></thead>
      <tbody>${filas.join('') || `<tr><td colspan="4" class="lt-vacio">${tr('masa.nadaCoincide')}</td></tr>`}</tbody>
    </table></div>`;

  // marcar / desmarcar una casilla: se convierte en {{columna}} (guardando su texto como ejemplo) o vuelve a su texto
  panel.querySelectorAll('[data-chk]').forEach((ch) => ch.addEventListener('change', () => {
    const c = casillas[Number(ch.dataset.chk)];
    if (ch.checked) {
      const col = sugerirColumna(c, usadas);
      mutate((p) => {
        ponerCasilla(p, c, `{{${col}}}`);
        tocarLotes(p, (l) => { l.columnas[col] = { ejemplo: c.valor, limite: limiteDe(c.tipo, c.valor) }; });
      });
    } else {
      const col = huecosDeTexto(c.valor)[0];
      mutate((p) => {
        ponerCasilla(p, c, lotesDe(p).columnas[col]?.ejemplo ?? '');
        // si nadie más usa esa columna, se olvida su ejemplo
        if (!columnasDe(p).some((x) => x.col === col)) tocarLotes(p, (l) => { delete l.columnas[col]; });
      });
    }
  }));
  // renombrar una columna (al salir del campo o con Intro): si ya existe otra con ese nombre, las dos casillas la comparten
  panel.querySelectorAll('[data-col]').forEach((inp) => {
    const aplicar = () => {
      const c = casillas[Number(inp.dataset.col)];
      const viejo = huecosDeTexto(c.valor)[0];
      const nuevo = clave(inp.value);
      if (!nuevo || nuevo === viejo || nuevo === 'archivo') { inp.value = viejo; return; }
      // los datos de la hoja se mudan con la columna (si nadie más usa la vieja y la nueva no existía ya en la hoja)
      const otraUsa = casillas.some((x) => x !== c && huecosDeTexto(x.valor).includes(viejo));
      if (!otraUsa && !estado.hoja.columnas.includes(nuevo) && estado.hoja.columnas.includes(viejo)) {
        estado.hoja.columnas = estado.hoja.columnas.map((k) => (k === viejo ? nuevo : k));
        estado.hoja.filas.forEach((f) => { f[nuevo] = f[viejo]; delete f[viejo]; });
      }
      guardar();
      mutate((p) => {
        ponerCasilla(p, c, `{{${nuevo}}}`);
        tocarLotes(p, (l) => {
          if (!l.columnas[nuevo] && l.columnas[viejo]) l.columnas[nuevo] = l.columnas[viejo];
          if (!otraUsa) delete l.columnas[viejo];
        });
      });
    };
    inp.addEventListener('change', aplicar);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
  });
  panel.querySelector('#lt-wa')?.addEventListener('change', (e) => { const on = e.target.checked; mutate((p) => tocarLotes(p, (l) => { l.whatsapp = on; })); });
  const f = panel.querySelector('#lt-filtro');
  f.addEventListener('input', () => {
    filtro = f.value; pintar();
    const g = capa.querySelector('#lt-filtro'); g.focus(); g.setSelectionRange(g.value.length, g.value.length);
  });
  panel.querySelector('#lt-solo').addEventListener('change', (e) => { soloCambia = e.target.checked; pintar(); });
  panel.querySelector('#lt-enlaces').addEventListener('change', (e) => { verEnlaces = e.target.checked; pintar(); });
  panel.querySelector('#lt-a-datos').addEventListener('click', () => irA('datos'));
  if (enfocado) panel.querySelector(`[data-k="${enfocado}"]`)?.focus();
}

// =====================================================================================================
// 2 · DATOS
// =====================================================================================================
let cajaAbierta = null; // 'pegar' | 'ia' | null

const mensajeProblema = (p) => (p.tipo === 'larga' ? tr('masa.pLarga', { largo: p.largo, limite: p.limite }) : tr(`masa.p_${p.tipo}`));
const claseProblema = (p) => (p ? (p.tipo === 'vacia' ? 'vacia' : 'mal') : '');

function pintarDatos(cols) {
  const panel = capa.querySelector('[data-panel="datos"]');
  if (!cols.length) {
    panel.innerHTML = `<div class="lt-intro"><p>${tr('masa.primeroPlantilla')}</p><button type="button" class="primario" id="lt-ir">${tr('masa.irPlantilla')}</button></div>`;
    panel.querySelector('#lt-ir').addEventListener('click', () => irA('plantilla'));
    return;
  }
  const tcols = columnasTabla(cols);
  const info = Object.fromEntries(cols.map((c) => [c.col, c]));
  const r = revisarHoja(cols, estado.hoja);
  const filas = estado.hoja.filas.slice(0, MAX_FILAS);
  const cabecera = tcols.map((k) => {
    const c = info[k];
    const det = !c ? tr(k === 'archivo' ? 'masa.col_archivo' : 'masa.colSobra') : c.tipo === 'texto' ? `≤${c.limite}` : tr(`masa.tipoCol_${c.tipo}`);
    return `<th class="${c ? '' : 'sobra'}" title="${esc(c ? c.usos.join('\n') : det)}"><span>${esc(k)}</span><small>${esc(det)}</small></th>`;
  }).join('');
  const cuerpo = filas.map((f, i) => `<tr><td class="lt-n">${i + 1}</td>${tcols.map((k) => {
    const p = r.problemas.get(`${i}:${k}`);
    return `<td class="${claseProblema(p)}"><input data-f="${i}" data-c="${esc(k)}" value="${esc(f[k] ?? '')}" ${p ? `title="${esc(mensajeProblema(p))}"` : ''} aria-label="${esc(`${k}, ${tr('masa.fila')} ${i + 1}`)}" spellcheck="false"></td>`;
  }).join('')}<td class="lt-quitar"><button type="button" data-quitar="${i}" title="${tr('masa.quitarFila')}" aria-label="${tr('masa.quitarFila')} ${i + 1}">×</button></td></tr>`).join('');

  panel.innerHTML = `
    <div class="lt-herr">
      <button type="button" id="lt-subir">${tr('masa.subir')}</button>
      <button type="button" id="lt-pegar" class="${cajaAbierta === 'pegar' ? 'activo' : ''}" aria-expanded="${cajaAbierta === 'pegar'}">${tr('masa.pegar')}</button>
      <button type="button" id="lt-ia" class="${cajaAbierta === 'ia' ? 'activo' : ''}" aria-expanded="${cajaAbierta === 'ia'}">${tr('masa.pedirIA')}</button>
      <button type="button" id="lt-bajar-csv">${tr('masa.bajarCSV')}</button>
      <span class="espacio"></span>
      <span class="lt-resumen" id="lt-resumen-datos"></span>
      <button type="button" class="primario" id="lt-a-resultado" ${filas.length ? '' : 'disabled'}>${tr('masa.siguienteResultado')}</button>
    </div>
    ${cajaAbierta === 'pegar' ? `<div class="lt-caja">
      <p>${tr('masa.pegarAyuda')}</p>
      <textarea id="lt-pegar-txt" rows="6" spellcheck="false" placeholder="${esc(cols.map((c) => c.col).join(';'))}"></textarea>
      <div class="lt-caja-bot"><button type="button" id="lt-pegar-cancel">${tr('comun.cancelar')}</button>
        <button type="button" id="lt-pegar-anadir" ${estado.hoja.filas.length ? '' : 'hidden'}>${tr('masa.anadirFinal')}</button>
        <button type="button" class="primario" id="lt-pegar-ok">${tr(estado.hoja.filas.length ? 'masa.reemplazar' : 'masa.usarDatos')}</button></div>
    </div>` : ''}
    ${cajaAbierta === 'ia' ? `<div class="lt-caja">
      <ol><li>${tr('masa.ia_a')}</li><li>${tr('masa.ia_b')}</li><li>${tr('masa.ia_c')}</li></ol>
      <textarea id="lt-ia-txt" rows="9" readonly spellcheck="false">${esc(instruccionIA(cols))}</textarea>
      <div class="lt-caja-bot"><button type="button" id="lt-ia-cerrar">${tr('comun.cerrar')}</button>
        <button type="button" class="primario" id="lt-ia-copiar">${tr('masa.copiarInstruccion')}</button></div>
    </div>` : ''}
    ${r.faltan.length && filas.length ? `<p class="lt-aviso">${tr('masa.faltan', { lista: r.faltan.map((x) => `<code>${esc(x)}</code>`).join(' ') })}</p>` : ''}
    ${r.recortadas ? `<p class="lt-aviso">${tr('masa.recortadas', { max: MAX_FILAS, n: r.recortadas })}</p>` : ''}
    <div class="lt-tabla-caja"><table class="lt-hoja">
      <thead><tr><th class="lt-n">#</th>${cabecera}<th></th></tr></thead>
      <tbody>${cuerpo}</tbody>
    </table>
    ${filas.length ? '' : `<p class="lt-vacio lt-hoja-vacia">${tr('masa.hojaVacia')}</p>`}
    <button type="button" id="lt-fila-nueva">${tr('masa.filaNueva')}</button></div>
    <p class="lt-celda" id="lt-celda" aria-live="polite">${tr('masa.celdaAyuda')}</p>`;
  pintarResumenDatos(r);

  const $ = (s) => panel.querySelector(s);
  $('#lt-subir').addEventListener('click', () => capa.querySelector('#lt-archivo').click());
  $('#lt-pegar').addEventListener('click', () => { cajaAbierta = cajaAbierta === 'pegar' ? null : 'pegar'; pintar(); capa.querySelector('#lt-pegar-txt')?.focus(); });
  $('#lt-ia').addEventListener('click', () => { cajaAbierta = cajaAbierta === 'ia' ? null : 'ia'; pintar(); });
  $('#lt-bajar-csv').addEventListener('click', () => {
    const cs = columnasTabla(cols);
    const filasCsv = estado.hoja.filas.length ? estado.hoja.filas : [Object.fromEntries(cs.map((k) => [k, '']))];
    descargar(tr('masa.archivoCSV'), escribirCSV(cs, filasCsv), 'text/csv');
  });
  $('#lt-a-resultado').addEventListener('click', () => irA('resultado'));
  $('#lt-fila-nueva').addEventListener('click', () => {
    estado.hoja.columnas = columnasTabla(cols);
    estado.hoja.filas.push({});
    guardar(); pintar();
    const ult = capa.querySelectorAll('[data-panel="datos"] tbody tr');
    ult[ult.length - 1]?.querySelector('input')?.focus();
  });
  $('#lt-pegar-cancel')?.addEventListener('click', () => { cajaAbierta = null; pintar(); });
  $('#lt-pegar-ok')?.addEventListener('click', () => usarTexto($('#lt-pegar-txt').value, 'reemplazar'));
  $('#lt-pegar-anadir')?.addEventListener('click', () => usarTexto($('#lt-pegar-txt').value, 'anadir'));
  $('#lt-ia-cerrar')?.addEventListener('click', () => { cajaAbierta = null; pintar(); });
  $('#lt-ia-copiar')?.addEventListener('click', async () => {
    const txt = $('#lt-ia-txt');
    try { await navigator.clipboard.writeText(txt.value); } catch { txt.select(); document.execCommand?.('copy'); }
    toast(tr('masa.instruccionCopiada'), false, 4000);
  });
  panel.querySelectorAll('[data-quitar]').forEach((b) => b.addEventListener('click', () => {
    estado.hoja.filas.splice(Number(b.dataset.quitar), 1);
    guardar(); pintar();
  }));
  // La línea de abajo cuenta la celda donde estás: columna, fila, caracteres y dónde sale en la página
  const contar = (inp, p) => {
    const k = inp.dataset.c, c = info[k];
    const largo = inp.value.trim().length;
    const partes = [`<code>${esc(k)}</code> · ${tr('masa.fila')} ${Number(inp.dataset.f) + 1}`];
    if (c?.limite != null) partes.push(`<span class="${largo > c.limite ? 'mal' : ''}">${tr('masa.caracteres', { n: largo, max: c.limite })}</span>`);
    if (p && p.tipo !== 'larga') partes.push(`<span class="${claseProblema(p)}">${esc(mensajeProblema(p))}</span>`); // la larga ya la dice la cuenta
    if (c) partes.push(tr('masa.seUsaEn', { donde: esc(c.usos.join(' · ')) }));
    $('#lt-celda').innerHTML = partes.join(' — ');
  };
  panel.querySelectorAll('[data-f]').forEach((inp) => inp.addEventListener('focus', () => contar(inp, r.problemas.get(`${inp.dataset.f}:${inp.dataset.c}`))));
  // editar una celda: se guarda y se revisa SOLO esa celda (sin repintar la tabla: el foco y el cursor siguen ahí)
  panel.querySelectorAll('[data-f]').forEach((inp) => inp.addEventListener('input', () => {
    const i = Number(inp.dataset.f), k = inp.dataset.c;
    if (!estado.hoja.columnas.includes(k)) estado.hoja.columnas = columnasTabla(cols);
    estado.hoja.filas[i][k] = inp.value;
    guardar();
    const r2 = revisarHoja(cols, estado.hoja);
    const p = r2.problemas.get(`${i}:${k}`);
    inp.parentElement.className = claseProblema(p);
    if (p) inp.title = mensajeProblema(p); else inp.removeAttribute('title');
    contar(inp, p);
    pintarResumenDatos(r2);
  }));
}

/** Resumen de la hoja: N páginas y cuántas celdas tienen cada problema. */
function pintarResumenDatos(r) {
  const el = capa.querySelector('#lt-resumen-datos');
  if (!el) return;
  const partes = [tr(r.filas === 1 ? 'masa.saleUna' : 'masa.salen', { n: r.filas })];
  const malas = r.cuenta.larga + r.cuenta.foto + r.cuenta.enlace + r.cuenta.whatsapp;
  if (malas) partes.push(`<span class="mal">${tr(malas === 1 ? 'masa.malaUna' : 'masa.malas', { n: malas })}</span>`);
  if (r.cuenta.vacia) partes.push(`<span class="vacia">${tr(r.cuenta.vacia === 1 ? 'masa.vaciaUna' : 'masa.vacias', { n: r.cuenta.vacia })}</span>`);
  if (!malas && !r.cuenta.vacia && r.filas) partes.push(`<span class="bien">${tr('masa.todoBien')}</span>`);
  el.innerHTML = partes.join(' · ');
}

/** Usa un texto (CSV subido o pegado, o la respuesta de una IA) como hoja: reemplaza la que hay o añade al final. */
function usarTexto(texto, modo) {
  const cols = columnas();
  const hoja = leerCSV(extraerCSV(texto, cols.map((c) => c.col)));
  if (!hoja.filas.length) { toast(tr('masa.sinFilas'), true, 5000); return; }
  if (modo === 'anadir') {
    estado.hoja.columnas = [...new Set([...estado.hoja.columnas, ...hoja.columnas])];
    estado.hoja.filas.push(...hoja.filas);
  } else estado.hoja = { columnas: hoja.columnas, filas: hoja.filas };
  guardar();
  cajaAbierta = null;
  const sinCasar = cols.filter((c) => !hoja.columnas.includes(c.col)).map((c) => c.col);
  toast(tr(hoja.filas.length === 1 ? 'masa.leidaUna' : 'masa.leidas', { n: hoja.filas.length }) + (sinCasar.length ? ` ${tr('masa.leidasFaltan', { lista: sinCasar.join(', ') })}` : ''), sinCasar.length > 0, 6000);
  irA('datos');
}

/** Texto de un archivo subido. Excel guarda el "CSV" normal en la codificación de Windows (no UTF-8): si no es UTF-8
 *  válido se lee como windows-1252, para que "Café" no salga como "CafÃ©". */
async function leerArchivo(archivo) {
  const bytes = await archivo.arrayBuffer();
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('windows-1252').decode(bytes); }
}

// =====================================================================================================
// 3 · RESULTADO
// =====================================================================================================
let movil = false;

function pintarResultado(cols) {
  const panel = capa.querySelector('[data-panel="resultado"]');
  const hoja = estado.hoja;
  if (!cols.length || !hoja.filas.length) {
    const ir = cols.length ? 'datos' : 'plantilla';
    panel.innerHTML = `<div class="lt-intro"><p>${tr(cols.length ? 'masa.primeroDatos' : 'masa.primeroPlantilla')}</p><button type="button" class="primario" id="lt-ir">${tr(cols.length ? 'masa.irDatos' : 'masa.irPlantilla')}</button></div>`;
    panel.querySelector('#lt-ir').addEventListener('click', () => irA(ir));
    return;
  }
  const r = revisarHoja(cols, hoja);
  const nombres = nombresDeArchivo(hoja);
  filaVista = Math.max(0, Math.min(filaVista, nombres.length - 1));
  const problemasDe = (i) => cols.map((c) => [c.col, r.problemas.get(`${i}:${c.col}`)]).filter(([, p]) => p);
  const lista = nombres.map((n, i) => {
    const ps = problemasDe(i);
    const estadoFila = ps.some(([, p]) => p.tipo !== 'vacia') ? 'mal' : ps.length ? 'vacia' : 'bien';
    return `<li><button type="button" data-ver="${i}" class="${i === filaVista ? 'activo' : ''}" aria-current="${i === filaVista}"><span class="lt-punto ${estadoFila}" aria-hidden="true"></span>${esc(n)}</button></li>`;
  }).join('');
  const ps = problemasDe(filaVista);
  panel.innerHTML = `
    <aside class="lt-lista"><p class="lt-resumen">${tr(r.filas === 1 ? 'masa.saleUna' : 'masa.salen', { n: r.filas })}</p><ol>${lista}</ol></aside>
    <div class="lt-ver">
      <div class="lt-herr">
        <button type="button" class="ico" id="lt-ant" ${filaVista ? '' : 'disabled'} aria-label="${tr('masa.anterior')}">◀</button>
        <span class="lt-cual">${tr('masa.paginaDe', { n: filaVista + 1, total: nombres.length })} · <code>${esc(nombres[filaVista])}</code></span>
        <button type="button" class="ico" id="lt-sig" ${filaVista < nombres.length - 1 ? '' : 'disabled'} aria-label="${tr('masa.siguiente')}">▶</button>
        <span class="grupo" role="group" aria-label="${tr('previa.modo')}">
          <button type="button" class="vista ${movil ? '' : 'activo'}" id="lt-esc" aria-pressed="${!movil}">${tr('comun.escritorio')}</button>
          <button type="button" class="vista ${movil ? 'activo' : ''}" id="lt-mov" aria-pressed="${movil}">${tr('comun.movil')}</button>
        </span>
        <span class="espacio"></span>
        <button type="button" id="lt-una">${tr('masa.bajarUna')}</button>
        <button type="button" class="primario" id="lt-zip">${tr('masa.descargar', { n: r.filas })}</button>
      </div>
      ${ps.length ? `<ul class="lt-problemas">${ps.map(([k, p]) => `<li class="${claseProblema(p)}"><code>${esc(k)}</code>: ${esc(mensajeProblema(p))}</li>`).join('')}</ul>` : ''}
      <div class="lt-escenario ${movil ? 'movil' : ''}"><iframe id="lt-frame" title="${tr('masa.marco')}" sandbox="allow-scripts"></iframe></div>
    </div>`;
  panel.querySelector('#lt-frame').srcdoc = conPuente(paginaDeFila(getState().page, hoja.filas[filaVista], cols));
  panel.querySelectorAll('[data-ver]').forEach((b) => b.addEventListener('click', () => { filaVista = Number(b.dataset.ver); pintar(); capa.querySelector(`[data-ver="${filaVista}"]`)?.focus(); }));
  panel.querySelector('#lt-ant').addEventListener('click', () => { filaVista--; pintar(); });
  panel.querySelector('#lt-sig').addEventListener('click', () => { filaVista++; pintar(); });
  panel.querySelector('#lt-esc').addEventListener('click', () => { movil = false; pintar(); });
  panel.querySelector('#lt-mov').addEventListener('click', () => { movil = true; pintar(); });
  panel.querySelector('#lt-una').addEventListener('click', () => descargar(nombres[filaVista], paginaDeFila(getState().page, hoja.filas[filaVista], cols)));
  panel.querySelector('#lt-zip').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    b.disabled = true; b.textContent = tr('masa.generando');
    await new Promise((res) => setTimeout(res, 30)); // que se pinte "Generando…" antes del trabajo pesado
    try {
      const paginas = generarPaginas(getState().page, hoja, cols);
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
    b.disabled = false; b.textContent = tr('masa.descargar', { n: r.filas });
  });
}
