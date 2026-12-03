// MOLDE DE UN BLOQUE (plan 2 de la IA, fase C, 2026-12-03). Lógica pura, sin DOM.
//
// El plan 1 numeraba los huecos (títulos, textos, botones, fotos) y las cantidades eran fijas: 3 tarjetas, 6 fotos…
// El plan 2 ve además las LISTAS: dos o más cosas seguidas, hermanas, del mismo tipo y con el mismo nombre
// (sin contar el número del final: "Foto 1", "Foto 2"… cuentan como "Foto"). La IA le da a una lista tantos
// elementos como quiera: sobran → se quitan; faltan → se copian del que más se repite (en precios, un plan normal,
// no el destacado). Así no hay que declarar nada en cada bloque: un bloque nuevo con sus tarjetas ya funciona.
//
// Un molde es una lista de "casillas", en el orden de la página:
//   { tipo: 'hueco', nodo }                                   un título, texto, botón o foto
//   { tipo: 'lista', padre, items: [nodos] }                  una lista; cada item tiene a su vez su molde
// Los valores del plan 2 siguen ese orden: un valor por hueco y, por lista, un array con un valor por item
// (si el item tiene un solo hueco, el valor solo; si tiene varios, otro array en el orden de su molde).

import { TIPOS_HUECO } from './plan.js';
import { cloneWithNewIds } from './tree.js';

export const MAX_ITEMS = 12; // tope por lista (más rompe el diseño y alarga el plan sin sentido)

const sinNumero = (s) => String(s ?? '').replace(/\s*\d+$/, '');
const firma = (x) => `${x.type}:${sinNumero(x.name)}`;
const tieneHuecos = (x) => TIPOS_HUECO.includes(x.type) || (x.children || []).some(tieneHuecos);
// Los pasos de una escena no son una lista: su número va atado a los pasos de la escena
const esPaso = (x) => Boolean(x.animation?.scenestep);

/** Casillas de un nodo (sin contarse a sí mismo). */
export function moldeDe(nodo) {
  const casillas = [];
  const ch = nodo.children || [];
  let i = 0;
  while (i < ch.length) {
    let j = i;
    while (j + 1 < ch.length && firma(ch[j + 1]) === firma(ch[i])) j++;
    if (j > i && tieneHuecos(ch[i]) && !esPaso(ch[i])) {
      casillas.push({ tipo: 'lista', padre: nodo, items: ch.slice(i, j + 1) });
    } else {
      for (let k = i; k <= j; k++) {
        if (TIPOS_HUECO.includes(ch[k].type)) casillas.push({ tipo: 'hueco', nodo: ch[k] });
        else casillas.push(...moldeDe(ch[k]));
      }
    }
    i = j + 1;
  }
  return casillas;
}

/** Molde de UN item de una lista: si el item es él mismo un hueco (una foto, un enlace), una sola casilla. */
export const moldeItem = (item) => (TIPOS_HUECO.includes(item.type) ? [{ tipo: 'hueco', nodo: item }] : moldeDe(item));

/** Primera lista del molde de una sección (la "principal": tarjetas, fotos, planes, enlaces…), o null. */
export const listaPrincipal = (seccion) => moldeDe(seccion).find((c) => c.tipo === 'lista') ?? null;

/** El item que sirve de modelo para las copias: el aspecto que más se repite (empate: el primero). */
export function itemComun(items) {
  const cuenta = new Map();
  const clave = (x) => JSON.stringify([x.styles, x.children?.map((h) => h.styles)]);
  items.forEach((x) => cuenta.set(clave(x), (cuenta.get(clave(x)) ?? 0) + 1));
  let mejor = items[0], max = 0;
  for (const x of items) { const c = cuenta.get(clave(x)); if (c > max) { max = c; mejor = x; } }
  return mejor;
}

/** Deja la lista con `n` items (1..MAX_ITEMS): quita los que sobran o copia el común. Devuelve los items nuevos. */
export function ajustarLista(casilla, n) {
  const { padre, items } = casilla;
  const desde = padre.children.indexOf(items[0]); // se busca ahora: otra lista del mismo padre pudo mover los índices
  const modelo = itemComun(items);
  const nuevos = [];
  for (let i = 0; i < n; i++) {
    if (i < items.length) { nuevos.push(items[i]); continue; }
    const copia = cloneWithNewIds(modelo);
    // "Foto 6" → "Foto 7": el número del nombre sigue la cuenta (en Capas se lee mejor)
    if (/\d+$/.test(copia.name ?? '')) copia.name = `${sinNumero(copia.name)} ${i + 1}`;
    nuevos.push(copia);
  }
  padre.children.splice(desde, items.length, ...nuevos);
  casilla.items = nuevos;
  return nuevos;
}
