// CONTEXTO DEL INSPECTOR (P1 de docs/ronda-panel-derecho.html, m3nt41 2026-12-04): qué grupos se OFRECEN según lo que la pieza
// ES en la página (una barra, una lista de tarjetas, una foto…), no solo según su tipo (sección, caja, título…).
// Antes cada grupo salía en todo lo de su tipo: "Fijo al hacer scroll" en 115 de 116 piezas, Carrusel/Mazo/Filtro/Acordeón/
// Pestañas/Historia en las 49 cajas (solo 18 tienen una lista)…
//
// Dos niveles:
//  - NO PINTA (los dos modos): lo que en esa pieza no hace nada útil (un carrusel en una tarjeta suelta, la escena vieja).
//  - RARO (solo Esencial): funciona pero casi nunca se quiere (parallax en un botón, arrastrar un título, fijar un párrafo).
// Regla de oro, como en core/modo.js: lo que ya está PUESTO se ve siempre (el que llama lo comprueba antes) y esconder no
// escribe nada. Sin DOM: se prueba en Node (tests/contexto.mjs).

/** ¿La caja contiene una LISTA? (varias cosas parecidas: tarjetas, fotos, preguntas, pasos…) = dos o más cajas, o dos o más
 *  fotos, entre sus hijos (aunque se llamen distinto: "Logo" y "Web" también son dos tarjetas). Una tarjeta (título + texto)
 *  o un paso de historia (foto + caja de texto) no lo son. */
export function esLista(nodo) {
  if (nodo?.type !== 'container') return false;
  const hijos = nodo.children ?? [];
  return hijos.filter((h) => h.type === 'container').length >= 2 || hijos.filter((h) => h.type === 'image').length >= 2;
}

/** ¿Parece una barra de navegación? (por el nombre, o una fila flex sin títulos). Antes vivía en ui/inspector.js. */
export function pareceBarra(nodo) {
  if (!nodo || !['section', 'container'].includes(nodo.type)) return false;
  if (/nav|men[uú]|cabecera|header|barra|\bbar\b/i.test(nodo.name)) return true;
  const b = nodo.styles?.base ?? {};
  if (b.display !== 'flex' || b.flexDirection === 'column' || (nodo.children ?? []).length < 2) return false;
  let titulo = false;
  const mirar = (x) => { if (x.type === 'heading') titulo = true; (x.children ?? []).forEach(mirar); };
  mirar(nodo);
  return !titulo;
}

/** ¿Parece una tarjeta? (caja con fondo, borde, sombra o esquinas redondeadas, o que es uno de los de una lista) */
export function pareceTarjeta(nodo, padre) {
  if (nodo?.type !== 'container') return false;
  const b = nodo.styles?.base ?? {};
  const visto = (v) => v !== undefined && v !== '' && !/^(none|transparent|0(px)?)$/i.test(String(v).trim());
  return [b.background, b.backgroundColor, b.border, b.boxShadow, b.borderRadius].some(visto) || (!!padre && esLista(padre));
}

// Efectos que ORGANIZAN una lista (la caja coloca a sus hijos): solo uno a la vez
export const EFECTOS_LISTA = ['carrusel', 'mazo', 'filtro', 'acordeon', 'pestanas', 'historia'];
const puesto = (nodo, id) => { const v = nodo?.animation?.[id]; return Array.isArray(v) ? v.length > 0 : !!v; };

/**
 * ¿Se ofrece el grupo de animación `id` en este nodo? (el que llama ya ha visto que el grupo admite el tipo y que no está
 * puesto: lo puesto se ve siempre). `padre` = su caja madre (o null); `esencial` = modo Esencial.
 */
export function ofreceAnim(id, nodo, { padre = null, esencial = false } = {}) {
  if (EFECTOS_LISTA.includes(id)) {
    if (!esLista(nodo)) return false; // una tarjeta suelta no es una lista
    if (EFECTOS_LISTA.some((o) => o !== id && puesto(nodo, o))) return false; // ya la organiza otro efecto
    if (nodo.styles?.base?.apilar === 'si') return false; // superpuestos: los hijos ya están en la misma celda
    return true;
  }
  if (id === 'scene') return false; // la escena vieja ya no se ofrece (solo se ve si está puesta)
  // una caja que ya organiza su lista (carrusel, historia…) no se arrastra, ni se inclina, ni reacciona entera al ratón:
  // eso se pone en sus tarjetas o fotos
  if (['drag', 'press', 'hover', 'tresd'].includes(id) && EFECTOS_LISTA.some((o) => puesto(nodo, o))) return false;
  if (!esencial) return true;
  // ---- Raro: solo se esconde en Esencial ----
  if (id === 'parallax') return nodo.type === 'image' || !!nodo.styles?.base?.fondoImagen;
  if (id === 'drag' || id === 'press') return !['heading', 'text'].includes(nodo.type);
  return true;
}

/**
 * ¿Se ofrece el grupo de estilo `id` (fields.js) en este nodo? Mismo contrato: lo puesto se ve siempre (enUso).
 * Fijo al hacer scroll: en Esencial solo en una barra de ARRIBA (`arriba` = es una de las dos primeras secciones: la franja de
 *   aviso y el navbar; el pie también parece una barra, pero no se fija); en Completo, en secciones y cajas.
 * Imagen de fondo: en Esencial, secciones y tarjetas. Ancla (id): en Esencial, secciones.
 */
export function ofreceEstilo(id, nodo, { padre = null, esencial = false, enUso = false, arriba = false } = {}) {
  if (enUso) return true;
  if (id === 'pegado') return esencial ? nodo.type === 'section' && arriba && pareceBarra(nodo) : ['section', 'container'].includes(nodo.type);
  if (!esencial) return true;
  if (id === 'fondoImagen') return nodo.type === 'section' || pareceTarjeta(nodo, padre);
  if (id === 'ancla') return nodo.type === 'section';
  return true;
}

// ---- "Dónde": la caja entera o cada uno de sus hijos (m3nt41, 2026-12-04: un Tinte en la caja de enlaces del navbar
// pintaba la caja entera; lo que se quería era que cada enlace se tiñera solo) ----
/** Grupos de ratón que se pueden poner "en cada uno" desde la caja madre. */
export const GRUPOS_REPARTO = ['hover', 'press', 'tresd'];
const TIPOS_REPARTO = ['button', 'image', 'icon', 'container'];

/** Si la caja tiene una fila o lista de cosas iguales (2+ botones, fotos, iconos o cajas), devuelve { tipo, hijos } con los
 *  de ese tipo (el más numeroso; con empate, en el orden de TIPOS_REPARTO). Si no, null. */
export function hijosReparto(nodo) {
  if (!nodo || !['container', 'section'].includes(nodo.type)) return null;
  for (const tipo of TIPOS_REPARTO.slice().sort((a, b) => cuantos(nodo, b) - cuantos(nodo, a))) {
    const hijos = (nodo.children ?? []).filter((h) => h.type === tipo);
    if (hijos.length >= 2) return { tipo, hijos };
  }
  return null;
}
const cuantos = (nodo, tipo) => (nodo.children ?? []).filter((h) => h.type === tipo).length;

/** Lo que tienen puesto los hijos en ese grupo: { datos, iguales } (datos = el del primero; iguales = todos lo mismo). */
export function datosDeHijos(hijos, grupo) {
  const json = hijos.map((h) => JSON.stringify(h.animation?.[grupo] ?? null));
  const primero = hijos[0]?.animation?.[grupo];
  return { datos: primero || undefined, iguales: json.every((j) => j === json[0]) };
}

// ---- "Este bloque" (P2 de docs/ronda-panel-derecho.html, m3nt41 2026-12-04: "¿dónde está el imán?"): al pinchar una sección,
// arriba sale una tarjeta con los mandos que DEFINEN ese bloque aunque vivan en una caja de dentro (la historia, las preguntas,
// las pestañas, la galería con filtro…). Escribe en esa caja: no hay datos duplicados. ----
/** Cajas de dentro de la sección que organizan una lista con un efecto puesto: [{ caja, grupo }] (en orden de la página). */
export function cajasDelBloque(seccion) {
  if (seccion?.type !== 'section') return [];
  const r = [];
  const mirar = (n) => {
    for (const h of n.children ?? []) {
      const grupo = h.type === 'container' && EFECTOS_LISTA.find((id) => puesto(h, id));
      if (grupo) r.push({ caja: h, grupo });
      else mirar(h); // la caja que organiza la lista ya define el bloque: no se baja dentro de ella
    }
  };
  mirar(seccion);
  return r;
}
