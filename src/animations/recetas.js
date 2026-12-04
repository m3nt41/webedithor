// RECETAS: animaciones de un clic (hoja de ruta, paso 2: galería de recetas en Esencial).
// Una receta NO es un tipo de animación nuevo: solo ESCRIBE grupos normales (Al aparecer, Cascada, Texto, hover…) con valores
// buenos. Por eso el motor, el export, el validador y el modo Completo no saben nada de ellas: en Completo se ven sus desplegables.
// Lógica pura (sin DOM): las tarjetas están en ui/recetas.js.
//
// Cada receta: { id, grupos (los que escribe), admite(n), leer(n) → ajustes actuales | null, poner(n, ajustes), ajustes(n, r) → campos }
//   - leer NUNCA escribe. Un valor que no es de los que ofrece la receta (una duración a mano…) se lee como '' ("Otra") y no se toca.
//   - poner muta el nodo (llamar dentro de mutate) y conserva lo que el usuario ya tuviera en el grupo (disparo, retraso…).
//   - quitar borra solo los grupos de la receta.

import { sinCaja } from './base.js';
import { efectosRecomendados } from './recomendados.js';

export const LADOS = ['left', 'right'];
const CAJAS = ['container', 'image', 'button', 'icon']; // lo que puede entrar desde el lado (el texto suelto no se mueve: CLAUDE.md)
const TEXTOS = ['heading', 'text'];

/** Velocidad → duración (s). Cada receta tiene las suyas: lo que es "normal" para un fundido es corto para un viaje largo. */
export const VELOCIDADES = { lenta: 1.6, normal: 1.2, rapida: 0.8 }; // Entra desde el lado
const VEL_FUNDIDO = { lenta: 1.2, normal: 0.8, rapida: 0.5 };
const VEL_CASCADA = { lenta: 1.1, normal: 0.7, rapida: 0.45 };
const VEL_TEXTO = { lenta: 1.1, normal: 0.7, rapida: 0.45 };
// Lo que se VE como velocidad del texto es la ola (el paso entre una línea/palabra y la siguiente), no solo lo que tarda
// cada pieza en fundirse: la velocidad cambia las dos cosas (antes solo la duración y no se notaba: m3nt41, 2026-12-04).
const PASO_TEXTO = { lineas: { lenta: 0.3, normal: 0.15, rapida: 0.07 }, palabras: { lenta: 0.12, normal: 0.06, rapida: 0.03 } };
const SEPARACION = { poca: 0.08, media: 0.12, mucha: 0.2 };

/** Nombre de la opción cuyo valor es `v` ('' si no es ninguna: "Otra", no se toca). */
const cual = (tabla, v) => Object.entries(tabla).find(([, x]) => x === v)?.[0] ?? '';
/** Opciones de un ajuste: [[valor, clave i18n]] */
const opciones = (tabla, prefijo) => Object.keys(tabla).map((k) => [k, `${prefijo}${k}`]);
const velocidad = (tabla) => ({ key: 'velocidad', label: 'receta.velocidad', options: opciones(tabla, 'receta.vel_') });
/** Quita de n.animation los grupos `ids` (null si no queda nada). */
function quitarGrupos(n, ids) {
  const anim = { ...(n.animation ?? {}) };
  for (const id of ids) delete anim[id];
  n.animation = Object.keys(anim).length ? anim : null;
}
const conGrupo = (n, id, g) => { n.animation = { ...(n.animation ?? {}), [id]: g }; };
/** Lo que se conserva de un grupo de entrada al ponerle una receta encima. */
const conserva = (prev) => ({ trigger: prev?.trigger ?? 'scroll', ...(prev?.delay ? { delay: prev.delay } : {}) });

// ---- 1 · Entra desde el lado (Todo su ancho + Deslizar; ver base.js y tren.js) ----
export const puedeSola = (n) => CAJAS.includes(n?.type);
export const puedeCascada = (n) => (n?.type === 'section' || n?.type === 'container') && (n.children?.length ?? 0) >= 2;
export const admiteLado = (n) => puedeSola(n) || puedeCascada(n);
/** Qué entra si aún no se eligió: en una caja con varias cajas o fotos dentro, sus tarjetas; si no, la caja entera. */
export function quePorDefecto(n) {
  if (!puedeSola(n)) return 'tarjetas';
  if (!puedeCascada(n)) return 'caja';
  return n.children.filter((h) => h.type === 'container' || h.type === 'image').length >= 2 ? 'tarjetas' : 'caja';
}
const GRUPO_QUE = { tarjetas: 'stagger', caja: 'appear' };
export function leerLado(n) {
  for (const que of ['tarjetas', 'caja']) {
    const g = n?.animation?.[GRUPO_QUE[que]];
    if (g?.recorrido === 'ancho' && g.ease === 'deslizar' && LADOS.includes(g.effect)) return { que, lado: g.effect, velocidad: cual(VELOCIDADES, g.duration) };
  }
  return null;
}
export function ponerLado(n, { que, lado = 'left', velocidad = 'normal' } = {}) {
  que = que === 'caja' && puedeSola(n) ? 'caja' : puedeCascada(n) ? 'tarjetas' : 'caja';
  const antes = leerLado(n);
  const grupo = GRUPO_QUE[que];
  const prev = n.animation?.[grupo] ?? {};
  const g = { effect: LADOS.includes(lado) ? lado : 'left', recorrido: 'ancho', ease: 'deslizar', duration: VELOCIDADES[velocidad] ?? prev.duration ?? VELOCIDADES.normal, ...conserva(prev) };
  if (que === 'tarjetas') { g.step = prev.step ?? 0.12; if (prev.orden) g.orden = prev.orden; }
  conGrupo(n, grupo, g);
  if (antes && antes.que !== que) quitarGrupos(n, [GRUPO_QUE[antes.que]]);
}
export function quitarLado(n) { const r = leerLado(n); if (r) quitarGrupos(n, [GRUPO_QUE[r.que]]); }

// ---- 2 · Aparece suave (Al aparecer: Fundido) — vale en todo, también títulos y párrafos ----
const admiteSuave = (n) => !!n && n.type !== 'page';
function leerSuave(n) {
  const g = n?.animation?.appear;
  return g?.effect === 'fade' ? { velocidad: cual(VEL_FUNDIDO, g.duration) } : null;
}
function ponerSuave(n, { velocidad = 'normal' } = {}) {
  const prev = n.animation?.appear ?? {};
  conGrupo(n, 'appear', { effect: 'fade', duration: VEL_FUNDIDO[velocidad] ?? prev.duration ?? VEL_FUNDIDO.normal, ease: 'suave', ...conserva(prev) });
}

// ---- 3 · Uno tras otro (Cascada con fundido) ----
function leerCascada(n) {
  const g = n?.animation?.stagger;
  return g?.effect === 'fade' ? { velocidad: cual(VEL_CASCADA, g.duration), separacion: cual(SEPARACION, g.step) } : null;
}
function ponerCascada(n, { velocidad = 'normal', separacion = 'media' } = {}) {
  const prev = n.animation?.stagger ?? {};
  conGrupo(n, 'stagger', {
    effect: 'fade', duration: VEL_CASCADA[velocidad] ?? prev.duration ?? VEL_CASCADA.normal, ease: 'suave',
    step: SEPARACION[separacion] ?? prev.step ?? SEPARACION.media, ...conserva(prev),
  });
}

// ---- 4 · Texto que aparece por líneas (o por palabras), solo con fundido ----
const PARTIR = { lineas: 'linesm', palabras: 'words' }; // linesm = las líneas como se ven en pantalla (se miden)
function leerTexto(n) {
  const g = n?.animation?.text;
  if (!g || g.effect !== 'fade') return null;
  const partir = cual(PARTIR, g.mode);
  return partir ? { partir, velocidad: cual(VEL_TEXTO, g.duration) } : null;
}
function ponerTexto(n, { partir = 'lineas', velocidad = 'normal' } = {}) {
  const prev = n.animation?.text ?? {};
  conGrupo(n, 'text', {
    mode: PARTIR[partir] ?? 'linesm', effect: 'fade', duration: VEL_TEXTO[velocidad] ?? prev.duration ?? VEL_TEXTO.normal, ease: 'suave',
    stagger: (PASO_TEXTO[partir] ?? PASO_TEXTO.lineas)[velocidad] ?? PASO_TEXTO.lineas.normal, ...conserva(prev),
  });
}

// ---- 5 · Botón con vida (al pasar, al presionar y foco de teclado: los "Recomendados") ----
// Estilo: "tinte" = lo recomendado (Tinte; sin caja, Subrayado) · "eleva" = sube un poco al pasar (solo con caja).
function leerBoton(n) {
  const a = n?.animation;
  if (!a?.hover || !a.press || !a.focus) return null;
  const rec = efectosRecomendados(n);
  if (a.focus.effect !== 'ring' || a.press.effect !== rec.press.effect) return null;
  if (a.hover.effect === rec.hover.effect) return { estilo: 'tinte' };
  if (a.hover.effect === 'lift' && !sinCaja(n)) return { estilo: 'eleva' };
  return null;
}
function ponerBoton(n, { estilo = 'tinte' } = {}) {
  const rec = efectosRecomendados(n);
  if (estilo === 'eleva' && !sinCaja(n)) rec.hover = { ...rec.hover, effect: 'lift', duration: 0.2 };
  n.animation = { ...(n.animation ?? {}), ...rec };
}

// ---- 6 · Tarjeta que se levanta (hover Elevar con sombra en tres planos) ----
const admiteTarjeta = (n) => n?.type === 'container' && !sinCaja(n);
const leerTarjeta = (n) => (n?.animation?.hover?.effect === 'lift' ? {} : null);
function ponerTarjeta(n) {
  const prev = n.animation?.hover ?? {};
  conGrupo(n, 'hover', { effect: 'lift', duration: prev.effect === 'lift' ? prev.duration ?? 0.25 : 0.25, ease: 'suave' });
}

/** Todas las recetas, en el orden en que salen. `ajustes` = los campos sencillos de debajo (claves i18n en label y opciones). */
export const RECETAS = [
  {
    id: 'suave', grupos: ['appear'], admite: admiteSuave, leer: leerSuave, poner: ponerSuave,
    porDefecto: () => ({ velocidad: 'normal' }),
    ajustes: () => [velocidad(VEL_FUNDIDO)],
  },
  {
    id: 'cascada', grupos: ['stagger'], admite: puedeCascada, leer: leerCascada, poner: ponerCascada,
    porDefecto: () => ({ velocidad: 'normal', separacion: 'media' }),
    ajustes: () => [velocidad(VEL_CASCADA), { key: 'separacion', label: 'receta.separacion', options: opciones(SEPARACION, 'receta.sep_') }],
  },
  {
    id: 'lado', grupos: ['appear', 'stagger'], admite: admiteLado, leer: leerLado, poner: ponerLado,
    porDefecto: (n) => ({ que: quePorDefecto(n), lado: 'left', velocidad: 'normal' }),
    quitar: quitarLado,
    ajustes: (n) => [
      { key: 'lado', label: 'receta.lado', options: [['left', 'receta.desdeIzquierda'], ['right', 'receta.desdeDerecha']] },
      velocidad(VELOCIDADES),
      ...(puedeSola(n) && puedeCascada(n) ? [{ key: 'que', label: 'receta.entra', options: [['caja', 'receta.entraCaja'], ['tarjetas', 'receta.entraTarjetas']] }] : []),
    ],
  },
  {
    id: 'texto', grupos: ['text'], admite: (n) => TEXTOS.includes(n?.type), leer: leerTexto, poner: ponerTexto,
    porDefecto: () => ({ partir: 'lineas', velocidad: 'normal' }),
    ajustes: () => [{ key: 'partir', label: 'receta.partir', options: [['lineas', 'receta.partir_lineas'], ['palabras', 'receta.partir_palabras']] }, velocidad(VEL_TEXTO)],
  },
  {
    id: 'boton', grupos: ['hover', 'press', 'focus'], admite: (n) => n?.type === 'button', leer: leerBoton, poner: ponerBoton,
    porDefecto: () => ({ estilo: 'tinte' }),
    ajustes: (n) => (sinCaja(n) ? [] : [{ key: 'estilo', label: 'receta.estilo', options: [['tinte', 'receta.estilo_tinte'], ['eleva', 'receta.estilo_eleva']] }]),
  },
  {
    id: 'tarjeta', grupos: ['hover'], admite: admiteTarjeta, leer: leerTarjeta, poner: ponerTarjeta,
    porDefecto: () => ({}),
    ajustes: () => [],
  },
];
export const receta = (id) => RECETAS.find((r) => r.id === id);

/** Recetas que se ofrecen para `n`. */
export const recetasDe = (n) => RECETAS.filter((r) => r.admite(n));

/** Quita una receta del nodo (solo sus grupos, y solo si está puesta). */
export function quitarReceta(n, r) {
  if (!r.leer(n)) return;
  if (r.quitar) r.quitar(n);
  else quitarGrupos(n, r.grupos);
}

/** ¿Poner `r` pisaría otra receta puesta en `n`? (comparten un grupo: Aparece suave y Entra desde el lado usan Al aparecer)
 *  Devuelve el id de la que se reemplaza, o null. */
export function reemplaza(n, r) {
  for (const otra of recetasDe(n)) {
    if (otra.id === r.id) continue;
    const puesta = otra.leer(n);
    if (!puesta) continue;
    const gruposOtra = otra.id === 'lado' ? [GRUPO_QUE[puesta.que]] : otra.grupos;
    const gruposR = r.id === 'lado' ? [GRUPO_QUE[r.porDefecto(n).que]] : r.grupos;
    if (gruposOtra.some((g) => gruposR.includes(g))) return otra.id;
  }
  return null;
}
