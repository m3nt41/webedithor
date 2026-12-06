// PREVIEW (centro): dibuja la página, selecciona con clic y edita texto con doble clic.
// - Cambia la página  -> se re-renderiza todo (simple y suficiente por ahora).
// - Cambia selección  -> solo se marca/desmarca la clase .sel (no re-renderiza).
// - Si se selecciona desde fuera (Capas, ruta del inspector, al añadir algo), el lienzo se desplaza hasta ese elemento.
// - Doble clic en una imagen = elegir otra.
// - Mientras se escribe (cambio 'text') NO se re-renderiza, para no perder el cursor.

import { t } from '../i18n/index.js';
import { getState, subscribe, select, setContent, refresh } from '../core/store.js';
import { renderNode, TIPOS_TEXTO, estadoMenu } from '../render/renderer.js';
import { cssPagina, medirLineas } from '../animations/index.js';
import { CSS_MENU_EDITOR } from '../core/menumovil.js';
import { CSS_FILTRO } from '../animations/filtro.js';
import { CSS_PESTANAS } from '../animations/pestanas.js';
import { initTiradores } from './tiradores.js';
import { abrirGaleria } from './galeria.js';
import { rolesReserva, opcionesDe } from '../core/reserva.js';

export function initPreview(host) {
  // 'stage' es la "pantalla"; en la Etapa 3 cambiará de ancho (móvil/escritorio)
  const stage = document.createElement('div');
  stage.className = 'stage';
  stage.dataset.vacio = t('lienzo.vacio'); // mensaje de página vacía (lo pinta app.css; no es parte de la página)
  host.appendChild(stage);
  // Con la página vacía, debajo del mensaje: "Empezar desde una plantilla" (solo se ve entonces: lo decide app.css con :has)
  const conPlantilla = document.createElement('button');
  conPlantilla.type = 'button';
  conPlantilla.className = 'lienzo-plantilla';
  conPlantilla.textContent = t('lienzo.plantilla');
  conPlantilla.addEventListener('click', () => abrirGaleria('nueva'));
  host.appendChild(conPlantilla);

  // El editor es solo de edición: la página queda quieta (escenas apiladas). Las animaciones se ven en Vista previa.
  const estilo = document.createElement('style');

  // Alto de pantalla del preview: las escenas miden "100svh"; aquí 100svh sería el de la ventana del navegador,
  // así que se fija el alto real del panel (menos el padding de arriba, donde se pega el sticky) para verse igual que el export.
  // 1 % del ancho del lienzo, para que los estilos con `vw` se vean como en el export (renderer.js, vwDeLienzo)
  new ResizeObserver(() => stage.style.setProperty('--lw', `${stage.clientWidth / 100}px`)).observe(stage);
  const ajustarAlto = () => stage.style.setProperty('--alto-v', Math.max(200, host.clientHeight - 20) + 'px');
  new ResizeObserver(ajustarAlto).observe(host);
  ajustarAlto();

  function dibujar() {
    // un carrusel desplazado sigue donde estaba al redibujar. Se lee ANTES de tocar nada: leerlo con las fotos ya fuera encogía la página y el scroll saltaba
    const desplazados = [...stage.querySelectorAll('[data-type=container]')].filter((e) => e.scrollLeft).map((e) => [e.dataset.id, e.scrollLeft]);
    const { page, viewMode } = getState();
    stage.classList.toggle('movil', viewMode === 'mobile'); // ancho 390px en vista móvil
    estilo.textContent = cssPagina(page, { forzar: getState().verEstado, viewMode }) + '\n' + CSS_MENU_EDITOR + '\n' + CSS_FILTRO + '\n' + CSS_PESTANAS; // las barras de la galería con filtro y de las pestañas
    if (viewMode !== 'mobile') estadoMenu.abiertos.clear(); // al volver a escritorio el menú se cierra
    const nuevo = renderNode(page, viewMode);
    conservarImagenes(nuevo);
    stage.replaceChildren(estilo, nuevo);
    desplazados.forEach(([id, x]) => { const e = stage.querySelector(`[data-id="${CSS.escape(id)}"]`); if (e) e.scrollLeft = x; });
    verReservas(page);
    marcarSeleccion();
    medirLineas(stage);
  }

  // Reserva rápida: en el export cada lista de opciones es un desplegable (<select>) que enseña solo la primera.
  // En el lienzo se ve igual (primera opción + ▾) en vez de la lista entera; la lista queda en data-opciones y
  // vuelve al editar con doble clic (editar()). Solo cambia lo que se ve: el árbol no se toca.
  function verReservas(page) {
    for (const [id, r] of rolesReserva(page)) {
      if (r.rol !== 'opciones') continue;
      const el = stage.querySelector(`[data-id="${CSS.escape(id)}"]`);
      if (!el) continue;
      el.dataset.opciones = el.textContent;
      el.textContent = (opcionesDe(el.textContent)[0] ?? '') + ' ▾';
    }
  }

  // Una <img> recién creada mide 0 px hasta que carga, aunque sea la misma foto: la página se encogía un instante y el scroll saltaba.
  // Se reutiliza el elemento ya cargado (mismo nodo, misma foto) y solo se le ponen los atributos nuevos.
  function conservarImagenes(raiz) {
    const viejas = new Map();
    stage.querySelectorAll('img[data-id]').forEach((v) => viejas.set(v.dataset.id, v));
    if (!viejas.size) return;
    raiz.querySelectorAll('img[data-id]').forEach((n) => {
      const v = viejas.get(n.dataset.id);
      if (!v || !v.complete || v.getAttribute('src') !== n.getAttribute('src')) return;
      for (const a of [...v.attributes]) if (a.name !== 'src' && !n.hasAttribute(a.name)) v.removeAttribute(a.name);
      for (const a of n.attributes) if (a.name !== 'src') v.setAttribute(a.name, a.value); // el src no se toca: volver a ponerlo recarga la foto
      n.replaceWith(v);
    });
  }

  function marcarSeleccion() {
    stage.querySelectorAll('.sel').forEach((el) => el.classList.remove('sel'));
    const { selectedId } = getState();
    if (selectedId) stage.querySelector(`[data-id="${selectedId}"]`)?.classList.add('sel');
  }

  // Lleva el lienzo a lo seleccionado si no se ve (nunca cuando se eligió con un clic en el propio lienzo).
  let desdeLienzo = false;
  let ultimaSel = getState().selectedId;
  function revelar(siempre = false) {
    const { selectedId, page } = getState();
    const cambio = selectedId !== ultimaSel;
    ultimaSel = selectedId;
    if ((!cambio && !siempre) || desdeLienzo || !selectedId || selectedId === page.id) return;
    const el = stage.querySelector(`[data-id="${selectedId}"]`);
    if (!el || !el.getClientRects().length) return;
    const r = el.getBoundingClientRect(), h = host.getBoundingClientRect();
    const alto = Math.min(r.height, h.height * 0.6); // de algo muy alto basta con que se vea un buen trozo
    if (r.top >= h.top && r.top + alto <= h.bottom) return;
    el.scrollIntoView({ block: r.height > h.height * 0.8 ? 'start' : 'center', behavior: 'instant' });
  }

  // Menú hamburguesa del editor: se abre solo si lo seleccionado es un hijo del panel (o está dentro de uno); si no, se cierra.
  function abrirPorSeleccion() {
    const sel = getState().selectedId && stage.querySelector(`[data-id="${getState().selectedId}"]`);
    stage.querySelectorAll('.mm-edit').forEach((nav) => {
      const dentro = !!sel && nav.querySelector(':scope>.mm-pn')?.contains(sel);
      nav.classList.toggle('abierto', dentro);
      if (dentro) estadoMenu.abiertos.add(nav.dataset.id); else estadoMenu.abiertos.delete(nav.dataset.id);
    });
  }

  // ---- Edición directa de texto ----
  function editar(el) {
    if (el.isContentEditable) return;
    // por si tiene <span> de animación: queda texto plano. Las opciones de una reserva vuelven a su lista entera.
    el.textContent = el.dataset.opciones ?? el.textContent;
    delete el.dataset.opciones;
    // 'plaintext-only' evita pegar HTML ajeno; si el navegador no lo soporta, cae a 'true'
    el.contentEditable = 'plaintext-only';
    if (!el.isContentEditable) el.contentEditable = 'true';
    el.focus();
    // cursor al final
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(false);
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);

    const id = el.dataset.id;
    const alEscribir = () => setContent(id, 'text', el.textContent, 'text');
    const alTerminar = () => {
      el.removeEventListener('input', alEscribir);
      el.removeEventListener('blur', alTerminar);
      el.removeEventListener('keydown', alTecla);
      el.removeAttribute('contenteditable');
      refresh(); // redibuja limpio con el texto ya guardado
    };
    const alTecla = (e) => {
      // Enter termina la edición en títulos y botones; en párrafos hace salto de línea
      if (e.key === 'Escape' || (e.key === 'Enter' && el.dataset.type !== 'text')) {
        e.preventDefault();
        el.blur();
      }
    };
    el.addEventListener('input', alEscribir);
    el.addEventListener('blur', alTerminar);
    el.addEventListener('keydown', alTecla);
  }

  // Clic: selecciona el elemento más profundo bajo el cursor.
  stage.addEventListener('click', (e) => {
    e.preventDefault(); // evita seguir enlaces de los botones
    const ham = e.target.closest('.mm-btn');
    if (ham) { // hamburguesa del editor: abre/cierra el panel (no cambia la selección)
      const nav = ham.parentElement;
      const abre = nav.classList.toggle('abierto');
      if (abre) estadoMenu.abiertos.add(nav.dataset.id); else estadoMenu.abiertos.delete(nav.dataset.id);
      return;
    }
    if (e.target.isContentEditable) return; // clic dentro del texto que se edita
    const el = e.target.closest('[data-id]');
    const id = el?.dataset.id;
    // Clic en la raíz o en el vacío = deseleccionar
    desdeLienzo = true;
    select(id && el.dataset.type !== 'page' ? id : null);
    desdeLienzo = false;
  });

  // Clic en el margen que rodea la página = deseleccionar (solo si también se pulsó ahí: un arrastre que termina fuera no cuenta)
  let abajoEnMargen = false;
  host.addEventListener('pointerdown', (e) => { abajoEnMargen = e.target === host; });
  host.addEventListener('click', (e) => { if (e.target === host && abajoEnMargen) select(null); });

  stage.addEventListener('dblclick', (e) => {
    const el = e.target.closest('[data-id]');
    if (el && TIPOS_TEXTO.includes(el.dataset.type)) {
      select(el.dataset.id);
      editar(el);
    } else if (el?.dataset.type === 'image') { // el selector de archivo es el del inspector (ya está en pantalla: la imagen quedó seleccionada)
      desdeLienzo = true;
      select(el.dataset.id);
      desdeLienzo = false;
      document.querySelector('#inspector [data-file]')?.click();
    }
  });

  // Hover: resalta lo que se va a seleccionar
  stage.addEventListener('mouseover', (e) => {
    stage.querySelector('.hov')?.classList.remove('hov');
    const el = e.target.closest('[data-id]');
    if (el && el.dataset.type !== 'page') el.classList.add('hov');
  });
  stage.addEventListener('mouseleave', () => stage.querySelector('.hov')?.classList.remove('hov'));

  // "Por línea (medida)": volver a medir al redimensionar y cuando terminan de cargar las fuentes
  let tm;
  const remedir = () => { cancelAnimationFrame(tm); tm = requestAnimationFrame(() => medirLineas(stage)); };
  addEventListener('resize', remedir);
  document.fonts?.ready.then(remedir);

  subscribe((_, cambio) => {
    if (cambio === 'selection') { marcarSeleccion(); abrirPorSeleccion(); revelar(); }
    else if (cambio === 'page' || cambio === 'verestado') { dibujar(); revelar(); }
    else if (cambio === 'view') { dibujar(); abrirPorSeleccion(); revelar(true); } // al cambiar Escritorio/Móvil no se pierde de vista lo seleccionado
    // 'text': no hacer nada
  });
  dibujar();
  initTiradores(host, stage); // capa de tiradores de espaciado (fuera del .stage: no entra al export)
}
