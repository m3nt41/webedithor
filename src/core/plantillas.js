// PLANTILLAS: páginas enteras para empezar (galería al crear una página) y secciones propias para reutilizar (Añadir).
// Lógica pura (sin DOM ni localStorage directos): se prueba en Node. La interfaz está en ui/galeria.js y ui/sidebar.js.
//
// Tres orígenes:
//   - De fábrica: src/plantillas/*.json (una por archivo, en español y en inglés), empaquetadas comprimidas en
//     src/plantillas/plantillas-data.js con `npm run gen:plantillas`. Quien quiera añadir una solo suelta su .json ahí.
//   - Mis plantillas: páginas que el usuario guardó ("Guardar como plantilla", menú Archivo).
//   - Mis secciones: secciones sueltas que guardó (inspector de la sección) y salen arriba en Añadir.
// Las dos últimas viven en localStorage (CLAVE_MIAS) y se pueden exportar a un archivo e importar en otro navegador.
//
// SEGURIDAD: todo lo que entra (lo guardado, un archivo importado) pasa por normalizePage, como Abrir JSON.

import { normalizePage, cloneWithNewIds, anclaLibre, walk, newId } from './tree.js';

export const CLAVE_MIAS = 'editor-landings:plantillas';
export const CLAVE_GALERIA_VISTA = 'editor-landings:galeria-vista'; // la galería ya salió sola una vez
export const MAX_MIAS = 60; // por lista: más que esto ya no es un acceso rápido (y localStorage tiene ~5 MB)
export const FORMATO_ARCHIVO = 'editor-landings-plantillas';

const vacio = () => ({ paginas: [], secciones: [] });
const nombreLimpio = (s, porDefecto) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 80) || porDefecto;

/** Una página válida o null (nunca lanza). */
function paginaSegura(page) {
  try { return normalizePage(structuredClone(page)); } catch { return null; }
}

/** Una sección válida o null: se valida dentro de una página de mentira (la única puerta es normalizePage). */
function seccionSegura(nodo) {
  if (!nodo || nodo.type !== 'section') return null;
  const p = paginaSegura({ type: 'page', name: 'Página', children: [nodo] });
  return p?.children[0] ?? null;
}

/** Limpia una lista leída (de localStorage o de un archivo): fuera lo que no sirva, nombres y fechas razonables. */
function limpiarLista(lista, tipo) {
  if (!Array.isArray(lista)) return [];
  const out = [];
  for (const x of lista) {
    if (!x || typeof x !== 'object') continue;
    const cuerpo = tipo === 'paginas' ? paginaSegura(x.page) : seccionSegura(x.nodo);
    if (!cuerpo) continue;
    out.push({
      id: typeof x.id === 'string' && /^[\w-]{1,40}$/.test(x.id) ? x.id : newId(),
      nombre: nombreLimpio(x.nombre, cuerpo.name || '—'),
      t: Number.isFinite(x.t) ? x.t : Date.now(),
      ...(tipo === 'paginas' ? { page: cuerpo } : { nodo: cuerpo }),
    });
  }
  // El límite se aplica al añadir, nunca al leer ni antes de descontar duplicados.
  return out;
}

/** Lee "mis plantillas y secciones" de un texto guardado (o null). Nunca lanza. */
export function leerMias(texto) {
  try {
    const d = JSON.parse(texto ?? 'null');
    if (!d || typeof d !== 'object') return vacio();
    return { paginas: limpiarLista(d.paginas, 'paginas'), secciones: limpiarLista(d.secciones, 'secciones') };
  } catch { return vacio(); }
}

/** Añade la página actual a "Mis plantillas" (la más nueva primero). Devuelve la lista nueva (no toca la de entrada). */
export function guardarPagina(mias, page, nombre) {
  if (mias.paginas.length >= MAX_MIAS) return mias;
  const copia = paginaSegura(page);
  if (!copia) return mias;
  const item = { id: newId(), nombre: nombreLimpio(nombre, copia.content?.title || copia.name), t: Date.now(), page: copia };
  return { ...mias, paginas: [item, ...mias.paginas] };
}

/** Añade una sección a "Mis secciones". */
export function guardarSeccion(mias, nodo, nombre) {
  if (mias.secciones.length >= MAX_MIAS) return mias;
  const copia = seccionSegura(nodo);
  if (!copia) return mias;
  const item = { id: newId(), nombre: nombreLimpio(nombre, copia.name), t: Date.now(), nodo: copia };
  return { ...mias, secciones: [item, ...mias.secciones] };
}

/** Quita una plantilla o sección por id. tipo = 'paginas' | 'secciones'. */
export function quitar(mias, tipo, id) {
  return { ...mias, [tipo]: mias[tipo].filter((x) => x.id !== id) };
}

/** La página que se pone al elegir una plantilla: copia con ids nuevos (es una página NUEVA: su hoja de Páginas en
 *  masa empieza vacía) y, si viene de fábrica en otro idioma, ya elegida la del idioma del editor. */
export function paginaDesde(page) {
  const p = paginaSegura(page);
  return p ? cloneWithNewIds(p) : null;
}

/** Las secciones de una plantilla listas para añadirlas al final de `actual`: ids nuevos y anclas que no choquen.
 *  Si un ancla cambia (#contacto ya existía → #contacto-2), sus enlaces dentro de lo añadido cambian con ella: el menú
 *  de la plantilla lleva a SUS secciones, no a las que ya estaban. */
export function seccionesDesde(page, actual) {
  const p = paginaSegura(page);
  if (!p) return [];
  const raiz = structuredClone(actual);
  const cambios = new Map(); // ancla de la plantilla -> la que queda
  const nuevas = p.children.map((s) => {
    const c = cloneWithNewIds(s);
    walk(c, (n) => {
      const a = n.content?.anchor;
      if (!a) return;
      const libre = anclaLibre(raiz, a);
      if (libre !== a) { cambios.set(a, libre); n.content.anchor = libre; }
    });
    raiz.children.push(c); // la siguiente ya ve las anclas de esta
    return c;
  });
  if (cambios.size) {
    for (const c of nuevas) walk(c, (n) => {
      const h = n.content?.href;
      if (typeof h === 'string' && h.startsWith('#') && cambios.has(h.slice(1))) n.content.href = '#' + cambios.get(h.slice(1));
    });
  }
  return nuevas;
}

/** Una sección guardada lista para insertarla (ids nuevos; las anclas las arregla addElement/anclasUnicas al insertar). */
export const seccionDesde = (nodo) => {
  const s = seccionSegura(nodo);
  return s ? cloneWithNewIds(s) : null;
};

/** El archivo de "Exportar mis plantillas" (texto JSON). */
export function exportarMias(mias) {
  return JSON.stringify({ app: FORMATO_ARCHIVO, version: 1, paginas: mias.paginas, secciones: mias.secciones }, null, 2);
}

/** Importa un archivo exportado y lo junta con lo que ya hay (lo que tenga el mismo id no se repite).
 *  Si falta espacio en alguna lista, devuelve ambas intactas y los huecos que faltan. */
export function importarMias(mias, texto) {
  let d;
  try { d = JSON.parse(texto); } catch { return { mias, nuevas: 0, error: 'galeria.archivoRaro' }; }
  if (!d || d.app !== FORMATO_ARCHIVO) return { mias, nuevas: 0, error: 'galeria.archivoRaro' };
  const extra = {};
  const faltan = {};
  for (const tipo of ['paginas', 'secciones']) {
    const ids = new Set(mias[tipo].map((x) => x.id));
    extra[tipo] = limpiarLista(d[tipo], tipo).filter(({ id }) => {
      if (ids.has(id)) return false;
      ids.add(id);
      return true;
    });
    const libres = Math.max(0, MAX_MIAS - mias[tipo].length);
    faltan[tipo] = Math.max(0, extra[tipo].length - libres);
  }
  if (faltan.paginas || faltan.secciones) return { mias, nuevas: 0, error: 'galeria.faltanHuecos', faltan };
  const nuevas = extra.paginas.length + extra.secciones.length;
  if (!nuevas) return { mias, nuevas, error: null };
  const paginas = [...extra.paginas, ...mias.paginas];
  const secciones = [...extra.secciones, ...mias.secciones];
  return { mias: { paginas, secciones }, nuevas, error: null };
}

/** De una plantilla de fábrica ({ id, nombre:{es,en}, descripcion:{es,en}, paginas:{es,en} }), lo del idioma pedido
 *  (si no lo tiene, el español). */
export function deFabrica(p, lengua) {
  const de = (obj) => (obj && typeof obj === 'object' ? obj[lengua] ?? obj.es ?? Object.values(obj)[0] : obj);
  return { id: p.id, nombre: de(p.nombre), descripcion: de(p.descripcion), page: de(p.paginas) };
}
