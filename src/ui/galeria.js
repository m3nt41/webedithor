// GALERÍA DE PLANTILLAS (Archivo → Página nueva / Plantillas…, y sola la primera vez que se abre el editor).
// Se elige cómo empezar: en blanco, una de fábrica o una de "Mis plantillas". Se cierra al elegir o con la X / Esc.
// También vive aquí lo que guarda el usuario: "Guardar como plantilla" (página entera) y "Mis secciones" (la pestaña
// Añadir las lista; se guardan desde la cabecera del inspector de una sección).
// La lógica (leer, guardar, importar, copiar con ids nuevos) es core/plantillas.js; aquí, diálogo y localStorage.

import { t as tr, idioma } from '../i18n/index.js';
import { getState, replacePage, newPage, mutate, select, undo, addElement, nadaGuardado, guardadoDanado, puedeDeshacer } from '../core/store.js';
import {
  leerMias, guardarPagina, guardarSeccion, quitar, paginaDesde, seccionesDesde, seccionDesde,
  exportarMias, importarMias, deFabrica, CLAVE_MIAS, CLAVE_GALERIA_VISTA,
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

function escribirMias(nuevas) {
  try { localStorage.setItem(CLAVE_MIAS, JSON.stringify(nuevas)); } catch {
    toast(tr('galeria.sinSitio'), true, 7000); // localStorage lleno (fotos subidas dentro de la página, casi siempre)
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
  const nombre = prompt(tr('galeria.nombrePlantilla'), page.content?.title ?? '');
  if (nombre === null) return;
  const nuevas = guardarPagina(misPlantillas(), page, nombre);
  if (escribirMias(nuevas)) toast(tr('galeria.plantillaGuardada', { nombre: nuevas.paginas[0].nombre }));
}

/** Inspector de una sección → "Guardar en Mis secciones". */
export function guardarEnMisSecciones(nodo) {
  const nombre = prompt(tr('galeria.nombreSeccion'), nombreVisible(nodo.name));
  if (nombre === null) return;
  const nuevas = guardarSeccion(misPlantillas(), nodo, nombre);
  if (escribirMias(nuevas)) toast(tr('galeria.seccionGuardada', { nombre: nuevas.secciones[0].nombre }));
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
let tAviso = 0;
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
  el.querySelector('button').addEventListener('click', () => { undo(); el.hidden = true; clearTimeout(tAviso); });
  clearTimeout(tAviso);
  tAviso = setTimeout(() => { el.hidden = true; }, 8000);
}

// ---------------------------------------------------------------- la galería
let dlg = null;
let modo = 'nueva'; // 'nueva' (Página nueva) | 'plantillas' (Plantillas…: ofrece añadir sus secciones)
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
  modo = m;
  try { localStorage.setItem(CLAVE_GALERIA_VISTA, '1'); } catch { /* da igual */ }
  if (!dlg) crear();
  dlg.querySelector('#gal-titulo').textContent = tr(modo === 'plantillas' ? 'galeria.tituloPlantillas' : 'galeria.titulo');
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
      <h3>${tr('galeria.mias')}</h3>
      <div class="gal-rejilla" id="gal-mias"></div>
    </div>
    <footer class="gal-pie">
      <span class="gal-nota">${tr('galeria.notaMias')}</span>
      <span class="espacio"></span>
      <button type="button" id="gal-importar">${tr('galeria.importar')}</button>
      <button type="button" id="gal-exportar">${tr('galeria.exportar')}</button>
      <input type="file" id="gal-archivo" accept=".json,application/json" hidden>
    </footer>`;
  document.body.append(dlg);
  dlg.querySelector('#gal-cerrar').addEventListener('click', () => dlg.close());
  const blanco = dlg.querySelector('#gal-blanco');
  blanco.addEventListener('click', () => elegir(blanco, { nombre: tr('galeria.blanco') }));
  dlg.addEventListener('close', () => {
    if (dlg.open) return;
    turnoPintado++;
    dlg.querySelectorAll('.gal-opciones').forEach((op) => op.remove());
    for (const lista of dlg.querySelectorAll('.gal-rejilla')) {
      limpiarTarjetas(lista);
      lista.replaceChildren();
    }
  });
  // clic en el fondo oscuro (fuera de la caja) = cerrar
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.querySelector('#gal-exportar').addEventListener('click', () => {
    const m = misPlantillas();
    if (!m.paginas.length && !m.secciones.length) { toast(tr('galeria.nadaQueExportar'), true); return; }
    descargar('mis-plantillas.json', exportarMias(m), 'application/json');
  });
  const archivo = dlg.querySelector('#gal-archivo');
  dlg.querySelector('#gal-importar').addEventListener('click', () => archivo.click());
  archivo.addEventListener('change', async () => {
    const f = archivo.files[0];
    archivo.value = '';
    if (!f) return;
    const r = importarMias(misPlantillas(), await f.text());
    if (r.error) { toast(tr(r.error), true, 6000); return; }
    if (escribirMias(r.mias)) { toast(tr('galeria.importadas', { n: r.nuevas })); pintar(); }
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
  previa.addEventListener('click', () => verPlantilla(art, { nombre, page }));
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'gal-elegir';
  btn.textContent = tr('galeria.usarPlantilla');
  btn.setAttribute('aria-label', tr('galeria.usarNombre', { nombre }));
  btn.addEventListener('click', () => elegir(art, { nombre, page }));
  art.append(previa, btn);
  if (origen === 'mia') {
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'gal-quitar';
    x.title = tr('galeria.quitar', { nombre });
    x.setAttribute('aria-label', x.title);
    x.innerHTML = SVG_CERRAR;
    x.addEventListener('click', () => {
      if (confirm(tr('galeria.confirmaQuitar', { nombre }))) { escribirMias(quitar(misPlantillas(), 'paginas', id)); pintar(); }
    });
    art.append(x);
  }
  return art;
}

async function pintar() {
  const turno = ++turnoPintado;
  const tiene = getState().page.children.length > 0;
  dlg.querySelector('#gal-sub').textContent = tr(modo === 'plantillas' && tiene ? 'galeria.subAnadir' : 'galeria.sub');
  const lista = dlg.querySelector('#gal-mias');
  limpiarTarjetas(lista);
  const m = misPlantillas().paginas;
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

function verPlantilla(art, { nombre, page }) {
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
    elegir(art, { nombre, page });
  });
  const volver = ventana.querySelector('.gal-volver');
  volver.addEventListener('click', () => ventana.close());
  marco.srcdoc = conPuente(exportHTML(page), { soloAnclas: true });
  ventana.showModal();
  volver.focus();
}

/** Al pulsar una tarjeta. */
function elegir(art, { nombre, page }) {
  const tiene = getState().page.children.length > 0;
  const blanco = !page;
  // Plantillas… con algo en la página: se pregunta cómo (la de "En blanco" solo puede reemplazar)
  if (modo === 'plantillas' && tiene && !blanco) { preguntar(art, nombre, page); return; }
  // la landing de muestra de la demo, sin tocar, no es trabajo de nadie: no se pregunta
  const intacta = nadaGuardado() && !puedeDeshacer();
  if (tiene && !intacta && !confirm(tr('barra.confirmaNueva'))) return;
  usarComoNueva(nombre, page);
}

function usarComoNueva(nombre, page) {
  if (!page) newPage();
  else replacePage(paginaDesde(page));
  dlg.close();
  avisoDeshacer(page ? tr('galeria.puesta', { nombre }) : tr('galeria.enBlancoPuesta'));
}

function anadirAlFinal(nombre, page) {
  let primera = null;
  mutate((actual) => {
    const nuevas = seccionesDesde(page, actual);
    primera = nuevas[0]?.id ?? null;
    actual.children.push(...nuevas);
  });
  dlg.close();
  if (primera) select(primera); // el lienzo baja a la primera sección añadida
  avisoDeshacer(tr('galeria.anadidas', { nombre }));
}

/** Las dos opciones encima de la tarjeta. Esc o clic fuera de ellas = no hacer nada. */
function preguntar(art, nombre, page) {
  dlg.querySelectorAll('.gal-opciones').forEach((o) => o.remove());
  const op = document.createElement('div');
  op.className = 'gal-opciones';
  op.innerHTML = `<button type="button" class="primario" data-op="nueva">${tr('galeria.usarNueva')}</button>
    <button type="button" data-op="anadir">${tr('galeria.anadirFinal')}</button>
    <button type="button" data-op="no" class="gal-no">${tr('comun.cancelar')}</button>`;
  art.append(op);
  op.querySelector('[data-op=nueva]').focus();
  op.addEventListener('click', (e) => {
    const o = e.target.closest('[data-op]')?.dataset.op;
    if (o === 'nueva') usarComoNueva(nombre, page);
    else if (o === 'anadir') anadirAlFinal(nombre, page);
    else if (o === 'no') op.remove();
  });
}
