// MODO DEL EDITOR: "esencial" (lo curado: lo que m3nt41 marcó en docs/inventario-2.0-resultado.md) o "completo" (todo, como siempre).
// Solo decide qué se OFRECE en el inspector y en los menús. No toca la página: el JSON, el export y la Vista previa
// son iguales en los dos modos, y una página hecha en uno se abre igual en el otro.
//
// Regla de oro: NUNCA se esconde lo que está en uso. Si un elemento ya tiene algo que el Esencial no ofrece (un estado, un
// hover "Agrandar", una curva bezier, una sombra personalizada...), se sigue viendo para poder cambiarlo o quitarlo.
// Esconder no escribe nada (como "leer nunca escribe" del inspector).
//
// Preferencia recordada en localStorage (con try/catch). Sin preferencia: Esencial, salvo en navegadores automatizados
// (navigator.webdriver: los tests de Selenium y Playwright), que arrancan en Completo como el editor de siempre.
//
// Ojo con los nombres (m3nt41, 2026-12-04): los dos modos son GRATIS y viven en el repo público. "Pro" queda reservado
// para lo de pago (la IA integrada con créditos, servidor propio); no es un modo de este interruptor.

const CLAVE = 'editor-landings:modo';
export const MODOS = ['esencial', 'completo'];

function inicial() {
  try {
    const v = localStorage.getItem(CLAVE);
    if (MODOS.includes(v)) return v;
  } catch { /* sin localStorage: el de por defecto */ }
  return typeof navigator !== 'undefined' && navigator.webdriver ? 'completo' : 'esencial';
}

let modo = inicial();
const oyentes = new Set();

export const modoActual = () => modo;
export const esEsencial = () => modo === 'esencial';

export function ponerModo(valor) {
  if (!MODOS.includes(valor) || valor === modo) return;
  modo = valor;
  try { localStorage.setItem(CLAVE, valor); } catch { /* no se pudo recordar: vale en esta sesión */ }
  if (typeof document !== 'undefined') document.body.dataset.modo = modo;
  oyentes.forEach((f) => f(modo));
}

/** Avisa cuando cambia el modo. Devuelve la función para dejar de escuchar. */
export function alCambiarModo(f) { oyentes.add(f); return () => oyentes.delete(f); }

/** Pone `data-modo` en <body> (el CSS esconde los `.solo-completo` en Esencial). Llamar una vez al arrancar. */
export function pintarModo() { if (typeof document !== 'undefined') document.body.dataset.modo = modo; }

// ---- Lo que el Esencial NO ofrece (inventario 2.0) ----

/** Grupos de animación enteros que no se ofrecen en Esencial. */
const GRUPOS_FUERA = new Set([
  'variants', // pr-variants · Estados
  'scrolllink', // sc-ligado · Ligado al scroll
]);

/** Opciones de un select que no se ofrecen: { grupo: { campo: [valores] } }; '*' = en todos los grupos. */
const ENTRADAS_FUERA = ['zoom', 'blur', 'flip', 'rotate']; // ap-zoom, ap-blur, ap-flip, ap-rotate
const OPCIONES_FUERA = {
  '*': { ease: ['bezier', 'springreal'] }, // cu-bezier, cu-spring
  appear: { effect: ENTRADAS_FUERA },
  stagger: { effect: ENTRADAS_FUERA },
  text: { mode: ['chars'], effect: ['up', 'down', 'left', 'right', ...ENTRADAS_FUERA] }, // tx-letras; tx-efectos (en Esencial el texto solo se funde)
  hover: { effect: ['grow', 'shrink', 'tilt', 'glow', 'bright', 'bgrow'] }, // ho-grow … ho-bgrow
  drag: { effect: ['libre'] }, // arrastrar: en Esencial solo Imán
  mazo: { effect: ['abanico'] }, // mazo: en Esencial sin Abanico
  tresd: { effect: ['fija', 'scroll', 'entra'] }, // mv-3dotros: en Esencial solo "con el ratón"
};

/** Campos que no se ofrecen: { grupo: [claves] }; '*' = en todos. */
const CAMPOS_FUERA = {
  '*': ['duration', 'delay', 'distance', 'angle', 'bx1', 'by1', 'bx2', 'by2', 'stiffness', 'damping', 'mass'], // cu-tiempos, curvas a mano
  hover: ['textoFijo'], // ho-textofijo
  stagger: ['orden'], // cascada desde el lado: en Esencial siempre "en tren"
};

/** ¿Se esconde este grupo? (`enUso` = el nodo ya lo tiene puesto: entonces nunca) */
export const grupoOculto = (grupo, enUso) => esEsencial() && !enUso && GRUPOS_FUERA.has(grupo);

/** ¿Se esconde esta opción del select `campo` del grupo? La opción elegida ahora nunca se esconde. */
export function opcionOculta(grupo, campo, valor, actual) {
  if (!esEsencial() || String(valor) === String(actual ?? '')) return false;
  return !!(OPCIONES_FUERA['*'][campo]?.includes(valor) || OPCIONES_FUERA[grupo]?.[campo]?.includes(valor));
}

const CURVA_A_MANO = ['bx1', 'by1', 'bx2', 'by2', 'stiffness', 'damping', 'mass'];

/** ¿Se esconde el campo `campo` de un grupo de animación? `datos` = node.animation[grupo], `defectos` = sus valores por
 *  defecto. Se ve si está en uso: tiene un valor propio distinto del de por defecto, o (los números de la curva) si la
 *  curva elegida es bezier o spring real. */
export function campoOculto(grupo, campo, datos, defectos = {}) {
  if (!esEsencial()) return false;
  if (!(CAMPOS_FUERA['*'].includes(campo) || CAMPOS_FUERA[grupo]?.includes(campo))) return false;
  if (CURVA_A_MANO.includes(campo) && ['bezier', 'springreal'].includes(datos?.ease)) return false;
  const propio = datos && campo in datos && String(datos[campo]) !== String(defectos[campo] ?? '');
  return !propio;
}

/** Clase para lo que solo se ofrece en Completo y se esconde con CSS en Esencial ('' si está en uso: entonces se ve). */
export const claseCompleto = (enUso = false) => (enUso ? '' : 'solo-completo');
