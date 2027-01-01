export const LADOS = ['Top', 'Right', 'Bottom', 'Left'];
/** Claves por lado de "padding" o "margin": paddingTop, paddingRight... */
export const largas = (prop) => LADOS.map((l) => prop + l);

const ladosPadding = largas('padding');

/** La regla móvil va después de la base. Un padding reinicia los cuatro lados y solo
 * sobreviven los lados declarados después, en esa regla o en una posterior. */
export function estilosDeVista({ base, mobile = {} }, movil) {
  const est = movil ? { ...base, ...mobile } : base;
  if (est.padding == null || !ladosPadding.some(k => k in est)) return est;

  // Sobrescribir una clave con spread conserva su posición original. Reinsertar los
  // lados efectivos tras el atajo mantiene el mismo orden al escribir estilos inline.
  const resultado = movil ? est : { ...est };
  const regla = movil && mobile.padding != null ? mobile : base;
  const claves = Object.keys(regla);
  const atajo = claves.indexOf('padding');
  for (const lado of ladosPadding) {
    delete resultado[lado];
    if (movil && mobile.padding == null && lado in mobile) resultado[lado] = mobile[lado];
    else if (claves.indexOf(lado) > atajo) resultado[lado] = regla[lado];
  }
  return resultado;
}

/** Parte "10px calc(1px + 2px) auto" en tokens sin romper los paréntesis. */
export function partes(valor) {
  const out = []; let actual = ''; let prof = 0;
  for (const c of String(valor ?? '').trim()) {
    if (c === '(') prof++;
    if (c === ')') prof = Math.max(0, prof - 1);
    if (/\s/.test(c) && prof === 0) { if (actual) out.push(actual); actual = ''; } else actual += c;
  }
  if (actual) out.push(actual);
  return out;
}

/** Atajo CSS de 1 a 4 partes -> [arriba, derecha, abajo, izquierda]; null si no tiene 1-4 partes. */
export function expandir(valor) {
  const p = partes(valor);
  if (p.length < 1 || p.length > 4) return null;
  const [a, b = a, c = a, d = b] = p;
  return [a, b, c, d];
}

/** Tokens efectivos [t, r, b, l] de `prop` ("padding"|"margin") en unos estilos ya fusionados (base + móvil).
 *  Atajo primero y encima lo que tenga cada lado suelto (paddingTop...). Un lado sin valor = null. */
export function tokensEfectivos(est, prop) {
  const t = (est?.[prop] != null && String(est[prop]).trim() !== '' ? expandir(est[prop]) : null) ?? [null, null, null, null];
  return t.map((v, i) => {
    const l = est?.[prop + LADOS[i]];
    return l != null && String(l).trim() !== '' ? String(l).trim() : v;
  });
}
