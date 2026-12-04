// RECETAS: animaciones de un clic (hoja de ruta, paso 2: galería de recetas). La primera es "Entra desde el lado".
// Una receta NO es un tipo de animación nuevo: solo ESCRIBE grupos normales (Al aparecer o Cascada) con valores buenos.
// Por eso el motor, el export, el validador y el modo Completo no saben nada de ellas: en Completo se ven sus desplegables.
// Lógica pura (sin DOM): la tarjeta está en ui/recetas.js.

/** Velocidad → duración en segundos (el movimiento usa 0,9 de ella con la curva Deslizar; ver base.js). */
export const VELOCIDADES = { lenta: 1.6, normal: 1.2, rapida: 0.8 };
export const LADOS = ['left', 'right'];

const CAJAS = ['container', 'image', 'button', 'icon']; // lo que puede entrar solo (el texto suelto no se mueve: CLAUDE.md)

/** ¿La caja entera puede entrar desde el lado? (las secciones no: ocupan todo el ancho) */
export const puedeSola = (n) => CAJAS.includes(n?.type);
/** ¿Puede entrar por tarjetas, una tras otra? (Cascada: hace falta más de un hijo) */
export const puedeCascada = (n) => (n?.type === 'section' || n?.type === 'container') && (n.children?.length ?? 0) >= 2;
/** ¿Se ofrece la receta en este nodo? */
export const admiteLado = (n) => puedeSola(n) || puedeCascada(n);

/** Qué entra si aún no se eligió: en una caja con varias cajas o fotos dentro, sus tarjetas; si no, la caja entera. */
export function quePorDefecto(n) {
  if (!puedeSola(n)) return 'tarjetas';
  if (!puedeCascada(n)) return 'caja';
  return n.children.filter((h) => h.type === 'container' || h.type === 'image').length >= 2 ? 'tarjetas' : 'caja';
}

const GRUPO = { tarjetas: 'stagger', caja: 'appear' };

/** Lee (NUNCA escribe) si el nodo lleva la receta puesta: { que, lado, velocidad } o null.
 *  velocidad '' = una duración escrita a mano (se marca "Otro" y no se toca). */
export function leerLado(n) {
  for (const que of ['tarjetas', 'caja']) {
    const g = n?.animation?.[GRUPO[que]];
    if (g?.recorrido === 'ancho' && g.ease === 'deslizar' && LADOS.includes(g.effect)) {
      const velocidad = Object.entries(VELOCIDADES).find(([, d]) => d === g.duration)?.[0] ?? '';
      return { que, lado: g.effect, velocidad };
    }
  }
  return null;
}

/** Pone la receta en `n` (lo muta: llamar dentro de mutate). Cambiar "qué entra" quita la otra versión.
 *  Conserva lo que el usuario ya hubiera elegido en el grupo: disparo, retraso, paso de la cascada y orden. */
export function ponerLado(n, { que, lado = 'left', velocidad = 'normal' } = {}) {
  que = que === 'caja' && puedeSola(n) ? 'caja' : puedeCascada(n) ? 'tarjetas' : 'caja';
  const antes = leerLado(n);
  const grupo = GRUPO[que];
  const prev = n.animation?.[grupo] ?? {};
  const g = {
    effect: LADOS.includes(lado) ? lado : 'left',
    recorrido: 'ancho',
    ease: 'deslizar',
    duration: VELOCIDADES[velocidad] ?? prev.duration ?? VELOCIDADES.normal, // velocidad '' ("Otro"): la suya
    trigger: prev.trigger ?? 'scroll',
  };
  if (prev.delay) g.delay = prev.delay;
  if (que === 'tarjetas') {
    g.step = prev.step ?? 0.12;
    if (prev.orden) g.orden = prev.orden;
  }
  const anim = { ...(n.animation ?? {}), [grupo]: g };
  if (antes && antes.que !== que) delete anim[GRUPO[antes.que]];
  n.animation = anim;
}

/** Quita la receta (solo el grupo que ella puso). */
export function quitarLado(n) {
  const r = leerLado(n);
  if (!r) return;
  const anim = { ...n.animation };
  delete anim[GRUPO[r.que]];
  n.animation = Object.keys(anim).length ? anim : null;
}
