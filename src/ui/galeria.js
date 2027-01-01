// GALERÍA DE PLANTILLAS (Archivo → Página nueva / Plantillas…, y sola la primera vez que se abre el editor).
// Se elige cómo empezar: en blanco, una de fábrica o una de "Mis plantillas". Se cierra al elegir o con la X / Esc.
// También vive aquí lo que guarda el usuario: "Guardar como plantilla" (página entera) y "Mis secciones" (la pestaña
// Añadir las lista; se guardan desde la cabecera del inspector de una sección).
// La lógica (leer, guardar, importar, copiar con ids nuevos) es core/plantillas.js; aquí, diálogo y localStorage.

import { t as tr, idioma } from '../i18n/index.js';
import { getState, replacePage, newPage, subscribe, undo, addElement, nadaGuardado, guardadoDanado, puedeDeshacer } from '../core/store.js';
import {
  leerMias, guardarPagina, guardarSeccion, quitar, paginaDesde, seccionDesde,
  exportarMias, importarMias, deFabrica, CLAVE_MIAS, CLAVE_GALERIA_VISTA, MAX_MIAS,
} from '../core/plantillas.js';
import { PLANTILLAS_GZ } from '../plantillas/plantillas-data.js';
import { renderNode } from '../render/renderer.js';
import { descargar, exportHTML } from '../export/exporter.js';
import { nombreVisible } from '../i18n/nombres.js';
import { toast } from './plania.js';
import { SVG_CERRAR, SVG_MAS } from './iconos.js';
import { conPuente } from './vistaprevia.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// ---------------------------------------------------------------- Mis plantillas y Mis secciones (localStorage)
let mias = null;
const oyentes = new Set();

/** Lo guardado por el usuario: { paginas: [...], secciones: [...] }. */
export function misPlantillas() {
  if (!mias) {
    let texto = null;
    try { texto = localStorage.getItem(CLAVE_MIAS); } catch { /* modo privado o bloqueado */ }
    mias = leerMias(texto);
  }
  return mias;
}

/** Avisa cuando cambian (la pestaña Añadir repinta "Mis secciones"). */
export const alCambiarMias = (fn) => { oyentes.add(fn); };

// Un aviso fuera del diálogo modal puede quedar oculto detrás del pie.
function avisar(mensaje, error = true) {
  if (!dlg?.open) return toast(mensaje, error, 7000);
  const nota = dlg.querySelector('.gal-nota');
  nota.textContent = mensaje;
  nota.style.color = 'inherit';
}

function escribirMias(nuevas) {
  try { localStorage.setItem(CLAVE_MIAS, JSON.stringify(nuevas)); } catch {
    avisar(tr('galeria.sinSitio'));
    return false;
  }
  mias = nuevas;
  oyentes.forEach((f) => f());
  return true;
}

/** Archivo → Guardar como plantilla. */
export function guardarComoPlantilla() {
  const { page } = getState();
  if (!page.children.length) { toast(tr('galeria.vaciaNoSeGuarda'), true); return; }
  if (misPlantillas().paginas.length >= MAX_MIAS) return avisar(tr('galeria.limitePaginas', { n: MAX_MIAS }));
  const nombre = prompt(tr('galeria.nombrePlantilla'), page.content?.title ?? '');
  if (nombre === null) return;
  const nuevas = guardarPagina(misPlantillas(), page, nombre);
  if (nuevas !== misPlantillas() && escribirMias(nuevas)) toast(tr('galeria.plantillaGuardada', { nombre: nuevas.paginas[0].nombre }));
}

/** Inspector de una sección → "Guardar en Mis secciones". */
export function guardarEnMisSecciones(nodo) {
  if (misPlantillas().secciones.length >= MAX_MIAS) return avisar(tr('galeria.limiteSecciones', { n: MAX_MIAS }));
  const nombre = prompt(tr('galeria.nombreSeccion'), nombreVisible(nodo.name));
  if (nombre === null) return;
  const nuevas = guardarSeccion(misPlantillas(), nodo, nombre);
  if (nuevas !== misPlantillas() && escribirMias(nuevas)) toast(tr('galeria.seccionGuardada', { nombre: nuevas.secciones[0].nombre }));
}

/** Añadir → Mis secciones: la inserta como un bloque (tras la sección seleccionada o al final). */
export function insertarMiSeccion(id) {
  const s = misPlantillas().secciones.find((x) => x.id === id);
  const nodo = s && seccionDesde(s.nodo);
  if (nodo) addElement(nodo);
}

/** Quita una de Mis secciones (pregunta antes: no se puede deshacer). */
export function quitarMiSeccion(id) {
  const s = misPlantillas().secciones.find((x) => x.id === id);
  if (s && confirm(tr('galeria.confirmaQuitar', { nombre: s.nombre }))) escribirMias(quitar(misPlantillas(), 'secciones', id));
}

// ---------------------------------------------------------------- plantillas de fábrica (comprimidas en el build)
let fabrica = null;
/** Las de fábrica, ya descomprimidas (una vez). Si el navegador no sabe descomprimir, lista vacía. */
function plantillasDeFabrica() {
  if (!fabrica) {
    fabrica = Promise.all(PLANTILLAS_GZ.map(async (b64) => {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const flujo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Response(flujo).json();
    }).map((p) => p.catch(() => null))).then((lista) => lista.filter(Boolean));
  }
  return fabrica;
}

// ---------------------------------------------------------------- miniatura: la página real dibujada y encogida
const ANCHO_MINI = 1280, ALTO_MINI = 820; // lo que se ve: el primer pantallazo de la página
function miniatura(page) {
  const caja = document.createElement('span');
  caja.className = 'gal-mini';
  caja.setAttribute('aria-hidden', 'true');
  caja.inert = true;
  const raiz = caja.attachShadow({ mode: 'open' });
  raiz.innerHTML = `<style>:host{display:block;overflow:hidden;pointer-events:none}.m{width:${ANCHO_MINI}px;height:${ALTO_MINI}px;overflow:hidden;transform-origin:0 0;color:#111;font:16px system-ui,sans-serif;line-height:normal;text-align:left;--lw:12.8px;--alto-v:${ALTO_MINI}px}img{max-width:100%;display:block}</style><div class="m"></div>`;
  const m = raiz.querySelector('.m');
  // solo las primeras secciones: es lo que se ve y así no se dibuja la página entera
  const dibujo = renderNode({ ...page, children: page.children.slice(0, 4) }, 'desktop');
  dibujo.style.minHeight = '100%';
  m.append(dibujo);
  observadorMini.observe(caja);
  return caja;
}

const observadorMini = new ResizeObserver((entradas) => {
  for (const { target, contentRect } of entradas) {
    if (contentRect.width) target.shadowRoot.querySelector('.m').style.transform = `scale(${contentRect.width / ANCHO_MINI})`;
  }
});

function limpiarTarjetas(lista) {
  for (const mini of lista.querySelectorAll('.gal-mini')) observadorMini.unobserve(mini);
}

// ---------------------------------------------------------------- aviso con "Deshacer"
function avisoDeshacer(texto) {
  let el = document.getElementById('toast-deshacer');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast-deshacer';
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  document.getElementById('toast-ia')?.setAttribute('hidden', ''); // saldría en el mismo sitio, encima
  el.innerHTML = `<span>${esc(texto)}</span><button type="button">${tr('galeria.deshacer')}</button>`;
  el.hidden = false;
  el.querySelector('button').addEventListener('click', undo);
  // Al editar o deshacer con el teclado, el aviso ya no corresponde al último cambio.
  const aplicada = getState().page;
  const cancelar = subscribe((s) => { if (s.page !== aplicada) cerrar(); });
  const timer = setTimeout(cerrar, 8000);
  function cerrar() {
    clearTimeout(timer);
    cancelar();
    el.hidden = true;
  }
}

// ---------------------------------------------------------------- la galería
let dlg = null;
let turnoPintado = 0;

/** ¿Sale sola al abrir el editor? Solo la primera vez, con nada guardado (ni dañado). Los navegadores manejados por
 *  tests (navigator.webdriver) no la ven, salvo que la página lleve ?galeria=1: si no, taparía todos los tests. */
export function debeSalirSola() {
  let vista = true;
  try { vista = localStorage.getItem(CLAVE_GALERIA_VISTA) === '1'; } catch { /* sin localStorage: no molestar */ }
  if (navigator.webdriver && !/[?&]galeria=1\b/.test(location.search)) return false;
  return !vista && nadaGuardado() && !guardadoDanado();
}

/** Abre la galería. m = 'nueva' o 'plantillas'. */
export function abrirGaleria(m = 'nueva') {
  try { localStorage.setItem(CLAVE_GALERIA_VISTA, '1'); } catch { /* da igual */ }
  if (!dlg) crear();
  dlg.querySelector('#gal-titulo').textContent = tr(m === 'plantillas' ? 'galeria.tituloPlantillas' : 'galeria.titulo');
  pintar();
  if (!dlg.open) dlg.showModal();
}

function crear() {
  dlg = document.createElement('dialog');
  dlg.id = 'galeria';
  dlg.setAttribute('aria-labelledby', 'gal-titulo');
  dlg.innerHTML = `
    <header class="gal-cab">
      <div><h2 id="gal-titulo"></h2><p class="gal-sub" id="gal-sub"></p></div>
      <button type="button" class="gal-x" id="gal-cerrar" title="${tr('comun.cerrar')}" aria-label="${tr('comun.cerrar')}">${SVG_CERRAR}</button>
    </header>
    <div class="gal-cuerpo">
      <div class="gal-titular">
        <h3>${tr('galeria.coleccion')}</h3>
        <button type="button" id="gal-blanco" class="gal-secundario">${SVG_MAS}${tr('galeria.blanco')}</button>
      </div>
      <div class="gal-rejilla gal-coleccion" id="gal-coleccion" aria-busy="true"></div>
      <details class="gal-clasicas" id="gal-clasicas">
        <summary>${tr('galeria.clasicas')}</summary>
        <div class="gal-rejilla" id="gal-fabrica"></div>
      </details>
      <h3>${tr('galeria.mias')} <small id="gal-cuenta"></small></h3>
      <div class="gal-rejilla" id="gal-mias"></div>
    </div>
    <footer class="gal-pie">
      <span class="gal-nota" role="status">${tr('galeria.notaMias')}</span>
      <span class="espacio"></span>
      <button type="button" id="gal-importar">${tr('galeria.importar')}</button>
      <button type="button" id="gal-exportar">${tr('galeria.exportar')}</button>
      <input type="file" id="gal-archivo" accept=".json,application/json" hidden>
    </footer>`;
  document.body.append(dlg);
  dlg.querySelector('#gal-cerrar').addEventListener('click', () => dlg.close());
  const blanco = dlg.querySelector('#gal-blanco');
  blanco.addEventListener('click', () => elegir());
  dlg.addEventListener('close', () => {
    if (dlg.open) return;
    turnoPintado++;
    for (const lista of dlg.querySelectorAll('.gal-rejilla')) {
      limpiarTarjetas(lista);
      lista.replaceChildren();
    }
  });
  // clic en el fondo oscuro (fuera de la caja) = cerrar
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.querySelector('#gal-exportar').addEventListener('click', () => {
    const m = misPlantillas();
    if (!m.paginas.length && !m.secciones.length) return avisar(tr('galeria.nadaQueExportar'));
    descargar('mis-plantillas.json', exportarMias(m), 'application/json');
  });
  const archivo = dlg.querySelector('#gal-archivo');
  dlg.querySelector('#gal-importar').addEventListener('click', () => archivo.click());
  archivo.addEventListener('change', async () => {
    const f = archivo.files[0];
    archivo.value = '';
    if (!f) return;
    let texto;
    try { texto = await f.text(); } catch { return avisar(tr('galeria.archivoRaro')); }
    const r = importarMias(misPlantillas(), texto);
    if (r.error) return avisar(tr(r.error, r.faltan));
    if (!r.nuevas) return avisar(tr('galeria.sinNuevas'), false);
    if (escribirMias(r.mias)) {
      pintar();
      avisar(tr('galeria.importadas', { n: r.nuevas }), false);
    }
  });
}

/** Una tarjeta abre su vista previa. La acción explícita usa la plantilla directamente. */
function tarjeta({ id, nombre, descripcion, page, origen }) {
  const art = document.createElement('article');
  art.className = 'gal-tarjeta';
  art.dataset.plantilla = id;
  const previa = document.createElement('button');
  previa.type = 'button';
  previa.className = 'gal-ver';
  previa.innerHTML = `<span class="gal-nombre">${esc(nombre)}</span>${descripcion ? `<span class="gal-desc">${esc(descripcion)}</span>` : ''}<span class="gal-ver-texto">${tr('comun.vistaPrevia')}</span>`;
  previa.prepend(miniatura(page));
  previa.setAttribute('aria-label', tr('galeria.ver', { nombre }));
  previa.addEventListener('click', () => verPlantilla({ nombre, page }));
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'gal-elegir';
  btn.textContent = tr('galeria.usarPlantilla');
  btn.setAttribute('aria-label', tr('galeria.usarNombre', { nombre }));
  btn.addEventListener('click', () => elegir(nombre, page));
  art.append(previa, btn);
  if (origen === 'mia') {
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'gal-quitar';
    x.title = tr('galeria.quitar', { nombre });
    x.setAttribute('aria-label', x.title);
    x.innerHTML = SVG_CERRAR;
    x.addEventListener('click', () => {
      if (!confirm(tr('galeria.confirmaQuitar', { nombre }))) return;
      if (escribirMias(quitar(misPlantillas(), 'paginas', id))) pintar();
    });
    art.append(x);
  }
  return art;
}

async function pintar() {
  const turno = ++turnoPintado;
  const tiene = getState().page.children.length > 0;
  dlg.querySelector('#gal-sub').textContent = tr(tiene ? 'galeria.subReemplazar' : 'galeria.sub');
  const lista = dlg.querySelector('#gal-mias');
  limpiarTarjetas(lista);
  const m = misPlantillas().paginas;
  dlg.querySelector('#gal-cuenta').textContent = `${m.length}/${MAX_MIAS}`;
  const nota = dlg.querySelector('.gal-nota');
  nota.textContent = tr('galeria.notaMias');
  nota.style.color = '';
  lista.replaceChildren(...m.map((x) => tarjeta({ id: x.id, nombre: x.nombre, page: x.page, origen: 'mia' })));
  if (!m.length) lista.innerHTML = `<p class="gal-vacia">${tr('galeria.miasVacia')}</p>`;

  const coleccion = dlg.querySelector('#gal-coleccion');
  coleccion.setAttribute('aria-busy', 'true');
  const fabrica = await plantillasDeFabrica();
  if (turno !== turnoPintado) return;
  const clasicas = dlg.querySelector('#gal-fabrica');
  const pintarGrupo = (destino, esColeccion) => {
    limpiarTarjetas(destino);
    const datos = fabrica.filter((p) => Boolean(p.coleccion) === esColeccion).map((p) => deFabrica(p, idioma));
    destino.replaceChildren(...datos.filter((p) => p.page).map((p) => tarjeta({ ...p, origen: 'fabrica' })));
  };
  pintarGrupo(coleccion, true);
  pintarGrupo(clasicas, false);
  dlg.querySelector('#gal-clasicas').hidden = !clasicas.children.length;
  if (!coleccion.children.length) coleccion.innerHTML = `<p class="gal-vacia">${tr('galeria.coleccionVacia')}</p>`;
  coleccion.setAttribute('aria-busy', 'false');
}

function verPlantilla({ nombre, page }) {
  const ventana = document.createElement('dialog');
  ventana.id = 'gal-previa';
  ventana.setAttribute('aria-labelledby', 'gal-previa-titulo');
  ventana.innerHTML = `
    <header class="gal-previa-cab">
      <h2 id="gal-previa-titulo">${esc(nombre)}</h2>
      <div class="gal-previa-vistas" role="group" aria-label="${tr('previa.modo')}">
        <button type="button" data-vista="desktop" aria-pressed="true">${tr('comun.escritorio')}</button>
        <button type="button" data-vista="mobile" aria-pressed="false">${tr('comun.movil')}</button>
      </div>
      <button type="button" class="gal-aplicar">${tr('galeria.usarPlantilla')}</button>
      <button type="button" class="gal-volver">${tr('galeria.volver')}</button>
    </header>
    <div class="gal-previa-escenario">
      <iframe title="${tr('galeria.ver', { nombre: esc(nombre) })}" sandbox="allow-scripts"></iframe>
    </div>`;
  document.body.append(ventana);
  const marco = ventana.querySelector('iframe');
  const alMensaje = (e) => {
    if (e.source === marco.contentWindow && e.data?.vp === 'esc') ventana.close();
  };
  window.addEventListener('message', alMensaje);
  ventana.addEventListener('close', () => {
    window.removeEventListener('message', alMensaje);
    ventana.remove();
  }, { once: true });
  const vistas = ventana.querySelectorAll('[data-vista]');
  for (const boton of vistas) boton.addEventListener('click', () => {
    ventana.classList.toggle('gal-previa-movil', boton.dataset.vista === 'mobile');
    for (const vista of vistas) vista.setAttribute('aria-pressed', String(vista === boton));
  });
  ventana.querySelector('.gal-aplicar').addEventListener('click', () => {
    ventana.close();
    elegir(nombre, page);
  });
  const volver = ventana.querySelector('.gal-volver');
  volver.addEventListener('click', () => ventana.close());
  marco.srcdoc = conPuente(exportHTML(page), { soloAnclas: true });
  ventana.showModal();
  volver.focus();
}

/** La tarjeta y la vista previa aplican la plantilla en un solo paso de Deshacer. */
function elegir(nombre, page) {
  if (page) {
    replacePage(paginaDesde(page));
  } else {
    // En blanco conserva la confirmación salvo en la demo intacta o una página vacía.
    const intacta = nadaGuardado() && !puedeDeshacer();
    if (getState().page.children.length && !intacta && !confirm(tr('barra.confirmaNueva'))) return;
    newPage();
  }
  dlg.close();
  document.querySelector('#preview').scrollTop = 0;
  avisoDeshacer(page ? tr('galeria.puesta', { nombre }) : tr('galeria.enBlancoPuesta'));
}
