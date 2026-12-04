// ORDEN "EN TREN" de la cascada que entra desde la izquierda con "Todo su ancho" (2026-12-04, elegido por m3nt41 en
// docs/comparar-cascada-lado.html). Si en una fila sale primero la de la izquierda, la siguiente arranca más tarde, va más
// atrasada y se le echa encima (se pisan hasta 116 px). En tren, en cada fila sale primero la que va delante (la de la derecha).
// Para saber qué hijos comparten fila se leen las columnas de la caja (base y teléfono).

/** Igual que BREAKPOINT_MOVIL de export/exporter.js (no se importa de allí: el exportador importa las animaciones). */
export const MOVIL_MAX = 768;

/** Columnas de una caja según sus estilos: número, Infinity (todos en una fila) o null (no se sabe: auto-fit, flex que salta). */
export function columnas(est) {
  const disp = String(est?.display ?? '').trim();
  if (disp === 'grid') {
    const g = String(est.gridTemplateColumns ?? '').trim();
    if (!g || g === 'none') return 1;
    const rep = g.match(/^repeat\(\s*(\d+)\s*,/);
    if (rep) return +rep[1];
    if (/auto-(fit|fill)/.test(g)) return null;
    // contar las pistas de primer nivel (lo que hay entre paréntesis cuenta como una)
    let n = 0, prof = 0, enPista = false;
    for (const ch of g) {
      if (ch === '(') prof++;
      else if (ch === ')') prof--;
      if (prof === 0 && /\s/.test(ch)) enPista = false;
      else if (!enPista) { enPista = true; n++; }
    }
    return n || 1;
  }
  if (disp === 'flex' || disp === 'inline-flex') {
    const dir = String(est.flexDirection ?? 'row').trim();
    if (dir.startsWith('column')) return 1;
    return String(est.flexWrap ?? '').trim().startsWith('wrap') ? null : Infinity;
  }
  return 1; // bloque: uno debajo de otro
}

/** Columnas de la caja en escritorio y en el teléfono (el móvil hereda lo que no cambia). */
export const porColumnas = (nodo) => ({
  base: columnas(nodo.styles?.base),
  movil: columnas({ ...nodo.styles?.base, ...nodo.styles?.mobile }),
});

/** Turno del hijo k (0…) "en tren" con n columnas (null = no se sabe: se trata como una sola fila). */
export function trenFila(k, n, total) {
  const cols = n == null || n === Infinity ? total : n;
  const fila = Math.floor(k / cols);
  const enFila = Math.min(cols, total - fila * cols);
  return fila * cols + (enFila - 1 - (k % cols));
}
