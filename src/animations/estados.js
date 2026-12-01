// ESTADOS INTERACTIVOS (hover, presionar, enfocar): un solo sitio que arma su CSS.
// Cada efecto (hover.js, press.js, focus.js) solo DECLARA qué cambia, en el nodo y en su capa; aquí se decide cómo se mueve:
//   - `transition` lleva SOLO las propiedades que esos estados cambian de verdad, y una sola vez si todos comparten tiempo.
//   - Escalar e inclinar mueven la capa (capa.js), no el texto. Subir o bajar mueve el nodo entero con transform: con `top` el texto se
//     queda nítido pero va a saltos de píxel y TIEMBLA (probado a ojo por m3nt41, 2026-11-30): no volver a `top`.
import { duracion, curva } from './base.js';
import { usaCapa, cssCapa } from './capa.js';
import { declaraHover } from './hover.js';
import { declaraPress } from './press.js';
import { declaraFocus } from './focus.js';

const DEF = { hover: 0.2, press: 0.12, focus: 0.2 };
const SEL = { hover: ':hover', press: ':active', focus: ':focus-visible' };
const INTERACTIVOS = ['hover', 'press', 'focus', 'click'];

const estilos = (node) => [node?.styles?.base || {}, node?.styles?.mobile || {}];
/** ¿Hoy es estático (en escritorio y móvil)? Entonces se le puede poner position:relative. */
const estatico = (node) => estilos(node).every((e) => !e.position || String(e.position).trim() === 'static');

/** Propiedades que tocan unas declaraciones ("a:1;b:2"), listas para `transition`. */
export function propiedades(decl) {
  const out = [];
  for (const d of String(decl || '').split(';')) {
    const k = d.split(':')[0].trim();
    if (k) out.push(...(k === 'outline' ? ['outline-color'] : [k]));
  }
  return out;
}

/** CSS de hover + presionar + enfocar de un nodo. */
export function cssEstados(node, sel, ctx = {}) {
  const a = node.animation || {};
  const activos = ['hover', 'press', 'focus'].filter((id) => a[id]?.effect);
  if (!activos.length) return '';
  const m = { capa: usaCapa(node), pos: estatico(node) };
  const partes = activos.map((id) => ({
    id,
    t: `${duracion(a[id], DEF[id])}s ${curva(a[id])}`,
    d: id === 'hover' ? declaraHover(a.hover, sel, node, m) : id === 'press' ? declaraPress(a.press, node, m) : declaraFocus(a.focus, node, m),
  })).filter((p) => p.d);
  if (!partes.length) return '';

  const conEstados = (a.variants ?? []).some((s) => INTERACTIVOS.includes(s.trigger) && Object.keys(s.props ?? {}).length);
  const union = (k) => [...new Set(partes.flatMap((p) => propiedades(p.d[k])))];
  const propsNodo = union('nodo');
  // los "Estados" pintan su fondo, borde y sombra en la capa: que también se suavicen
  const propsCapa = m.capa ? [...new Set([...union('capa'), ...(conEstados ? ['background-color', 'border-color', 'box-shadow'] : [])])] : [];
  const trans = (props, t) => (props.length ? `transition:${props.map((p) => `${p} ${t}`).join(',')}` : '');
  const tinte = a.hover?.effect === 'tint';
  const t0 = partes[0].t; // el tiempo para SOLTAR es el del primer estado
  const mismo = partes.every((p) => p.t === t0);

  const reposo = [
    m.capa && m.pos ? 'position:relative' : '',
    ...partes.map((p) => p.d.reposo || ''),
  ].join(';').split(';').filter(Boolean);
  const regla = (s, ...d) => { const c = d.filter(Boolean).join(';'); return c ? `${s}{${c}}` : ''; };

  // Hover solo con ratón: en táctil el navegador lo dejaría "pegado" tras tocar
  const reglas = [
    regla(sel, ...new Set(reposo), trans(propsNodo, t0)),
    ...(m.capa ? cssCapa(node, sel, trans(propsCapa, t0), ctx.viewMode) : []),
    ...partes.flatMap((p) => [
      ...(p.d.reglas ?? []),
      // La transición de entrada solo se repite si algún estado tiene otro tiempo, o si los "Estados" (variants) pisan la de reposo
      (p.d.nodo || !mismo) ? regla(sel + SEL[p.id], (!mismo || conEstados) && trans(propsNodo, p.t), p.d.nodo) : '',
      // con Tinte, su ::after acompaña a la capa cuando esta se escala
      m.capa ? regla(`${sel}${SEL[p.id]}::before${tinte && p.d.capa?.includes('transform:') ? `,${sel}${SEL[p.id]}::after` : ''}`, !mismo && trans(propsCapa, p.t), p.d.capa) : '',
    ]),
  ].filter(Boolean);
  const deHover = reglas.filter((r) => r.includes(':hover'));
  return [...reglas.filter((r) => !r.includes(':hover') && !/:(active|focus-visible)/.test(r)),
    ...(deHover.length ? ['@media (hover:hover){', ...deHover, '}'] : []),
    ...reglas.filter((r) => /:(active|focus-visible)/.test(r))].join('\n');
}
