// CAPA: el fondo, el borde y la sombra de un nodo pasan a un ::before, y es ESA capa la que se agranda, encoge o inclina.
//
// POR QUÉ (medido en Firefox con GPU a 125 %, docs/diagnostico-nitidez-firefox.md): mientras Firefox anima transform/translate/scale/rotate
// sobre un elemento con texto, lo dibuja con suavizado gris; al parar vuelve a ClearType. Ese cambio de grosor al empezar y al acabar es lo
// que "se ve raro", y ni will-change ni opacity ni translateZ lo evitan. Si solo se mueve la capa, el texto no cambia ni un píxel.
//
//   sel            { position:relative; isolation:isolate; background:transparent; border-color:transparent }
//   sel::before    { inset:-<borde>; border-radius:inherit; <fondo, borde y sombra copiados>; z-index:-1 }
//   sel:hover::before / :active::before / :focus-visible::before { transform:... }
//
// El ancho del borde se mantiene (solo se vuelve transparente), así que la caja no cambia de tamaño ni el texto de sitio.
// El lienzo del editor está quieto y nunca recibe este CSS: la capa solo existe en la Vista previa y en el export.
//
// LÍMITES: un nodo con `overflow:hidden` recorta la capa al crecer; los hovers Subrayado, Fondo suave, Fondo que crece y Relleno por
// barrido ya usan el ::before (con ellos no hay capa y "Al presionar" transforma el nodo); un texto sin fondo ni borde no tiene capa.

import { valorCss, propiedadPermitida, valorSombraOk } from '../core/seguridad.js';
import { fondoDeclaraciones } from '../core/tree.js';
import { vacio, declaracionesSombra, esTexto } from './base.js';

const kebab = (k) => k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
const seguro = (k, v) => propiedadPermitida(k) && valorCss(v) !== null && valorSombraOk(k, v);

const FONDO = ['background', 'backgroundColor', 'backgroundImage', 'backgroundSize', 'backgroundPosition', 'backgroundRepeat'];
const LADOS = ['Top', 'Right', 'Bottom', 'Left'];
const BORDES = ['border', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft', 'borderColor', 'borderWidth', 'borderStyle'];
/** ¿Toca algo de la capa: fondo, borde o sombra? (en móvil decide si hay que re-emitir el ::before) */
export const claveDeCaja = (k) => FONDO.includes(k) || BORDES.includes(k) || k.startsWith('fondo') || k === 'boxShadow' || k === 'sombra';

/** ¿Hay un fondo (color, degradado o imagen) que pinte algo? */
const hayFondo = (est) => FONDO.slice(0, 3).some((k) => !vacio(est[k])) || String(est.fondoImagen ?? '').trim() !== '';

/** Tokens de un valor CSS separados por espacios (sin partir lo que va entre paréntesis: rgb(0, 0, 0)). */
function tokens(v) {
  const out = []; let cur = '', prof = 0;
  for (const ch of String(v ?? '').trim()) {
    if (ch === '(') prof++; else if (ch === ')') prof--;
    if (/\s/.test(ch) && prof === 0) { if (cur) out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}
const ES_ANCHO = /^(\d*\.?\d+(px|em|rem)|0|thin|medium|thick)$/i;
const ES_ESTILO = /^(none|hidden|solid|dashed|dotted|double|groove|ridge|inset|outset)$/i;
const ANCHO_PALABRA = { thin: '1px', medium: '3px', thick: '5px' };

/** Ancho y estilo de un borde escrito como atajo ("1px solid #111"). Sin estilo o con none/hidden el ancho real es 0. */
function atajo(v) {
  const t = tokens(v);
  const estilo = t.find((x) => ES_ESTILO.test(x));
  if (!estilo || /^(none|hidden)$/i.test(estilo)) return { ancho: '0', visible: false };
  const a = t.find((x) => ES_ANCHO.test(x)) ?? 'medium';
  const ancho = ANCHO_PALABRA[a.toLowerCase()] ?? a;
  const color = t.find((x) => x !== a && x !== estilo);
  return { ancho, visible: !/^0(px|em|rem)?$/.test(ancho) && !(color && vacio(color)) };
}

/** Ancho (como texto CSS) de cada lado del borde [arriba, derecha, abajo, izquierda] y si se ve algún lado. */
export function bordeDe(est) {
  const w = ['0', '0', '0', '0']; let visible = false;
  const poner = (i, a) => { w[i] = a.ancho; if (a.visible) visible = true; };
  if (est.border != null && !vacio(est.border)) { const a = atajo(est.border); for (let i = 0; i < 4; i++) poner(i, a); }
  // borderWidth + borderStyle por separado (1 a 4 valores, como CSS)
  if (est.borderWidth != null && est.borderStyle != null && !/^(none|hidden)$/i.test(String(est.borderStyle).trim()) && !vacio(est.borderStyle)) {
    const t = tokens(est.borderWidth).map((x) => ANCHO_PALABRA[x.toLowerCase()] ?? x);
    const [a, b = a, c = a, d = b] = t;
    [a, b, c, d].forEach((x, i) => { if (x) { w[i] = x; if (!/^0(px|em|rem)?$/.test(x)) visible = true; } });
  }
  LADOS.forEach((l, i) => { const v = est['border' + l]; if (v != null && String(v).trim() !== '') { w[i] = '0'; const a = atajo(v); poner(i, a); } });
  return { ancho: w, visible };
}

/** ¿Tiene un fondo o un borde visible? (lo único que la capa sabe mover). Un box-shadow o un outline solos NO cuentan. */
export const tieneFondoOBorde = (est) => !!est && (hayFondo(est) || bordeDe(est).visible);

/** Estilos efectivos en móvil. */
const mezcla = (node) => ({ ...(node?.styles?.base || {}), ...(node?.styles?.mobile || {}) });

/** ¿Hay que avisar "Necesita fondo o borde"? (no tiene ni en escritorio ni en móvil). Lo usa el inspector. */
export const sinFondoNiBorde = (node) => !tieneFondoOBorde(node?.styles?.base) && !tieneFondoOBorde(mezcla(node));

/** Posición que cubre también el borde (inset negativo = su ancho). */
function inset(est) {
  const { ancho } = bordeDe(est);
  const neg = (a) => (a === '0' ? '0' : /^\d*\.?\d+(px|em|rem)$/i.test(a) ? '-' + a : `calc(-1 * ${a})`);
  return `top:${neg(ancho[0])};right:${neg(ancho[1])};bottom:${neg(ancho[2])};left:${neg(ancho[3])}`;
}
export const insetBorde = (node) => inset(node?.styles?.base || {});

/** Declaraciones del ::before para unos estilos efectivos: fondo y borde copiados + su posición (inset negativo = ancho del borde). */
function piezas(node, est) {
  const d = [];
  for (const k of FONDO) if (k in est && !vacio(est[k]) && seguro(k, est[k])) d.push(`${kebab(k)}:${est[k]}`);
  for (const k of BORDES) if (k in est && seguro(k, est[k])) d.push(`${kebab(k)}:${est[k]}`);
  // la imagen de fondo del editor (fondoImagen + capa oscura): la genera tree.js, es la misma fuente que usan el lienzo y el export
  for (const [k, v] of Object.entries(fondoDeclaraciones(est))) d.push(`${kebab(k)}:${v}`);
  // la sombra viaja con la capa (si se quedara en el nodo, al encoger la capa asomaría un hueco)
  if ('boxShadow' in est && seguro('boxShadow', est.boxShadow)) d.push(`box-shadow:${est.boxShadow}`);
  const enReposo = declaracionesSombra(node, est).boxShadow;
  if (enReposo) d.push(`box-shadow:${enReposo}`);
  return `${d.join(';')};${inset(est)}`;
}

// ---- ¿Qué nodos llevan capa? ----
/** Hovers que escalan o inclinan (los que tienen la opción "Texto fijo"). */
export const FIJABLES = ['grow', 'shrink', 'tilt'];
const PRESS_CAPA = ['shrink', 'sink', 'grow'];
/** Hovers que ya usan el ::before para lo suyo. */
const ocupaBefore = (h) => ['underline', 'soft', 'bgrow'].includes(h?.effect) || (h?.effect === 'fill' && h.modo === 'barrido');
const hayCajaEn = (node) => tieneFondoOBorde(node?.styles?.base) || tieneFondoOBorde(mezcla(node));

/** ¿El hover escala/inclina con el texto quieto? Textos y botones con caja: sí, salvo que se pida que escale ('sigue').
 *  Contenedores: solo si se pide ('si'), porque dentro puede haber fotos pegadas al borde. */
export const hoverFijo = (node) => {
  const h = node?.animation?.hover;
  if (!FIJABLES.includes(h?.effect) || node.type === 'image' || node.type === 'icon') return false;
  return h.textoFijo === 'si' || (esTexto(node) && h.textoFijo !== 'sigue' && hayCajaEn(node));
};

/** ¿El nodo lleva capa? (la pide el hover, "Al presionar" o "Al enfocar", y hay fondo o borde que mover) */
export function usaCapa(node) {
  const a = node?.animation;
  if (!a || node.type === 'image' || node.type === 'icon' || ocupaBefore(a.hover) || !hayCajaEn(node)) return false;
  if (hoverFijo(node)) return true;
  return esTexto(node) && (PRESS_CAPA.includes(a.press?.effect) || a.focus?.effect === 'grow');
}

/** Reglas en reposo de la capa. `transicion` = declaración `transition:...` (o '').
 *  `viewMode` = 'mobile' | 'desktop' para una vista concreta; null/undefined en el export (el móvil va en un @media). */
export function cssCapa(node, sel, transicion, viewMode, breakpoint = 768) {
  const base = node.styles?.base || {};
  const efectivo = mezcla(node);
  const principal = viewMode === 'mobile' ? efectivo : base;
  const hayPrincipal = tieneFondoOBorde(principal);
  const movilCambia = !viewMode && Object.keys(node.styles?.mobile || {}).some(claveDeCaja);
  const hayMovil = movilCambia && tieneFondoOBorde(efectivo);
  const reglas = [
    `${sel}{isolation:isolate;background:transparent;border-color:transparent;box-shadow:none}`,
    `${sel}::before{content:'';position:absolute;border-radius:inherit;z-index:-1;pointer-events:none;${transicion ? transicion + ';' : ''}${hayPrincipal ? piezas(node, principal) : 'display:none'}}`,
  ];
  if (movilCambia) reglas.push(`@media (max-width:${breakpoint}px){${sel}::before{${hayMovil ? 'display:block;' + piezas(node, efectivo) : 'display:none'}}}`);
  return reglas;
}
