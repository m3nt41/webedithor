// LETRAS PROPIAS (no del sistema) que viajan DENTRO del .html exportado.
// Hoy solo Instrument Serif (estilo Cálido). Los datos (.woff2 en base64) los genera tools/gen-fuentes.mjs.
// Regla de peso: una cara solo se mete si la página la usa de verdad. La cursiva solo si algún texto
// con esa letra lleva fontStyle: italic. Así una página Editorial pesa lo mismo que siempre.
import { CARAS } from './fuentes-data.js';
import { walk } from '../core/tree.js';

/** Nombres de las familias propias (p. ej. "Instrument Serif"). */
export const FAMILIAS_PROPIAS = [...new Set(CARAS.map((c) => c.familia))];

/** ¿Este valor de font-family usa la familia f? (con o sin comillas, sin distinguir mayúsculas) */
const usa = (valor, f) => String(valor ?? '').toLowerCase().includes(f.toLowerCase());

/** Caras que necesita la página: [{familia, estilo, ...}]. Mira estilos de escritorio y móvil. */
export function carasUsadas(page) {
  const normal = new Set(), cursiva = new Set();
  walk(page, (n) => {
    for (const est of [n.styles?.base, n.styles?.mobile]) {
      if (!est?.fontFamily) continue;
      for (const f of FAMILIAS_PROPIAS) {
        if (!usa(est.fontFamily, f)) continue;
        normal.add(f);
        if (est.fontStyle === 'italic' || n.styles?.base?.fontStyle === 'italic' || n.styles?.mobile?.fontStyle === 'italic') cursiva.add(f);
      }
    }
  });
  return CARAS.filter((c) => (c.estilo === 'italic' ? cursiva : normal).has(c.familia));
}

/** Un @font-face con la letra dentro (data: URI). font-display swap: el texto se ve siempre, aunque tarde. */
const cara = (c) => `@font-face{font-family:"${c.familia}";font-style:${c.estilo};font-weight:${c.peso};font-display:swap;`
  + `src:url(data:font/woff2;base64,${c.datos}) format("woff2");unicode-range:${c.rango}}`;

/** CSS con las letras que usa la página ('' si ninguna). Lo llama el exportador. */
export const cssFuentes = (page) => carasUsadas(page).map(cara).join('\n');

/** CSS con TODAS las letras (para el editor: así el lienzo, las miniaturas y el inspector las ven). */
export const cssTodasLasFuentes = () => CARAS.map(cara).join('\n');

/** Mete todas las letras en el documento del editor (una sola vez). */
export function instalarFuentesEditor(doc = document) {
  if (doc.getElementById('fuentes-propias')) return;
  const st = doc.createElement('style');
  st.id = 'fuentes-propias';
  st.textContent = cssTodasLasFuentes();
  doc.head.appendChild(st);
}
