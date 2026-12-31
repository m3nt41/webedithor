// REGISTRO DE ANIMACIONES. Para añadir una nueva: crea su módulo en esta carpeta
// (con { id, titulo, principal, defaults, campos, css }) y añádelo a GRUPOS_ANIM.
// El inspector, el preview y el exportador la recogen solos.

import appear from './appear.js';
import hover from './hover.js';
import press from './press.js';
import focus from './focus.js';
import mazoGrupo from './mazo.js';
import carruselGrupo from './carrusel.js';
import filtroGrupo, { filtroItem } from './filtro.js';
import acordeonGrupo from './acordeon.js';
import agrandarGrupo from './agrandar.js';
export { atributoAgrandar, paginaUsaAgrandar, CSS_AGRANDAR, SCRIPT_AGRANDAR } from './agrandar.js';
import pestanasGrupo from './pestanas.js';
import historiaGrupo from './historia.js';
import tresdGrupo from './tresd.js';
import drag, { usaArrastre } from './drag.js';
import text from './text.js';
import stagger from './stagger.js';
import parallax, { parallaxNativo } from './parallax.js';
import scrolllink from './scrolllink.js';
import scene, { CSS_ESCENA, usaEscena, varsEscena } from './scene.js';
import scenestep from './scenestep.js';
import variants, { estadosEntrada, usaClic, SCRIPT_CLIC } from './variants.js';
export { usaMazo, paginaUsaMazo, atributoMazo, scriptMazo, CSS_MAZO } from './mazo.js';
export { efecto3d, paginaUsa3d, atributo3d, SCRIPT_3D, CSS_3D } from './tresd.js';
export { usaHistoria, paginaUsaHistoria, atributoHistoria, efectoHistoria, SCRIPT_HISTORIA } from './historia.js';
export { usaPestanas, paginaUsaPestanas, atributoPestanas, atributoPanel, barraPestanas, SCRIPT_PESTANAS, CSS_PESTANAS, CSS_PESTANAS_EXPORT } from './pestanas.js';
export { usaAcordeon, paginaUsaAcordeon, atributoAcordeon, atributoItemAcordeon, SCRIPT_ACORDEON, CSS_ACORDEON } from './acordeon.js';
export { usaFiltro, paginaUsaFiltro, atributoFiltro, atributoCategoria, barraFiltro, categorias, SCRIPT_FILTRO, CSS_FILTRO } from './filtro.js';
export { usaCarrusel, paginaUsaCarrusel, atributoCarrusel, htmlCarrusel, scriptCarrusel, CSS_CARRUSEL } from './carrusel.js';
export { SCRIPT_ARRASTRE } from './arrastre.js';
export { atributoArrastre, usaArrastre, chocaArrastre } from './drag.js';
export { motorScroll, SCRIPT_SCROLLMOTOR } from './scrollmotor.js';
export { scriptScrollSuave } from './scrollsuave.js';
import { cssEstados } from './estados.js';
import { KEYFRAMES, cargaInmediata, declaracionesSombra } from './base.js';

const kebab = (k) => k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
import { walk } from '../core/tree.js';

export { splitText, saltosCascada, usaContenedor, esMedida, medirLineas, SCRIPT_LINEAS } from './text.js';
import { esMedida } from './text.js';

export const TIPOS_TEXTO = ['heading', 'text', 'button'];

/** Cada grupo y a qué tipos de nodo se aplica. */
export const GRUPOS_ANIM = [
  { ...appear, tipos: ['section', 'container', 'heading', 'text', 'button', 'image', 'icon'] },
  { ...hover, tipos: ['container', 'heading', 'text', 'button', 'image', 'icon'] },
  { ...press, tipos: ['container', 'heading', 'text', 'button', 'image', 'icon'] }, // después de hover: gana al presionar
  { ...focus, tipos: ['button'] }, // solo los enlaces/botones reciben foco de teclado
  { ...drag, tipos: ['container', 'heading', 'text', 'button', 'image', 'icon'] }, // script propio (arrastre.js), sin CSS
  { ...carruselGrupo, tipos: ['container'] },
  { ...mazoGrupo, tipos: ['container'] },
  { ...filtroGrupo, tipos: ['container'] },
  { ...acordeonGrupo, tipos: ['container'] },
  { ...agrandarGrupo, tipos: ['container'] },
  { ...pestanasGrupo, tipos: ['container'] },
  { ...historiaGrupo, tipos: ['container'] }, // escenas nuevas: tarjetas que se apilan, foto fija, foto que se destapa
  // 3D: fotos e iconos, los cuatro efectos; contenedores, solo "con el ratón" (ver tresd.js)
  { ...tresdGrupo, tipos: ['container', 'image', 'icon'] },
  // solo se muestra en el inspector si el padre es una galería con filtro (ver `soloEnFiltro`)
  { ...filtroItem, tipos: ['container', 'heading', 'text', 'button', 'image', 'icon'], soloEnFiltro: true },
  { ...text, tipos: TIPOS_TEXTO },
  { ...stagger, tipos: ['section', 'container'] },
  { ...parallax, tipos: ['section', 'container', 'heading', 'text', 'button', 'image', 'icon'] }, // solo con el motor de scroll (.sc)
  { ...scrolllink, tipos: ['section', 'container', 'heading', 'text', 'button', 'image', 'icon'] },
  { ...scene, tipos: ['section'] },
  // solo se muestra en el inspector si el padre es una escena (ver `soloEnEscena`)
  { ...scenestep, tipos: ['container', 'heading', 'text', 'button', 'image', 'icon'], soloEnEscena: true },
  { ...variants, tipos: ['section', 'container', 'heading', 'text', 'button', 'image', 'icon'] }, // al final: sus !important y su `animation` ganan
];

export { usaClic, SCRIPT_CLIC, CSS_ESCENA, usaEscena, varsEscena };

/** ¿Hay escenas por scroll en la página? */
export function paginaUsaEscena(page) {
  let usa = false;
  walk(page, (n) => { if (usaEscena(n)) usa = true; });
  return usa;
}

/** ¿Es una SECCIÓN pegada arriba (navbar)? El motor mide su alto para que las escenas lo respeten. */
export const esNavPegado = (n) => n.type === 'section' && !usaEscena(n) && n.styles.base.position === 'sticky' && !!n.styles.base.top;

/** ¿El nodo usa parallax o "ligado al scroll"? (necesita el motor de scroll: data-sc) */
export const usaScrollLink = (node) => Boolean(node.animation?.parallax?.effect || node.animation?.scrolllink?.effect);

/** Atributos del motor de scroll para un nodo: data-sc = siempre lo mueve el motor (ligado al scroll, o parallax que no puede
 *  ser nativo); data-sp = parallax con respaldo (el motor solo lo toma si el navegador NO soporta animation-timeline). */
export const atributosScroll = (node, padre = null) => {
  const nativo = parallaxNativo(node, padre);
  const motor = node.animation?.scrolllink?.effect || (node.animation?.parallax?.effect && !nativo);
  return (motor ? ' data-sc' : '') + (nativo ? ' data-sp' : '');
};

/** ¿Hay parallax o scroll-linked en la página? (el export lleva el motor solo entonces) */
export function paginaUsaScrollLink(page) {
  let usa = false;
  walk(page, (n) => { if (usaScrollLink(n) || usaEscena(n)) usa = true; }); // las escenas también usan el motor
  return usa;
}

/** ¿Hay algo que se arrastre en la página? (el export lleva el script solo entonces) */
export function paginaUsaArrastre(page) {
  let usa = false;
  walk(page, (n) => { if (usaArrastre(n)) usa = true; });
  return usa;
}

/** ¿Hay estados por clic en la página? (el export lleva el script mínimo solo entonces) */
export function paginaUsaClic(page) {
  let usa = false;
  walk(page, (n) => { if (usaClic(n)) usa = true; });
  return usa;
}

export const DEFAULTS = Object.fromEntries(GRUPOS_ANIM.map((g) => [g.id, g.defaults]));
export const PRINCIPAL = Object.fromEntries(GRUPOS_ANIM.map((g) => [g.id, g.principal]));

/** ¿El nodo tiene una animación de entrada (appear o texto)? */
// Entradas del nodo: appear, texto y cascada de hijos (esta última solo cuenta si hay hijos)
const entradas = (node) => {
  const a = node.animation;
  // los estados "al cargar" / "al entrar en pantalla" también cuentan (llevan su propio `trigger`)
  return [a?.appear?.effect && a.appear, a?.text?.mode && a.text, a?.stagger?.effect && node.children?.length && a.stagger, ...estadosEntrada(node)].filter(Boolean);
};
const tieneEntrada = (node) => entradas(node).length > 0;

/** ¿El nodo necesita que el script de scroll le ponga la clase .in? (las de "al cargar" no) */
export const usaScroll = (node) => entradas(node).some((g) => !cargaInmediata(g));

/** ¿Alguna animación de entrada del nodo corre al cargar? */
export const usaCarga = (node) => entradas(node).some((g) => cargaInmediata(g));

/** ¿Hay texto con "Por línea (medida)"? (solo entonces el export lleva el script de medición) */
export function paginaUsaMedida(page) {
  let usa = false;
  walk(page, (n) => { if (esMedida(n.animation?.text?.mode)) usa = true; });
  return usa;
}

/** ¿Hay animaciones de scroll en toda la página? (el exportador decide si incluye el script) */
export function paginaUsaScroll(page) {
  let usa = false;
  walk(page, (n) => { if (usaScroll(n)) usa = true; });
  return usa;
}

/** ¿Hay animaciones de entrada (scroll o carga)? Si sí, el export lleva los @keyframes. */
export function paginaUsaEntrada(page) {
  let usa = false;
  walk(page, (n) => { if (tieneEntrada(n)) usa = true; });
  return usa;
}

/** CSS de las animaciones de un nodo. */
export function cssNodo(node, sel, { scroll = true, forzar = null, padre = null, viewMode = null } = {}) {
  if (!node.animation) return '';
  // hover + presionar + enfocar van juntos (estados.js); los demás grupos llevan su propio css()
  return [cssEstados(node, sel, { viewMode }),
    ...GRUPOS_ANIM.filter((g) => g.css && (scroll || g.estado)).map((g) => g.css(node.animation[g.id], sel, node, { scroll, forzar, padre, viewMode })),
  ].filter(Boolean).join('\n');
}

/** CSS de toda la página para el PREVIEW (selector `.stage [data-id]`). scroll=false (el lienzo del editor) → la página está QUIETA:
 *  ni hover, ni presionar, ni enfocar, ni transiciones; el movimiento solo se ve en la Vista previa. Queda la sombra en reposo.
 *  forzar = { id, estado }: muestra fijo ese estado de un nodo ("Ver este estado"). */
export function cssPagina(page, { scroll = false, forzar = null, viewMode = 'desktop' } = {}) {
  const reglas = [];
  const recorre = (n, padre) => {
    // Acotado al lienzo (.stage): otras partes del editor (p. ej. las filas de Capas) también usan data-id.
    // Sombra en reposo del lienzo: va como REGLA (no inline) para que el :hover/:focus de más abajo pueda reemplazarla, igual que en el export
    const est = viewMode === 'mobile' ? { ...n.styles.base, ...n.styles.mobile } : n.styles.base;
    const sh = Object.entries(declaracionesSombra(n, est)).map(([k, v]) => `${kebab(k)}:${v}`).join(';');
    if (sh) reglas.push(`.stage [data-id="${n.id}"]{${sh}}`);
    const sel = `.stage [data-id="${n.id}"]`;
    const r = scroll ? cssNodo(n, sel, { scroll, forzar, padre, viewMode })
      : forzar?.id === n.id ? variants.css(n.animation?.variants, sel, n, { soloForzar: true, forzar }) : '';
    if (r) reglas.push(r);
    n.children.forEach((h) => recorre(h, n));
  };
  recorre(page, null);
  return (scroll ? KEYFRAMES + '\n' + (paginaUsaEscena(page) ? CSS_ESCENA + '\n' : '') : '') + reglas.join('\n');
}

export { KEYFRAMES };

/** Script mínimo del exportador: pone .in cuando el elemento entra en pantalla. */
export const SCRIPT_SCROLL = `const io=new IntersectionObserver((es)=>es.forEach((e)=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll('[data-rv]').forEach((el)=>io.observe(el));`;
