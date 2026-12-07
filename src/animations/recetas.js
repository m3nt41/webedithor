// RECETAS: animaciones de un clic (hoja de ruta, paso 2: galería de recetas en Esencial).
// Una receta NO es un tipo de animación nuevo: solo ESCRIBE grupos normales (Al aparecer, Cascada, Texto, hover…) con valores
// buenos. Por eso el motor, el export, el validador y el modo Completo no saben nada de ellas: en Completo se ven sus desplegables.
// Lógica pura (sin DOM): las tarjetas están en ui/recetas.js.
//
// Cada receta: { id, grupos (los que escribe), admite(n), leer(n) → ajustes actuales | null, poner(n, ajustes), ajustes(n, r) → campos }
//   - leer NUNCA escribe. Un valor que no es de los que ofrece la receta (una duración a mano…) se lee como '' ("Otra") y no se toca.
//   - poner muta el nodo (llamar dentro de mutate) y conserva lo que el usuario ya tuviera en el grupo (disparo, retraso…).
//   - quitar borra solo los grupos de la receta.
//
// Tiempos (m3nt41, 2026-12-04): la velocidad es de lo que más se toca, así que se afina en la propia receta: Lenta / Normal /
// Rápida o "Exacta" (segundos a mano). Las entradas llevan además "Empieza después" (Enseguida / Un poco / Más / Exacta), para
// las secuencias del hero (título, luego subtítulo, luego botón). Un tiempo que no es de la lista se lee como "Exacta" con sus
// segundos: se ve y se cambia aquí mismo. Lo que casi nadie toca (curva, distancia, disparo) queda en Completo.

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
const RETRASOS = { nada: 0, poco: 0.2, mas: 0.4 }; // Empieza después
export const EXACTA = 'exacta';
const LIMITES = { segundos: [0.1, 5], retrasoSeg: [0, 5] };
const limitar = (k, v) => Math.round(Math.min(LIMITES[k][1], Math.max(LIMITES[k][0], Number(v))) * 100) / 100;

/** Lee un tiempo: { [clave]: nombre de la lista o 'exacta', [claveSeg]: los segundos de verdad }. Nunca escribe. */
function leerTiempo(tabla, v, clave, claveSeg) {
  if (typeof v !== 'number') return {};
  return { [clave]: cual(tabla, v) || EXACTA, [claveSeg]: v };
}
/** Segundos a escribir: 'exacta' → los tecleados; un nombre → su valor; si no, lo que ya había (o `def`). */
function segun(tabla, nombre, seg, prev, def, claveSeg) {
  if (nombre === EXACTA && seg != null && seg !== '' && !Number.isNaN(Number(seg))) return limitar(claveSeg, seg);
  return tabla[nombre] ?? prev ?? def;
}
const tiempoVel = (tabla, g) => leerTiempo(tabla, g.duration, 'velocidad', 'segundos');
const tiempoRet = (g) => leerTiempo(RETRASOS, g.delay ?? 0, 'retraso', 'retrasoSeg');
const durDe = (tabla, a, prev) => segun(tabla, a.velocidad, a.segundos, prev.duration, tabla.normal, 'segundos');
/** Retraso a escribir: sin elegir (`retraso` undefined) se conserva el que hubiera. */
function retDe(a, prev) {
  const d = a.retraso === undefined ? prev.delay ?? 0 : segun(RETRASOS, a.retraso, a.retrasoSeg, prev.delay, 0, 'retrasoSeg');
  return d > 0 ? { delay: d } : {};
}

/** Nombre de la opción cuyo valor es `v` ('' si no es ninguna: "Otra", no se toca). */
const cual = (tabla, v) => Object.entries(tabla).find(([, x]) => x === v)?.[0] ?? '';
/** Opciones de un ajuste: [[valor, clave i18n]] */
const opciones = (tabla, prefijo, conSeg = false) => Object.keys(tabla).map((k) => (conSeg ? [k, `${prefijo}${k}`, tabla[k]] : [k, `${prefijo}${k}`]));
// `exacta` = la opción "Exacta…" despliega un campo de segundos (clave, mín, máx); el tercer valor de cada opción son sus segundos
const velocidad = (tabla) => ({ key: 'velocidad', label: 'receta.velocidad', options: opciones(tabla, 'receta.vel_', true), exacta: { key: 'segundos', min: LIMITES.segundos[0], max: LIMITES.segundos[1] } });
const retraso = { key: 'retraso', label: 'receta.retraso', options: opciones(RETRASOS, 'receta.ret_', true), exacta: { key: 'retrasoSeg', min: LIMITES.retrasoSeg[0], max: LIMITES.retrasoSeg[1] } };
/** Quita de n.animation los grupos `ids` (null si no queda nada). */
function quitarGrupos(n, ids) {
  const anim = { ...(n.animation ?? {}) };
  for (const id of ids) delete anim[id];
  n.animation = Object.keys(anim).length ? anim : null;
}
const conGrupo = (n, id, g) => { n.animation = { ...(n.animation ?? {}), [id]: g }; };
/** Lo que se conserva de un grupo de entrada al ponerle una receta encima. */
const conserva = (prev) => ({ trigger: prev?.trigger ?? 'scroll' });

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
    if (g?.recorrido === 'ancho' && g.ease === 'deslizar' && LADOS.includes(g.effect)) return { que, lado: g.effect, ...tiempoVel(VELOCIDADES, g), ...tiempoRet(g) };
  }
  return null;
}
export function ponerLado(n, { que, lado = 'left', ...a } = {}) {
  que = que === 'caja' && puedeSola(n) ? 'caja' : puedeCascada(n) ? 'tarjetas' : 'caja';
  const antes = leerLado(n);
  const grupo = GRUPO_QUE[que];
  const prev = n.animation?.[grupo] ?? {};
  const g = { effect: LADOS.includes(lado) ? lado : 'left', recorrido: 'ancho', ease: 'deslizar', duration: durDe(VELOCIDADES, a, prev), ...conserva(prev), ...retDe(a, prev) };
  if (que === 'tarjetas') { g.step = prev.step ?? 0.12; if (prev.orden) g.orden = prev.orden; }
  conGrupo(n, grupo, g);
  if (antes && antes.que !== que) quitarGrupos(n, [GRUPO_QUE[antes.que]]);
}
export function quitarLado(n) { const r = leerLado(n); if (r) quitarGrupos(n, [GRUPO_QUE[r.que]]); }

// ---- 2 · Aparece suave (Al aparecer: Fundido) — vale en todo, también títulos y párrafos ----
const admiteSuave = (n) => !!n && n.type !== 'page';
function leerSuave(n) {
  const g = n?.animation?.appear;
  return g?.effect === 'fade' ? { ...tiempoVel(VEL_FUNDIDO, g), ...tiempoRet(g) } : null;
}
function ponerSuave(n, a = {}) {
  const prev = n.animation?.appear ?? {};
  conGrupo(n, 'appear', { effect: 'fade', duration: durDe(VEL_FUNDIDO, a, prev), ease: 'suave', ...conserva(prev), ...retDe(a, prev) });
}

// ---- 3 · Uno tras otro (Cascada con fundido) ----
function leerCascada(n) {
  const g = n?.animation?.stagger;
  return g?.effect === 'fade' ? { ...tiempoVel(VEL_CASCADA, g), separacion: cual(SEPARACION, g.step), ...tiempoRet(g) } : null;
}
function ponerCascada(n, { separacion = 'media', ...a } = {}) {
  const prev = n.animation?.stagger ?? {};
  conGrupo(n, 'stagger', {
    effect: 'fade', duration: durDe(VEL_CASCADA, a, prev), ease: 'suave',
    step: SEPARACION[separacion] ?? prev.step ?? SEPARACION.media, ...conserva(prev), ...retDe(a, prev),
  });
}

// ---- 4 · Texto que aparece por líneas (o por palabras), solo con fundido ----
const PARTIR = { lineas: 'linesm', palabras: 'words' }; // linesm = las líneas como se ven en pantalla (se miden)
function leerTexto(n) {
  const g = n?.animation?.text;
  if (!g || g.effect !== 'fade') return null;
  const partir = cual(PARTIR, g.mode);
  return partir ? { partir, ...tiempoVel(VEL_TEXTO, g), ...tiempoRet(g) } : null;
}
function ponerTexto(n, { partir = 'lineas', ...a } = {}) {
  const prev = n.animation?.text ?? {};
  const pasos = PASO_TEXTO[partir] ?? PASO_TEXTO.lineas;
  const duration = durDe(VEL_TEXTO, a, prev);
  // la ola va con la velocidad: la de la lista, o (Exacta) proporcional a los segundos elegidos
  const stagger = pasos[a.velocidad] ?? Math.round(pasos.normal * (duration / VEL_TEXTO.normal) * 1000) / 1000;
  conGrupo(n, 'text', { mode: PARTIR[partir] ?? 'linesm', effect: 'fade', duration, ease: 'suave', stagger, ...conserva(prev), ...retDe(a, prev) });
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
    ajustes: () => [velocidad(VEL_FUNDIDO), retraso],
  },
  {
    id: 'cascada', grupos: ['stagger'], admite: puedeCascada, leer: leerCascada, poner: ponerCascada,
    porDefecto: () => ({ velocidad: 'normal', separacion: 'media' }),
    ajustes: () => [velocidad(VEL_CASCADA), { key: 'separacion', label: 'receta.separacion', options: opciones(SEPARACION, 'receta.sep_') }, retraso],
  },
  {
    id: 'lado', grupos: ['appear', 'stagger'], admite: admiteLado, leer: leerLado, poner: ponerLado,
    porDefecto: (n) => ({ que: quePorDefecto(n), lado: 'left', velocidad: 'normal' }),
    quitar: quitarLado,
    ajustes: (n) => [
      { key: 'lado', label: 'receta.lado', options: [['left', 'receta.desdeIzquierda'], ['right', 'receta.desdeDerecha']] },
      velocidad(VELOCIDADES),
      ...(puedeSola(n) && puedeCascada(n) ? [{ key: 'que', label: 'receta.entra', options: [['caja', 'receta.entraCaja'], ['tarjetas', 'receta.entraTarjetas']] }] : []),
      retraso,
    ],
  },
  {
    id: 'texto', grupos: ['text'], admite: (n) => TEXTOS.includes(n?.type), leer: leerTexto, poner: ponerTexto,
    porDefecto: () => ({ partir: 'lineas', velocidad: 'normal' }),
    ajustes: () => [{ key: 'partir', label: 'receta.partir', options: [['lineas', 'receta.partir_lineas'], ['palabras', 'receta.partir_palabras']] }, velocidad(VEL_TEXTO), retraso],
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
    const gruposOtra = gruposPuestos(n, otra, puesta);
    const gruposR = r.id === 'lado' ? [GRUPO_QUE[r.porDefecto(n).que]] : r.grupos;
    if (gruposOtra.some((g) => gruposR.includes(g))) return otra.id;
  }
  return null;
}

/** Grupos que escribe una receta puesta (Entra desde el lado: solo el de lo que entra). */
const gruposPuestos = (n, r, puesta) => (r.id === 'lado' ? [GRUPO_QUE[puesta.que]] : r.grupos);

// ---- Mandos sencillos de tiempo en TODA tarjeta de animación (pestaña Animación, m3nt41 2026-12-07) ----
// Los de las recetas (Velocidad, Empieza después, Separación) pasan a ser los mandos principales de cualquier efecto con
// duración; los segundos exactos quedan en «Ajustes finos» (core/orden.js). Escriben los MISMOS campos de siempre
// (duration, delay, step): el JSON y el export no cambian.

/** Velocidades de los grupos que no tienen receta (sus "normal" = su duración por defecto). */
const VEL_GRUPO = {
  hover: { lenta: 0.4, normal: 0.2, rapida: 0.12 },
  press: { lenta: 0.2, normal: 0.12, rapida: 0.08 },
  focus: { lenta: 0.3, normal: 0.2, rapida: 0.12 },
};
/** Valores que también se leen como uno de la lista: 0,25 s es lo que ponen Relleno, Fondo que crece y Tarjeta que se levanta. */
const IGUAL = { hover: { 0.25: 'normal' } };

/** Tabla de velocidades del grupo (con sus datos: una entrada de todo su ancho usa la de "Entra desde el lado"), o null. */
export function tablaVelocidad(gid, datos) {
  if ((gid === 'appear' || gid === 'stagger') && datos?.recorrido === 'ancho') return VELOCIDADES;
  return { appear: VEL_FUNDIDO, stagger: VEL_CASCADA, text: VEL_TEXTO }[gid] ?? VEL_GRUPO[gid] ?? null;
}

/** Los tres mandos: qué campo escriben, sus textos y su tabla de valores. */
export const TIEMPOS = {
  velocidad: { clave: 'duration', label: 'receta.velocidad', prefijo: 'receta.vel_', tabla: tablaVelocidad },
  retraso: { clave: 'delay', label: 'receta.retraso', prefijo: 'receta.ret_', tabla: () => RETRASOS },
  separacion: { clave: 'step', label: 'receta.separacion', prefijo: 'receta.sep_', tabla: () => SEPARACION },
};

/** Qué mandos de tiempo lleva la tarjeta del grupo `g` (GRUPOS_ANIM) con estos datos: los de los campos que el grupo enseña
 *  ahora mismo (la duración no se enseña con un muelle de verdad: su tiempo es el que tarda en asentarse). */
export function tiemposDe(g, datos, nodo) {
  if (!datos) return [];
  const ve = (k) => g.campos.some((f) => f.key === k && (!f.cuando || f.cuando(datos, datos.effect, nodo)));
  return Object.keys(TIEMPOS).filter((que) => ve(TIEMPOS[que].clave) && TIEMPOS[que].tabla(g.id, datos));
}

/** Nombre del valor actual ('lenta', 'poco'…) o '' si es un valor a mano ("Otro": se ve en Ajustes finos). Nunca escribe. */
export function leerTiempoGrupo(gid, que, datos, defectos = {}) {
  const T = TIEMPOS[que];
  const v = Number(datos?.[T.clave] ?? defectos[T.clave] ?? 0);
  const tabla = T.tabla(gid, datos) ?? {};
  const nombre = Object.entries(tabla).find(([, x]) => Math.abs(x - v) < 1e-6)?.[0];
  return nombre ?? (que === 'velocidad' ? IGUAL[gid]?.[v] ?? '' : '');
}

/** Pone un tiempo con nombre en el grupo `gid` del nodo (llamar dentro de mutate). El texto por líneas o palabras cambia
 *  también su ola, como la receta. Empieza después "Enseguida" borra el retraso (no deja delay: 0 en el JSON). */
export function ponerTiempoGrupo(n, gid, que, nombre) {
  const g = n.animation?.[gid];
  const T = TIEMPOS[que];
  const tabla = T?.tabla(gid, g);
  if (!g || !tabla || !(nombre in tabla)) return;
  if (que === 'retraso' && tabla[nombre] === 0) delete g.delay;
  else g[T.clave] = tabla[nombre];
  if (que === 'velocidad' && gid === 'text') {
    const pasos = PASO_TEXTO[g.mode === 'words' ? 'palabras' : 'lineas'];
    if (['linesm', 'lines', 'words'].includes(g.mode)) g.stagger = pasos[nombre];
  }
}

