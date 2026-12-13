import { walk } from './tree.js';

const COLORES = [
  'color', 'background', 'backgroundColor', 'backgroundImage',
  'border', 'borderColor', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft',
  'WebkitTextFillColor', 'WebkitTextStroke',
];
const HEX_EN_CSS = /#[\da-f]{6}(?![\w-])|#[\da-f]{3}(?![\w-])/gi;

export function hexColor(valor) {
  if (!/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(valor ?? '')) return null;
  const hex = valor.toLowerCase();
  return hex.length === 4 ? '#' + [...hex.slice(1)].map((c) => c + c).join('') : hex;
}

function recorrerColores(nodo, fn) {
  const recorrer = (objeto, claves) => {
    for (const clave of claves) {
      const valor = objeto?.[clave];
      // No se editan los fragmentos de las URLs ni valores con cadenas CSS.
      if (typeof valor === 'string' && !/url\s*\(|["']/i.test(valor)) fn(objeto, clave, valor);
    }
  };
  recorrer(nodo.styles.base, COLORES);
  recorrer(nodo.styles.mobile, COLORES);
  const anim = nodo.animation;
  recorrer(anim?.hover, ['color', 'textoColor']);
  recorrer(anim?.focus, ['color']);
  for (const estado of anim?.variants ?? []) recorrer(estado.props, ['color', 'bg', 'borderColor']);
}

/** Colores guardados, ordenados por número de usos. No lee colores de fotos ni inventa una paleta. */
export function paletaDePagina(pagina) {
  const usos = new Map();
  walk(pagina, (nodo) => recorrerColores(nodo, (_estilo, _clave, valor) => {
    for (const [texto] of valor.matchAll(HEX_EN_CSS)) {
      const color = hexColor(texto);
      usos.set(color, (usos.get(color) ?? 0) + 1);
    }
  }));
  return [...usos].sort((a, b) => b[1] - a[1]);
}

/** Aplica todos los reemplazos sobre el original, incluido cuando dos colores intercambian sus valores. */
export function aplicarEstilosPagina(pagina, colores, fuentes) {
  let cambios = 0;
  const reemplazos = new Map();
  for (const [origen, destino] of colores) {
    const de = hexColor(origen);
    const a = hexColor(destino);
    if (de && a && de !== a) reemplazos.set(de, a);
  }
  const poner = (estilo, clave, valor) => {
    if (estilo[clave] === valor) return;
    estilo[clave] = valor;
    cambios++;
  };
  walk(pagina, (nodo) => {
    if (reemplazos.size) recorrerColores(nodo, (estilo, clave, valor) => {
      poner(estilo, clave, valor.replace(HEX_EN_CSS, (hex) => reemplazos.get(hexColor(hex)) ?? hex));
    });
    const fuente = nodo.type === 'heading' ? fuentes.titulos
      : ['text', 'button'].includes(nodo.type) ? fuentes.texto : '';
    if (!fuente) return;
    poner(nodo.styles.base, 'fontFamily', fuente);
    if ('fontFamily' in nodo.styles.mobile) poner(nodo.styles.mobile, 'fontFamily', fuente);
  });
  return cambios;
}
