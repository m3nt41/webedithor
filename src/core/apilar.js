// SUPERPONER ("Apilar lo de dentro"): los hijos de una sección o contenedor comparten el mismo hueco, uno encima de otro, sin
// posiciones absolutas. Es un grid de una sola celda, así que el alto lo da el hijo más alto y todo sigue siendo flexible.
// UN solo punto de generación para el lienzo (renderer.js) y el export (exporter.js).
//
// Datos: clave propia `apilar` en los estilos del PADRE: 'si' | 'no' ('no' solo tiene sentido en móvil: dejar de apilar ahí).
// Cada hijo dice dónde va con alignSelf / justifySelf (los 9 puntos del panel, ver ui/mover.js). El orden de capas es el del árbol:
// el último se ve encima.
import { usaMarquesina } from './marquesina.js';

export const APILAR = ['si', 'no'];
export const PUNTOS = ['start', 'center', 'end'];

/** ¿Este nodo puede apilar? Una marquesina, un carrusel, una escena y una barra con menú móvil ya colocan ellas a sus hijos. */
export const admiteApilar = (node) => (node?.type === 'section' || node?.type === 'container') && !usaMarquesina(node) && !node.animation?.scene?.steps && !node.animation?.carrusel?.effect && node.content?.menuMovil !== true;

/** ¿Apila con estos estilos EFECTIVOS (base, o base + móvil)? */
export const apila = (node, est) => admiteApilar(node) && est?.apilar === 'si';

/** Estilos del padre cuando apila (camelCase). Pisan a los suyos de flex/columnas, que se conservan guardados por si se apaga. */
export const ESTILOS_APILAR = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'minmax(0, 1fr)', justifyItems: 'start', alignItems: 'start', justifyContent: 'stretch', alignContent: 'stretch' };

const kebab = (k) => k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());

/** Reglas CSS del export para el nodo `sel` (".n3"). Los hijos van con :where (especificidad 0): si uno tiene su propia celda, gana.
 *  Devuelve { base: [...], movil: [...] }. */
export function cssApilar(sel, node) {
  const base = node.styles.base, movil = { ...base, ...node.styles.mobile };
  const a = apila(node, base), b = apila(node, movil);
  if (!a && !b) return { base: [], movil: [] };
  const padre = `${sel}{${Object.entries(ESTILOS_APILAR).map(([k, v]) => `${kebab(k)}:${v}`).join(';')}}`;
  const hijos = `:where(${sel}>*){grid-area:1/1;min-width:0}`;
  if (a && b) return { base: [padre, hijos], movil: [padre] }; // en móvil se repite: un `display` propio de móvil no debe desarmarlo
  if (b) return { base: [], movil: [padre, hijos] };
  // escritorio sí, móvil no: el padre vuelve a sus estilos (o a los de fábrica) y los hijos a su sitio
  const vuelta = Object.keys(ESTILOS_APILAR).map((k) => `${kebab(k)}:${movil[k] ?? 'revert'}`).join(';');
  return { base: [padre, hijos], movil: [`${sel}{${vuelta}}`, `:where(${sel}>*){grid-area:auto}`] };
}
