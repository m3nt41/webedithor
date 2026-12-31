// BARRA SUPERIOR: menú Archivo (nuevo/abrir/guardar/páginas en masa/IA/idioma), deshacer/rehacer, escritorio/móvil, tiradores,
// ajustes de la página, vista previa y exportar HTML.
// También registra los atajos Ctrl+Z / Ctrl+Y (o Ctrl+Shift+Z).

import { t as tr, idioma, IDIOMAS, NOMBRES, guardarIdioma } from '../i18n/index.js';
import { entradasHTML } from '../core/entradas-html.js';
import { initSoltar } from './soltar.js';
import { walk } from '../core/tree.js';
import { mutate, getState, subscribe, undo, redo, puedeDeshacer, puedeRehacer, setViewMode, replacePage, select } from '../core/store.js';
import { abrirGaleria, guardarComoPlantilla } from './galeria.js';
import { exportHTML, descargar } from '../export/exporter.js';
import { abrirVistaPrevia, vistaPreviaAbierta } from './vistaprevia.js';
import { toast, copiarGuia, copiarInstruccion, abrirDialogoPlan } from './plania.js';
import { abrirDialogoMasa } from './masa.js';
import { lotesDisponibles } from '../core/masa.js';
import { avisoQuitados } from '../core/seguridad.js';
import { PAGINA_DEMO } from '../core/demo.js';

import { tiradoresEncendidos, alternarTiradores, alCambiarTiradores } from './tiradores-pref.js';
import { SVG_TIRADORES, SVG_OJO, SVG_DESHACER, SVG_REHACER, SVG_PAGINA, SVG_FLECHA } from './iconos.js'; // iconos compartidos con la Vista previa

// La T del nombre en forma de rayo: se dibuja ENCIMA de la letra "T", que queda transparente (el texto sigue diciendo WebEdiThor).
// Polígono = la silueta; path = el borde claro de la barra de arriba. Tamaño y posición: .rayo-t en app.css.
const SVG_RAYO_T = '<svg viewBox="0 0 126.4 175.6" aria-hidden="true"><polygon points="16,0 126.4,0 111,28 83.6,28 62.8,71.6 93,71.6 24.6,175.6 44.6,99.2 15.2,99.2 49,28 0,28"/><path d="M0 28 16 0H126.4L111 28"/></svg>';

/** Nombre de archivo a partir del título: "Órbita — estudio" -> orbita-estudio. Sin título: landing. */
const nombreArchivo = (page) => (page.content.title || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'landing';

export function initToolbar(host) {
  // Izquierda: archivo e historial · centro: qué pantalla se edita · derecha: página, vista previa y exportar.
  // Lo que no es de uso constante (nuevo, abrir, guardar, IA, idioma) vive en el menú Archivo, con su nombre completo.
  host.innerHTML = `
    <strong class="marca">WebEdi<span class="rayo-t">T${SVG_RAYO_T}</span>hor</strong>
    <details class="menu" id="menu-archivo">
      <summary>${tr('barra.archivo')} ${SVG_FLECHA}</summary>
      <div class="menu-caja">
        <button id="btn-nuevo">${tr('barra.nuevo')}</button>
        <button id="btn-plantillas">${tr('barra.plantillas')}</button>
        <button id="btn-abrir">${tr('barra.abrir')}</button>
        <button id="btn-entradas-html">${tr('barra.entradasHTML')}</button>
        <button id="btn-guardar">${tr('barra.guardar')}</button>
        <button id="btn-guardar-plantilla">${tr('barra.guardarPlantilla')}</button>
        <button id="btn-masa"${lotesDisponibles() ? '' : ' hidden'}>${tr('masa.menu')}</button>
        ${PAGINA_DEMO ? `<button id="btn-demo">${tr('barra.verDemo')}</button>` : ''}
        <hr>
        <span class="menu-titulo">${tr('ia.titulo')}</span>
        <button id="btn-ia-copiar">${tr('ia.copiar')}</button>
        <button id="btn-ia-enlace">${tr('ia.copiarEnlace')}</button>
        <button id="btn-ia-pegar">${tr('ia.pegar')}</button>
        <hr>
        <label class="menu-campo">${tr('barra.idioma')}
          <select id="sel-idioma" aria-label="Idioma / Language" title="Idioma / Language">
            ${Object.keys(IDIOMAS).map((c) => `<option value="${c}" ${c === idioma ? 'selected' : ''}>${NOMBRES[c]}</option>`).join('')}
          </select></label>
        <p class="menu-nota">${tr('barra.notaGuardado')}</p>
      </div>
    </details>
    <button id="btn-undo" class="ico-btn" title="${tr('barra.deshacerTitulo')}" aria-label="${tr('barra.deshacer')}">${SVG_DESHACER}</button>
    <button id="btn-redo" class="ico-btn" title="${tr('barra.rehacerTitulo')}" aria-label="${tr('barra.rehacer')}">${SVG_REHACER}</button>
    <span class="espacio"></span>
    <span class="grupo" role="group" aria-label="${tr('barra.modoEdicion')}">
      <button id="vista-desktop" class="vista" title="${tr('comun.escritorio')}" aria-label="${tr('comun.escritorio')}" aria-pressed="true">${tr('comun.escritorio')}</button>
      <button id="vista-mobile" class="vista" title="${tr('comun.movil')}" aria-label="${tr('comun.movil')}" aria-pressed="false">${tr('comun.movil')}</button>
    </span>
    <button id="btn-tiradores" class="con-texto" aria-pressed="true">${SVG_TIRADORES}<span class="txt">${tr('barra.tiradores')}</span></button>
    <span class="espacio"></span>
    <button id="btn-pagina" class="con-texto" aria-pressed="false" title="${tr('lateral.ajustesPagina')}" aria-label="${tr('lateral.ajustesPagina')}">${SVG_PAGINA}<span class="txt">${tr('lateral.ajustesPagina')}</span></button>
    <button id="btn-vista-previa" class="con-texto" title="${tr('barra.vistaPreviaTitulo')}" aria-label="${tr('comun.vistaPrevia')}">${SVG_OJO}<span class="txt">${tr('comun.vistaPrevia')}</span></button>
    <button id="btn-exportar" class="primario">${tr('barra.exportar')}</button>
    <input type="file" id="archivo-entradas" accept=".html,.htm,text/html" hidden>
    <input type="file" id="archivo-json" accept=".json,application/json" hidden>
  `;
  const $ = (s) => host.querySelector(s);

  // Idioma del editor: se guarda y se recarga la página (lo editado ya está autoguardado; el historial de deshacer empieza de cero)
  $('#sel-idioma').addEventListener('change', (e) => { if (guardarIdioma(e.target.value)) location.reload(); });
  $('#btn-undo').addEventListener('click', undo);
  $('#btn-redo').addEventListener('click', redo);
  $('#btn-tiradores').addEventListener('click', alternarTiradores);
  $('#btn-vista-previa').addEventListener('click', abrirVistaPrevia);
  $('#vista-desktop').addEventListener('click', () => setViewMode('desktop'));
  $('#vista-mobile').addEventListener('click', () => setViewMode('mobile'));

  $('#btn-pagina').addEventListener('click', () => select(getState().page.id));
  $('#btn-ia-copiar').addEventListener('click', copiarGuia);
  $('#btn-ia-enlace').addEventListener('click', copiarInstruccion);
  $('#btn-ia-pegar').addEventListener('click', abrirDialogoPlan);
  $('#btn-masa').addEventListener('click', abrirDialogoMasa); // páginas en masa: plantilla + hoja CSV → ZIP (ui/masa.js)

  // Menú Archivo: se cierra al elegir algo, al salir con el foco o el puntero, o con Esc
  const menu = $('#menu-archivo');
  menu.addEventListener('click', (e) => { if (e.target.closest('.menu-caja button')) menu.open = false; });
  document.addEventListener('pointerdown', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  menu.addEventListener('focusout', (e) => { if (menu.open && !menu.contains(e.relatedTarget)) menu.open = false; });
  menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus(); } });

  $('#btn-nuevo').addEventListener('click', () => abrirGaleria('nueva'));
  $('#btn-plantillas').addEventListener('click', () => abrirGaleria('plantillas'));
  $('#btn-guardar-plantilla').addEventListener('click', guardarComoPlantilla);

  // Solo en la demo web: recupera la landing de muestra (reemplaza la página, se deshace con Ctrl+Z)
  $('#btn-demo')?.addEventListener('click', () => {
    if (confirm(tr('barra.confirmaDemo'))) replacePage(structuredClone(PAGINA_DEMO));
  });

  $('#btn-guardar').addEventListener('click', () => {
    const { page } = getState();
    const datos = { app: 'editor-landings', version: 1, page };
    descargar(`${nombreArchivo(page)}.json`, JSON.stringify(datos, null, 2), 'application/json');
  });

  initSoltar();
  $('#btn-abrir').addEventListener('click', () => $('#archivo-json').click());
  $('#archivo-json').addEventListener('change', async (e) => {
    const archivo = e.target.files[0];
    e.target.value = ''; // permite volver a abrir el mismo archivo
    if (!archivo) return;
    try {
      const datos = JSON.parse(await archivo.text());
      const quitados = replacePage(datos.page ?? datos); // acepta el formato con envoltorio o la página sola
      document.querySelector('#galeria[open]')?.close();
      if (quitados > 0) toast(avisoQuitados(quitados), true, 9000); // largo: es un aviso de seguridad
    } catch (err) {
      alert(tr('barra.errorAbrir', { error: err.message }));
    }
  });

  $('#btn-entradas-html').addEventListener('click', () => $('#archivo-entradas').click());
  $('#archivo-entradas').addEventListener('change', async (e) => {
    const archivo = e.target.files[0];
    e.target.value = '';
    if (!archivo) return;
    try {
      const html = await archivo.text();
      const { cambios, detectadas } = entradasHTML(html, getState().page);
      const resumen = tr('barra.resumenEntradas', { total: detectadas, cantidad: cambios.size });
      if (!cambios.size) return toast(resumen, false, 7500);
      if (!confirm(resumen + '\n\n' + tr('barra.aplicarEntradas'))) return;
      mutate((pagina) => walk(pagina, (n) => {
        if (cambios.has(n.id) && !n.animation) n.animation = cambios.get(n.id);
      }));
      toast(tr('barra.entradasAplicadas'), false, 4500);
    } catch (err) {
      alert(tr('barra.errorAbrir', { error: err.message }));
    }
  });

  $('#btn-exportar').addEventListener('click', () => {
    descargar(`${nombreArchivo(getState().page)}.html`, exportHTML(getState().page));
  });

  // Estado visible del interruptor de tiradores (botón morado = encendido; apagado = botón normal con la rayita)
  function pintarTiradores() {
    const on = tiradoresEncendidos();
    const b = $('#btn-tiradores');
    b.classList.toggle('activo', on);
    b.setAttribute('aria-pressed', String(on));
    const titulo = tr(on ? 'barra.tiradoresOn' : 'barra.tiradoresOff');
    b.title = titulo; b.setAttribute('aria-label', titulo);
  }
  alCambiarTiradores(pintarTiradores);
  pintarTiradores();

  // Atajo T (sin modificadores) = encender/apagar tiradores. Libre: no choca con Supr, Ctrl+Z/Y/D, Alt+flechas ni Ctrl+Alt+C/V,
  // y sin Ctrl/Alt/Meta no es atajo del navegador (Ctrl+T sería "pestaña nueva"; la T sola no hace nada en Firefox ni Chrome).
  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 't' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat) return;
    if (vistaPreviaAbierta()) return;
    const t = e.target;
    if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.closest?.('dialog[open]')) return;
    e.preventDefault();
    alternarTiradores();
  });

  // Atajos de teclado. Dentro de un campo de texto se deja el undo nativo del navegador.
  // Un slider (input range) NO es un campo de texto: no tiene undo nativo, así que Ctrl+Z / Ctrl+Y llegan al editor.
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const t = e.target;
    if (t.isContentEditable || (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== 'range') || t.closest?.('dialog[open]')) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
  });

  // Estado de los botones (deshabilitados si no hay nada que deshacer, vista activa)
  function actualizar() {
    $('#btn-undo').disabled = !puedeDeshacer();
    $('#btn-redo').disabled = !puedeRehacer();
    const movil = getState().viewMode === 'mobile';
    const enPagina = getState().selectedId === getState().page.id;
    $('#btn-pagina').classList.toggle('activo', enPagina); // marcado cuando lo seleccionado es la página
    $('#btn-pagina').setAttribute('aria-pressed', String(enPagina));
    $('#vista-desktop').classList.toggle('activo', !movil);
    $('#vista-mobile').classList.toggle('activo', movil);
    $('#vista-desktop').setAttribute('aria-pressed', String(!movil));
    $('#vista-mobile').setAttribute('aria-pressed', String(movil));
  }
  subscribe(actualizar);
  actualizar();
}
