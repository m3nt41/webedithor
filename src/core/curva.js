// TEXTO EN CÍRCULO (como el texto curvo alrededor del tarro en Agrumea): una frase corta en arco por la parte de
// arriba de una caja redonda (la del bloque Producto), centrada como un sello. Lógica pura, sin DOM.
//
// Es un ESTILO propio de la caja (`textoCurvo`, en CLAVES_PROPIAS de tree.js), no un nodo: se dibuja como una
// imagen SVG de fondo, encima del color de la caja. Así:
//   - no hace falta JS ni posiciones absolutas (es un fondo más, como fondoImagen);
//   - lo pintan la misma función para el lienzo y el export (fondoDeclaraciones, en tree.js);
//   - el texto NUNCA gira ni se mueve (regla del texto): es un dibujo quieto.
// Es decorativo: va en un fondo, así que no lo leen buscadores ni lectores de pantalla (lo importante va en el texto
// normal del bloque). Letra del sistema (una imagen SVG no puede usar las letras de la página).
//
// El arco va cerca del borde de la caja (radio 43,5 % del ancho): en el bloque Producto, entre la foto redonda
// (que deja un 13 % de margen) y el borde del círculo de color. (Se probó el anillo entero repetido: la unión
// final-principio nunca cuadraba sin medir con JS. En arco no hay unión.)

export const CURVA_MAX = 40; // caracteres de la frase (va en arco por arriba; más largo bajaría hasta los lados)

/** Frase limpia (una línea, sin controles ni < > &, recortada) o '' si no vale. */
export function limpiarCurvo(v) {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u001f\u007f-\u009f<>&"]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, CURVA_MAX);
}

/** Color seguro para el SVG: #rgb/#rrggbb/#rrggbbaa o rgb()/rgba() sencillos; si no, casi negro. */
function colorSeguro(c) {
  const s = String(c ?? '').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) || /^rgba?\(\s*[\d.\s,%]+\)$/.test(s) ? s : '#1f1a14';
}

/** data: URI del SVG con la frase dando la vuelta ('' si no hay frase). color = el de la caja (su `color`). */
export function svgCurvo(frase, color) {
  const t = limpiarCurvo(frase).toUpperCase();
  if (!t) return '';
  const R = 43.5, F = 4.2; // radio del arco y tamaño de letra (unidades del viewBox 0..100)
  // La frase va en ARCO por la parte de arriba, centrada (como un sello), sin repetirse: así no hay "unión" que cuadrar
  // (Firefox no estira un textPath con textLength y el largo real de las letras no se puede medir sin JS).
  // El camino empieza a la izquierda y pasa por arriba; startOffset 25 % = arriba del todo, y text-anchor lo centra.
  // Frases largas: un poco menos de aire entre letras para que no bajen demasiado por los lados.
  const espacio = t.length > 30 ? 0.5 : t.length > 20 ? 0.8 : 1.2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">`
    + `<defs><path id="c" d="M50,50 m-${R},0 a${R},${R} 0 1,1 ${2 * R},0 a${R},${R} 0 1,1 -${2 * R},0"/></defs>`
    + `<text font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-weight="700" font-size="${F}" letter-spacing="${espacio}" text-anchor="middle" fill="${colorSeguro(color)}">`
    + `<textPath href="#c" startOffset="25%">${t}</textPath></text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
