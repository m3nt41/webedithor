// RENDERER: convierte el árbol JSON en elementos DOM reales.
// Cada elemento lleva data-id para poder seleccionarlo con un clic.
// Los estilos van inline (más simple de editar en vivo). El exportador
// (src/export/exporter.js) los convierte a CSS con clases.

import { usaCarrusel, anchoHijo, estilosCarruselLienzo } from '../animations/carrusel.js';
import { usaFiltro, barraFiltro } from '../animations/filtro.js';
import { usaPestanas, barraPestanas } from '../animations/pestanas.js';
import { estilo3dLienzo, usaFija3d } from '../animations/tresd.js';
import { apila, ESTILOS_APILAR } from '../core/apilar.js';
import { anchorValido, aspectoValido, CLAVES_PROPIAS, fondoDeclaraciones } from '../core/tree.js';
import { iconoSvg, estilosIcono } from '../core/icono.js';
import { usaMenuMovil, varsMenu, necesitaAncla } from '../core/menumovil.js';
import { anchoDeCinta, paginaMideCintas, cintaDeSeccion, usaMarquesina, estilosMarquesinaEditor } from '../core/marquesina.js';
import { estilosDeVista } from '../core/lados.js';
import { hrefSeguro, srcSeguro, nivelValido } from '../core/seguridad.js';

// Qué etiqueta HTML usa cada tipo de nodo (también la usa el exportador)
const TAGS = { page: 'div', section: 'section', container: 'div', heading: 'h2', text: 'p', button: 'a', image: 'img', icon: 'span' };

export function tagFor(node) {
  // el nivel entra en el NOMBRE de la etiqueta: solo un entero 1–6 (si no, h2)
  return node.type === 'heading' ? `h${nivelValido(node.content.level) ? node.content.level : 2}` : TAGS[node.type] ?? 'div';
}

/** Tipos cuyo texto se edita directamente. */
export const TIPOS_TEXTO = ['heading', 'text', 'button'];

/** Estilos efectivos de un nodo según la vista: base + (mobile si toca). */
export function effectiveStyles(node, viewMode) {
  return estilosDeVista(node.styles, viewMode === 'mobile');
}

/** Menús hamburguesa abiertos en el editor (ids de navbar). Solo en memoria: no se guarda en el JSON. */
export const estadoMenu = { abiertos: new Set() };

/** En el lienzo, `vw` mediría la ventana entera (paneles incluidos) y todo lo hecho con vw saldría gigante: se cambia por el ancho
 *  del lienzo (--lw = 1 % de él, lo pone preview.js). Solo al dibujar: lo guardado y lo exportado no cambian. */
export function vwDeLienzo(v) {
  if (typeof v !== 'string' || /url\(|["']/.test(v)) return v;
  const ancho = /vw\b/.test(v) ? v.replace(/(?<![\w.#-])([-+]?(?:\d+\.?\d*|\.\d+))[sdl]?vw\b/g, 'calc($1 * var(--lw, 1vw))') : v;
  return /vh\b/.test(ancho)
    ? ancho.replace(/(?<![\w.#-])([-+]?(?:\d+\.?\d*|\.\d+))([sdl]?vh)\b/g, 'calc($1 * var(--lh, 1$2))') : ancho;
}

/** Construye el DOM de un nodo y sus hijos (modo edición: todo quieto, sin animaciones, sticky ni texto partido; eso se ve en la Vista previa). */
export function renderNode(node, viewMode = 'desktop') {
  const el = document.createElement(tagFor(node));
  el.dataset.id = node.id;
  el.dataset.type = node.type;
  if (cintaDeSeccion(node)) el.dataset.seccionMarquesina = '';
  // Ancla (content.anchor) -> id="..." solo si es válida (mismo criterio que el exportador)
  if (anchorValido(node.content?.anchor)) el.id = node.content.anchor;
  const est = effectiveStyles(node, viewMode);
  if (node.type === 'page' && paginaMideCintas(node)) el.style.containerType = 'inline-size';
  if (node.type === 'icon') { // caja con tamaño/color del nodo + el mismo SVG que usa el export
    Object.assign(el.style, estilosIcono({}));
    el.innerHTML = iconoSvg(node.content.name);
  }
  Object.assign(el.style, Object.fromEntries(Object.entries(est).filter(([k]) => !CLAVES_PROPIAS.includes(k)).map(([k, v]) => [k, vwDeLienzo(v)])));
  // "Fijo al hacer scroll" no se pega en el editor (la página está quieta): ocupa su sitio normal. relative conserva su capa y lo que cuelga de él.
  if (est.position === 'sticky') Object.assign(el.style, { position: 'relative', top: 'auto', bottom: 'auto' });
  const apilado = apila(node, est); // superponer: todos los hijos en la misma celda (core/apilar.js)
  if (apilado) Object.assign(el.style, ESTILOS_APILAR);
  const carr = usaCarrusel(node); // en el lienzo: una fila que se desplaza, quieta
  if (carr) Object.assign(el.style, estilosCarruselLienzo(est));
  Object.assign(el.style, fondoDeclaraciones(est)); // imagen de fondo (después del color: la imagen va encima)
  // 3D "Inclinada fija" es un estilo (no un movimiento): también se ve en el lienzo. Las demás, solo en la Vista previa.
  const giro3d = estilo3dLienzo(node);
  if (giro3d) Object.assign(el.style, giro3d, { transformOrigin: '60% 50%' });

  if (TIPOS_TEXTO.includes(node.type)) {
    el.textContent = node.content.text ?? '';
    if (!est.whiteSpace && el.textContent.includes('\n')) el.style.whiteSpace = 'pre-line';
    if (node.type === 'button') el.setAttribute('href', hrefSeguro(node.content.href ?? '#'));
  }
  if (node.type === 'image') {
    el.src = srcSeguro(node.content.src ?? '');
    el.alt = node.content.alt ?? '';
  }

  // "Proporción de los hijos" (solo grid): las imágenes hijas directas la heredan, salvo lo que ya tengan propio
  // (en el export es la regla :where(.cls>img), aquí se hace inline porque el preview usa estilos inline)
  const hijosAspecto = node.type !== 'image' && est.display === 'grid' && aspectoValido(est.hijosAspectRatio) ? est.hijosAspectRatio.trim() : null;
  node.children.forEach((hijo) => {
    const h = renderNode(hijo, viewMode);
    if (hijo.content?.marquesina?.ancho === 'borde') {
      const ancho = anchoDeCinta(node, viewMode === 'mobile');
      for (const [k, v] of Object.entries(ancho ?? {})) h.style[k] = vwDeLienzo(v);
    }
    if (carr) {
      Object.assign(h.style, { flex: 'none', minWidth: '0' });
      const w = anchoHijo(node.animation.carrusel, est, viewMode === 'mobile', node.children.length);
      if (w) h.style.width = w;
    }
    if (apilado) {
      const own = effectiveStyles(hijo, viewMode);
      if (!own.gridArea && !own.gridRow && !own.gridColumn) h.style.gridArea = '1 / 1';
      if (!own.minWidth) h.style.minWidth = '0';
    }
    if (hijosAspecto && hijo.type === 'image') {
      const own = effectiveStyles(hijo, viewMode);
      if (!own.aspectRatio) h.style.aspectRatio = hijosAspecto;
      if (!own.objectFit) h.style.objectFit = 'cover';
    }
    if (usaFija3d(hijo)) el.style.perspective = '1200px'; // la perspectiva la lleva la caja que lo contiene (como en el export)
    el.appendChild(h);
  });

  // Galería con filtro: la barra de botones, quieta y sin data-id (un clic en ella selecciona la galería). Todo lo de dentro se ve.
  // Su CSS (CSS_FILTRO) lo pone preview.js. El mismo generador que el export (animations/filtro.js).
  if (usaFiltro(node)) el.insertAdjacentHTML('afterbegin', barraFiltro(node, { lienzo: true }));
  // Pestañas: igual, la barra quieta encima y todas las pestañas a la vista, una debajo de otra, para editarlas
  if (usaPestanas(node)) el.insertAdjacentHTML('afterbegin', barraPestanas(node, { lienzo: true }));

  // Marquesina: en el editor se ve QUIETA y con wrap (todos los items visibles y editables); la animación va en 👁 y en el export
  if (usaMarquesina(node)) Object.assign(el.style, estilosMarquesinaEditor(usaMarquesina(node)));

  // Menú hamburguesa (vista móvil del editor): icono + panel SUPERPUESTO (como en el export). Empieza cerrado; se abre con
  // la clase .abierto (la maneja preview.js: clic en el icono o selección de un hijo del panel). Los hijos del panel van en un
  // <div class="mm-pn"> generado, sin data-id (un clic en él selecciona la barra). Las reglas viven en CSS_MENU_EDITOR (preview.js).
  if (viewMode === 'mobile' && usaMenuMovil(node)) {
    el.classList.add('mm-edit');
    Object.entries(varsMenu(est)).forEach(([k, v]) => el.style.setProperty(k, v));
    if (necesitaAncla(est)) { el.style.position = 'relative'; el.style.zIndex = '50'; } // ancla del panel
    if (estadoMenu.abiertos.has(node.id)) el.classList.add('abierto');
    const icono = document.createElement('span');
    icono.className = 'mm-btn';
    icono.setAttribute('aria-hidden', 'true');
    const panel = document.createElement('div');
    panel.className = 'mm-pn';
    [...el.children].slice(1).forEach((h) => panel.appendChild(h));
    el.append(icono, panel);
  }

  return el;
}

