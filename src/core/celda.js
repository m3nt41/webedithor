// CELDA DE LA REJILLA y BORDE POR LADO (lógica pura, sin DOM: la usan ui/celda.js, ui/inspector.js y los tests).
// Celda: un hijo de una cuadrícula puede decir en qué columna y fila va y cuántas ocupa (gridColumn / gridRow).

/** "2", "2 / 4", "2 / span 3", "1 / -1" -> [inicio, fin] en líneas (fin sin incluir), o null si es automático o no se entiende. */
export function leerLineas(valor, total) {
  const s = String(valor ?? '').trim();
  if (!s || s === 'auto') return null;
  const [a, b] = s.split('/').map((x) => x.trim());
  const linea = (x) => { const n = Number(x); return Number.isInteger(n) && n !== 0 ? (n < 0 ? total + 2 + n : n) : null; };
  const ini = linea(a);
  if (!ini || ini < 1) return null;
  const span = /^span\s+(\d+)$/.exec(b ?? '');
  const fin = b === undefined || b === '' || b === 'auto' ? ini + 1 : span ? ini + Number(span[1]) : linea(b);
  return fin && fin > ini ? [ini, fin] : null;
}

/** Celda de un hijo con esos estilos efectivos: { col: [a, b] | null, fila: [a, b] | null }. gridArea ("fila / col / fila / col") cuenta. */
export function leerCelda(est, cols, filas) {
  const area = String(est?.gridArea ?? '').split('/').map((x) => x.trim());
  const deArea = (i) => (area[i] ? `${area[i]}${area[i + 2] ? ` / ${area[i + 2]}` : ''}` : '');
  return { col: leerLineas(est?.gridColumn || deArea(1), cols), fila: leerLineas(est?.gridRow || deArea(0), filas) };
}

const lineas = ([a, b]) => (b === a + 1 ? String(a) : `${a} / ${b}`);
/** Estilos para ocupar de (c0, f0) a (c1, f1), contando desde 1 e incluidos. */
export const valoresCelda = (c0, f0, c1, f1) => ({
  gridColumn: lineas([Math.min(c0, c1), Math.max(c0, c1) + 1]), gridRow: lineas([Math.min(f0, f1), Math.max(f0, f1) + 1]), gridArea: '',
});
export const CLAVES_CELDA = ['gridColumn', 'gridRow', 'gridArea'];

// ---- Borde por lado ----
export const LADOS_BORDE = ['borderTop', 'borderRight', 'borderBottom', 'borderLeft'];
const hay = (v) => v != null && String(v).trim() !== '' && !/^(0|none)\b/.test(String(v).trim());

/** Borde efectivo: { valor, lados: [arriba, derecha, abajo, izquierda] } (valor = el del primer lado que tenga). */
export function leerBordes(est) {
  const por = LADOS_BORDE.map((k) => (est?.[k] != null && String(est[k]).trim() !== '' ? est[k] : est?.border ?? ''));
  const lados = por.map(hay);
  return { valor: String(por.find((v, i) => lados[i]) ?? est?.border ?? ''), lados };
}

/** Qué escribir para ese valor en esos lados. Los 4 = el `border` de siempre. En móvil los lados apagados van explícitos
 *  ('none'): si no, se verían los de escritorio. '' = quitar la clave. */
export function valoresBordes(valor, lados, movil = false) {
  const v = String(valor ?? '').trim(), nada = Object.fromEntries(LADOS_BORDE.map((k) => [k, '']));
  if (!v) return { border: '', ...nada };
  if (lados.every(Boolean)) return { border: v, ...nada };
  if (!lados.some(Boolean)) return { border: movil ? 'none' : '', ...nada };
  return { border: '', ...Object.fromEntries(LADOS_BORDE.map((k, i) => [k, lados[i] ? v : movil ? 'none' : ''])) };
}
