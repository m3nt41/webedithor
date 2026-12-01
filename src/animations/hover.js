// ANIMACIÓN "AL PASAR EL MOUSE": CSS puro (transition + :hover), sin JS.
// Datos en node.animation.hover = { effect, duration, ease, color }

import { t as tr } from '../i18n/index.js';
import { EASES, camposCurva, sinSpring, DEF_CURVA, modoSombra, sinCaja, esTexto, duracion, curva, filtroConReposo, conAlfa } from './base.js';
import { FIJABLES, hoverFijo, sinFondoNiBorde, insetBorde } from './capa.js';

// "Texto fijo" existe solo en los 3 hovers que escalan o inclinan el nodo entero (ver capa.js). Las imágenes no admiten ::before.
const TRANSFORM = { grow: 'scale(1.03)', shrink: 'scale(.97)', tilt: 'rotate(-1deg)' };
const cuandoFijable = (g, efecto, nodo) => FIJABLES.includes(efecto) && nodo?.type !== 'image';

// Lista completa (la usa la validación del .json). El orden mostrado depende del nodo: ver opcionesNodo.
const NUEVOS = [
  ['underline', tr('anim.subrayado')],
  ['color', tr('anim.color')],
  ['soft', tr('anim.fondo_suave')],
];
const RELLENO = ['fill', tr('anim.relleno')];
// Fondo que crece (técnica V6 del banco): un ::before de color que crece detrás del texto; el texto NO cambia de tamaño ni se mueve.
const CRECE = ['bgrow', tr('anim.fondo_que_crece')];
// Relleno: modos y direcciones del barrido. [transform-origin FIJO (reposo y :hover), eje]
const MODOS = [['fundido', tr('anim.fundido')], ['barrido', tr('anim.barrido')]];
const BARRIDO = {
  izq: ['left', 'X', tr('anim.desde_la_izquierda')], der: ['right', 'X', tr('anim.desde_la_derecha')],
  arriba: ['top', 'Y', tr('anim.desde_arriba')], abajo: ['bottom', 'Y', tr('anim.desde_abajo')],
};
const DIR_BARRIDO = Object.entries(BARRIDO).map(([k, v]) => [k, v[2]]);
// Tinte: capa del color del texto (el "state layer" de Material 3): aclara lo oscuro y oscurece lo claro. Solo opacidad.
// Intensidad: Automática = 8 % con texto oscuro y 16 % con texto claro (sobre un botón negro el 8 % casi no se ve).
const TINTE = ['tint', tr('anim.tinte')];
const INTENSIDAD = { suave: 8, media: 16, fuerte: 24 };
const INTENSIDADES = [['', tr('anim.intensidad_auto')], ['suave', tr('anim.intensidad_suave')], ['media', tr('anim.intensidad_media')], ['fuerte', tr('anim.intensidad_fuerte')]];

/** ¿Color claro? true / false; null si no se sabe leer (variables, nombres raros, degradados…). */
function esClaro(c) {
  const s = String(c ?? '').trim().toLowerCase();
  let rgb = null;
  if (s === 'white') rgb = [255, 255, 255];
  else if (s === 'black') rgb = [0, 0, 0];
  else if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(s)) { const h = s.length === 4 ? [...s.slice(1)].map((x) => x + x).join('') : s.slice(1); rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); }
  else if (/^rgba?\(\s*\d/.test(s) && !/%/.test(s)) {
    const n = s.match(/[\d.]+/g).map(Number);
    if (n.length > 3 && n[3] < 0.5) return null; // casi transparente: no dice nada
    rgb = n.slice(0, 3);
  }
  return rgb?.length === 3 ? rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 140 : null;
}

/** Cuánto tiñe (en %). Automática mira el color del texto; si no tiene propio, el del fondo; si tampoco se sabe, 8. */
export function fuerzaTinte(h, node) {
  if (INTENSIDAD[h?.intensidad]) return INTENSIDAD[h.intensidad];
  const est = node?.styles?.base ?? {};
  const texto = esClaro(est.color), fondo = esClaro(est.background ?? est.backgroundColor);
  return (texto ?? (fondo === null ? false : !fondo)) ? 16 : 8;
}
const CLASICOS = [
  ['lift', tr('anim.elevar')],
  ['grow', tr('anim.agrandar')],
  ['shrink', tr('anim.encoger')],
  ['tilt', tr('anim.inclinar')],
  ['glow', tr('anim.resplandor')],
  ['bright', tr('anim.aclarar')],
];
// Subrayado: [transform-origin en reposo, transform-origin en :hover (null = el mismo)]
const ORIGEN = { izq: ['left', null], der: ['right', null], centro: ['center', null], pasa: ['right', 'left'] };
const DIRECCIONES = [
  ['izq', tr('anim.desde_la_izquierda')],
  ['der', tr('anim.desde_la_derecha')],
  ['centro', tr('anim.desde_el_centro')],
  ['pasa', tr('anim.pasa_de_lado_a_lado_puede_verse_brusca_c')],
];
const EFECTOS = [['', tr('anim.ninguno')], TINTE, ...CLASICOS, ...NUEVOS, RELLENO, CRECE];

// Texto, título o botón SIN caja: los 3 efectos que no mueven las letras van primero y el primero se sugiere.
// Con caja o imagen: el orden de siempre y los nuevos al final. Solo cambia el orden de la lista, no lo guardado.
// Botón o texto CON caja: "Tinte" va primero y es el sugerido (lo discreto y lo más nítido), luego "Relleno".
const opcionesNodo = (node) => {
  if (!esTexto(node)) return EFECTOS;
  if (sinCaja(node)) return [['', tr('anim.ninguno')], ['underline', tr('anim.subrayado_sugerido')], ...NUEVOS.slice(1), TINTE, ...CLASICOS, RELLENO, CRECE];
  return [['', tr('anim.ninguno')], ['tint', tr('anim.tinte_sugerido')], RELLENO, ...CLASICOS, ...NUEVOS, CRECE];
};

// Elevar: sombra de 3 planos (contacto, media y ambiente) en vez de una mancha negra
const SOMBRA_ELEVAR = '0 2px 4px rgba(0,0,0,.06),0 8px 16px rgba(0,0,0,.1),0 20px 32px -8px rgba(0,0,0,.18)';

// ZONA DE HOVER EXTRA (anti-parpadeo). Si el efecto mueve el elemento y el cursor estaba en el borde,
// al moverse el cursor queda fuera, el hover se apaga, el elemento vuelve, se reactiva... sin parar.
// Solución en CSS puro: un ::after transparente (hijo del elemento, así se mueve con él y cuenta como parte
// del hover) que cubre la zona original. Sin pointer-events:none, para que reciba el cursor.
//  lift   -> sube 4px: franja de 4px por debajo, ancho completo.
//  shrink -> scale .97 encoge ~1.5% por lado: el ::after sobresale 2% (se encoge con el elemento).
//  tilt   -> rotate(-1deg) sin scale: las esquinas se mueven unos px: margen de 4px por todos lados.
// grow, glow y bright no dejan el cursor fuera. Las imágenes (<img>) no admiten ::after: se saltan.
const ZONA = {
  lift: 'top:100%;left:0;right:0;height:4px',
  shrink: 'top:-2%;right:-2%;bottom:-2%;left:-2%',
  tilt: 'top:-4px;right:-4px;bottom:-4px;left:-4px',
};

// ¿El nodo no recorta por sí mismo? (overflow vacío o visible en escritorio y móvil). Si ya recorta (hidden, clip, auto…) no se toca.
const sinOverflow = (node) => [node?.styles?.base, node?.styles?.mobile]
  .every((e) => !e?.overflow || String(e.overflow).trim() === 'visible');

export default {
  id: 'hover',
  estado: true, // se ve siempre en el preview
  titulo: tr('anim.al_pasar_el_mouse'),
  principal: 'effect',
  defaults: { effect: 'lift', duration: 0.2, ease: 'suave', ...DEF_CURVA, textoFijo: '', intensidad: '', color: '#7c5cff', lineaColor: 'texto', direccion: 'izq', grosor: 2, separacion: 0, modo: 'fundido', dirRelleno: 'izq', textoCambia: 'no', textoColor: '#ffffff' },
  campos: [
    { key: 'effect', label: tr('anim.efecto'), kind: 'select', options: EFECTOS, opcionesNodo },
    { key: 'intensidad', label: tr('anim.intensidad'), kind: 'select', options: INTENSIDADES, cuando: (g, efecto, nodo) => efecto === 'tint' && nodo?.type !== 'image' },
    { key: 'direccion', label: tr('anim.direccion'), kind: 'select', options: DIRECCIONES, cuando: (g, efecto) => efecto === 'underline' },
    { key: 'grosor', label: tr('anim.grosor_px'), kind: 'num', step: 1, min: 1, max: 4, cuando: (g, efecto) => efecto === 'underline' },
    { key: 'separacion', label: tr('anim.separacion_del_texto_px'), kind: 'num', step: 1, min: 0, max: 8, cuando: (g, efecto) => efecto === 'underline' },
    { key: 'lineaColor', label: tr('anim.color_de_la_linea'), kind: 'select', options: [['texto', tr('anim.el_del_texto')], ['otro', tr('anim.otro_color')]], cuando: (g, efecto) => efecto === 'underline' },
    { key: 'modo', label: tr('anim.modo'), kind: 'select', options: MODOS, cuando: (g, efecto) => efecto === 'fill' },
    { key: 'dirRelleno', label: tr('anim.direccion_del_barrido'), kind: 'select', options: DIR_BARRIDO, cuando: (g, efecto) => efecto === 'fill' && g?.modo === 'barrido' },
    { key: 'textoCambia', label: tr('anim.color_del_texto_al_pasar'), kind: 'select', options: [['no', tr('anim.sin_cambio')], ['si', tr('anim.cambiar')]], cuando: (g, efecto) => efecto === 'fill' || efecto === 'bgrow' },
    { key: 'textoColor', label: tr('anim.color_del_texto'), kind: 'color', cuando: (g, efecto) => (efecto === 'fill' || efecto === 'bgrow') && g?.textoCambia === 'si' },
    // Texto fijo (Agrandar, Encoger, Inclinar): se mueven el fondo y el borde, y el texto no se transforma (ver capa.js).
    // Automático = sí en botones y textos con caja, no en contenedores. Un 'no' guardado antes era solo el valor de fábrica: cuenta como Automático.
    { key: 'textoFijo', label: tr('anim.texto_fijo'), kind: 'select', options: [['', tr('anim.texto_fijo_auto')], ['si', tr('anim.si')], ['sigue', tr('anim.texto_fijo_no')]], cuando: cuandoFijable },
    // Aviso corto (se pinta con el triángulo de aviso): Agrandar usa scale y en Firefox el texto escalado puede verse raro (se oculta con Texto fijo)
    { kind: 'nota', cuando: (g, efecto, nodo) => efecto === 'grow' && cuandoFijable(g, efecto, nodo) && !hoverFijo(nodo), texto: tr('anim.en_firefox_el_texto_puede_verse_raro_al_') },
    // Texto fijo sin nada que mover: el efecto no se ve (no se escala el texto ni se inventa un fondo)
    { kind: 'nota', cuando: (g, efecto, nodo) => FIJABLES.includes(efecto) && hoverFijo(nodo) && sinFondoNiBorde(nodo), texto: tr('anim.necesita_fondo_o_borde_sin_ellos_no_hay_') },
    { key: 'duration', label: tr('anim.duracion_s'), kind: 'num', step: 0.05, min: 0.05, cuando: sinSpring },
    { key: 'ease', label: tr('anim.curva'), kind: 'select', options: EASES },
    ...camposCurva,
    { key: 'color', label: tr('anim.color_de_relleno'), kind: 'color', cuando: (g, efecto) => efecto === 'fill' || efecto === 'bgrow' },
    { key: 'color', label: tr('anim.color'), kind: 'color', cuando: (g, efecto) => ['glow', 'color', 'soft'].includes(efecto) || (efecto === 'underline' && g?.lineaColor === 'otro') },
  ],

  // el CSS lo arma estados.js con declaraHover()
};

/**
 * Qué hace el hover de un nodo. m = { capa, pos }: lleva capa / necesita position:relative.
 * Devuelve null (nada) o:
 *   nodo, capa  = declaraciones que cambian en :hover (en el nodo y en su capa ::before)
 *   reposo      = declaraciones del nodo en reposo
 *   reglas      = reglas completas (pseudo-elementos propios del efecto, con su transición dentro)
 */
export function declaraHover(h, sel, node, m) {
  const c = h?.color || '#7c5cff';
  const img = node?.type === 'image';
  const t = `${duracion(h, ['fill', 'bgrow'].includes(h?.effect) ? 0.25 : 0.2)}s ${curva(h)}`;
  const pos = m.pos ? 'position:relative;' : '';
  const txt = h?.textoCambia === 'si' ? `color:${h.textoColor || '#ffffff'}!important` : '';

  switch (h?.effect) {
    // ---- Agrandar, Encoger, Inclinar ----
    case 'grow': case 'shrink': case 'tilt': {
      const tf = `transform:${TRANSFORM[h.effect]}`;
      if (hoverFijo(node)) return m.capa ? { capa: tf } : null; // "Sí" a la fuerza sin fondo ni borde: no hay nada que mover
      return { nodo: tf, ...zona(h.effect, sel, node, m) };
    }
    // ---- Elevar: sube el nodo entero (ver estados.js) ----
    case 'lift': {
      const modo = modoSombra(node);
      const sube = 'transform:translateY(-4px)';
      const z = zona('lift', sel, node, m);
      if (modo === 'texto') return { nodo: `${sube};text-shadow:0 8px 14px rgba(0,0,0,.18)`, ...z };
      if (modo) return { nodo: `${sube};filter:drop-shadow(0 8px 10px rgba(0,0,0,.2))`, ...z };
      const sombra = `box-shadow:${SOMBRA_ELEVAR}`;
      return m.capa ? { nodo: sube, capa: sombra, ...z } : { nodo: `${sube};${sombra}`, ...z };
    }
    // ---- Resplandor: halo fino + difuso, del color elegido ----
    case 'glow': {
      const modo = modoSombra(node);
      if (modo === 'texto') return { nodo: `text-shadow:0 0 14px ${conAlfa(c, 75)}` };
      if (modo) return { nodo: `filter:drop-shadow(0 0 10px ${conAlfa(c, 80)})` };
      const sombra = `box-shadow:0 0 0 1px ${conAlfa(c, 45)},0 6px 28px ${conAlfa(c, 55)}`;
      return m.capa ? { capa: sombra } : { nodo: sombra };
    }
    case 'bright': return { nodo: filtroConReposo(node, 'brightness(1.12)') }; // conserva el drop-shadow en reposo (modo plano)
    case 'color': return { nodo: `color:${c}!important` };

    // ---- Tinte: un ::after bajo el texto que solo cambia de opacidad (el ::before queda libre para la capa) ----
    case 'tint':
      if (img) return null;
      return { reposo: `${pos}isolation:isolate`, reglas: [
        `${sel}::after{content:'';position:absolute;${sinCaja(node) ? 'top:-.3em;right:-.6em;bottom:-.3em;left:-.6em;border-radius:.5em' : `${insetBorde(node)};border-radius:inherit`};background:currentColor;opacity:0;z-index:-1;pointer-events:none;transition:opacity ${t},transform ${t}}`,
        `${sel}:hover::after{opacity:${String(fuerzaTinte(h, node) / 100).replace(/^0/, '')}}`] };

    // ---- Subrayado y Fondo suave: un ::before (el texto no se mueve). Las imágenes no admiten pseudo-elementos ----
    case 'underline': {
      if (img) return null;
      const col = h.lineaColor === 'otro' ? c : 'currentColor';
      // Dirección: en las 3 primeras el transform-origin es el MISMO en reposo y en :hover (no salta con pasadas rápidas).
      // Solo 'pasa' lo cambia (entra por la izquierda, sale por la derecha). Sin dirección guardada = 'izq'.
      const grosor = Math.min(4, Math.max(1, Number(h.grosor) || 2));
      const sep = Math.min(8, Math.max(0, Number(h.separacion) || 0));
      const [origen, origenHover] = ORIGEN[h.direccion] || ORIGEN.izq;
      return { reposo: pos, reglas: [
        `${sel}::before{content:'';position:absolute;left:0;right:0;bottom:-${grosor + sep}px;height:${grosor}px;background:${col};transform:scaleX(0);transform-origin:${origen};transition:transform ${t};pointer-events:none}`,
        `${sel}:hover::before{transform:scaleX(1)${origenHover ? `;transform-origin:${origenHover}` : ''}}`] };
    }
    case 'soft':
      if (img) return null;
      return { reposo: `${pos}isolation:isolate`, reglas: [
        `${sel}::before{content:'';position:absolute;top:-.2em;right:-.5em;bottom:-.2em;left:-.5em;border-radius:.4em;background:${c};opacity:0;z-index:-1;transition:opacity ${t};pointer-events:none}`,
        `${sel}:hover::before{opacity:.2}`] };

    // ---- Relleno. fundido: background-color (en la capa si la hay). barrido: ::before con scaleX/Y(0→1), origin FIJO (no salta con
    //  pasadas rápidas) y overflow:clip (recorta con el border-radius sin ser contenedor de scroll: no rompe el parallax) ----
    case 'fill': {
      if (img) return null;
      if (h.modo !== 'barrido') {
        return m.capa ? { nodo: txt, capa: `background-color:${c}` } : { nodo: `background-color:${c}!important${txt ? ';' + txt : ''}` };
      }
      const [origen, eje] = BARRIDO[h.dirRelleno] || BARRIDO.izq;
      return { reposo: `${pos}isolation:isolate${sinOverflow(node) ? ';overflow:clip' : ''}`, nodo: txt, reglas: [
        `${sel}::before{content:'';position:absolute;inset:0;background:${c};transform:scale${eje}(0);transform-origin:${origen};transition:transform ${t};z-index:-1;pointer-events:none}`,
        `${sel}:hover::before{transform:scale${eje}(1)}`] };
    }
    // ---- Fondo que crece: un ::before de color crece detrás del texto; sin overflow:clip (tiene que sobresalir) ----
    case 'bgrow':
      if (img) return null;
      return { reposo: `${pos}isolation:isolate`, nodo: txt, reglas: [
        `${sel}::before{content:'';position:absolute;inset:0;border-radius:inherit;background:${c};opacity:0;transform:scale(.85);z-index:-1;pointer-events:none;transition:transform ${t},opacity ${t}}`,
        `${sel}:hover::before{opacity:1;transform:scale(1.06)}`] };
    default: return null;
  }
}

/** Zona anti-parpadeo (::after) del efecto, si la necesita. */
function zona(efecto, sel, node, m) {
  if (!ZONA[efecto] || node?.type === 'image') return {};
  return { reposo: m.pos ? 'position:relative' : '', reglas: [`${sel}:hover::after{content:'';position:absolute;${ZONA[efecto]}}`] };
}
