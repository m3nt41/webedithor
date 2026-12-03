// MOTOR DE VIAJE (Etapa 8, layout animations): cuando los hijos de una caja cambian de sitio o de tamaño, viajan suave
// en vez de saltar. Es la técnica FLIP: se mide dónde está cada hijo (First), se hace el cambio (Last), y cada uno
// arranca dibujado donde estaba (Invert) y se anima hasta su sitio nuevo (Play). Propio, sin librerías (Motion pesaría ~35 KB).
//
// Lo usan las funciones de layout (hoy: Galería con filtro). Cada una decide QUÉ cambia (cambio()); el motor solo lo hace suave:
//   - los que siguen visibles viajan (translate + scale) desde donde estaban;
//   - los que aparecen se funden (y crecen un poco si entra = 'zoom');
//   - los que desaparecen se quedan un momento en su sitio, fuera del flujo, fundiéndose;
//   - la caja cambia de alto suave, así lo de debajo tampoco salta.
// Se puede interrumpir: si llega otro cambio a medias, cada hijo sale desde donde se le ve en ese instante.
// Con "reducir movimiento" el cambio es de golpe.
//
// La función se copia (toString) al .html exportado: NO puede usar nada de fuera.

export function viaje(caja, cambio, op) {
  const hijos = () => [...caja.children].filter((el) => !(op.salvo && el.matches(op.salvo)));
  const oculto = (el) => getComputedStyle(el).display === 'none';
  /** Quita lo que el motor le puso a un hijo (animaciones y el "me estoy yendo"). */
  const soltar = (el) => {
    (el.vjAn || []).forEach((a) => a.cancel());
    el.vjAn = null;
    if (el.vjCss != null) { el.style.cssText = el.vjCss; el.vjCss = null; }
  };
  const anima = (el, kf, o) => {
    const a = el.animate(kf, o);
    (el.vjAn || (el.vjAn = [])).push(a);
    return a;
  };
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || !op.ms) {
    hijos().forEach(soltar);
    if (caja.vjH) { caja.vjH.cancel(); caja.vjH = null; }
    cambio();
    return;
  }

  // ---- First: dónde se ve cada uno AHORA (a medio viaje incluido: getBoundingClientRect cuenta las animaciones) ----
  const c0 = caja.getBoundingClientRect();
  const antes = new Map();
  hijos().forEach((el) => {
    if (oculto(el)) return;
    const cs = getComputedStyle(el);
    antes.set(el, { r: el.getBoundingClientRect(), o: +cs.opacity, d: cs.display });
  });
  const mbAhora = parseFloat(getComputedStyle(caja).marginBottom) || 0; // con el margen animado de un viaje a medias
  hijos().forEach(soltar);
  if (caja.vjH) { caja.vjH.cancel(); caja.vjH = null; }
  const mb = parseFloat(getComputedStyle(caja).marginBottom) || 0;

  // ---- El cambio de verdad ----
  cambio();

  // ---- Last + Invert + Play ----
  if (getComputedStyle(caja).position === 'static') caja.style.position = 'relative'; // para colocar a los que se van
  const bordeX = c0.left + caja.clientLeft, bordeY = c0.top + caja.clientTop;
  const salen = [], quedan = [], entran = [];
  hijos().forEach((el) => {
    const a = antes.get(el), ve = !oculto(el);
    if (a && ve) quedan.push(el); else if (a) salen.push(el); else if (ve) entran.push(el);
  });
  // Los que se van: fuera del flujo (absolute), en el sitio exacto donde se les veía, mientras se funden
  salen.forEach((el) => {
    const { r, d } = antes.get(el);
    el.vjCss = el.style.cssText;
    const s = el.style;
    s.setProperty('display', d, 'important'); // gana a la clase que lo oculta
    Object.assign(s, { position: 'absolute', left: r.left - bordeX + 'px', top: r.top - bordeY + 'px', width: r.width + 'px', height: r.height + 'px', margin: '0', pointerEvents: 'none' });
  });
  const ms = op.ms, curva = op.curva || 'cubic-bezier(.22,1,.36,1)', zoom = op.entra === 'zoom';
  quedan.forEach((el) => {
    const { r: r0, o } = antes.get(el), r1 = el.getBoundingClientRect();
    if (!r1.width || !r1.height) return;
    // translate mueve el centro; scale (alrededor del centro) recupera el tamaño de antes
    const dx = r0.left + r0.width / 2 - (r1.left + r1.width / 2), dy = r0.top + r0.height / 2 - (r1.top + r1.height / 2);
    const sx = r0.width / r1.width, sy = r0.height / r1.height, oFin = +getComputedStyle(el).opacity;
    const mueve = Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5 || Math.abs(sx - 1) > 0.01 || Math.abs(sy - 1) > 0.01;
    if (mueve) anima(el, [{ translate: dx + 'px ' + dy + 'px', scale: sx + ' ' + sy }, { translate: '0px 0px', scale: '1 1' }], { duration: ms, easing: curva });
    if (Math.abs(o - oFin) > 0.01) anima(el, [{ opacity: o }, { opacity: oFin }], { duration: ms * 0.6, easing: 'ease-out' }); // volvía a entrar a medias
  });
  entran.forEach((el) => {
    const oFin = +getComputedStyle(el).opacity;
    anima(el, zoom ? [{ opacity: 0, scale: 0.85 }, { opacity: oFin, scale: 1 }] : [{ opacity: 0 }, { opacity: oFin }],
      { duration: ms * 0.8, delay: ms * 0.2, easing: zoom ? curva : 'ease-out', fill: 'backwards' });
  });
  salen.forEach((el) => {
    const { o } = antes.get(el);
    const a = anima(el, zoom ? [{ opacity: o, scale: 1 }, { opacity: 0, scale: 0.85 }] : [{ opacity: o }, { opacity: 0 }],
      { duration: ms * 0.4, easing: 'ease-out', fill: 'forwards' }); // rápido: que no pise lo de debajo cuando sube
    a.onfinish = () => { if (el.vjCss != null) soltar(el); };
  });
  // La caja cambia de alto suave: lo que hay debajo baja o sube sin saltar. Se anima un margin-bottom de más (o de menos)
  // y no el height: en una cuadrícula, un height mayor que el contenido estiraría las filas mientras dura.
  const h0 = c0.height + mbAhora - mb, h1 = caja.getBoundingClientRect().height;
  if (Math.abs(h0 - h1) > 1) {
    // al encoger espera a que los que se van estén casi fundidos; si no, lo de debajo sube por encima de ellos
    const encoge = h1 < h0;
    caja.vjH = caja.animate([{ marginBottom: mb + h0 - h1 + 'px' }, { marginBottom: mb + 'px' }],
      { duration: ms, delay: encoge ? ms * 0.3 : 0, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'backwards' });
    caja.vjH.onfinish = () => { caja.vjH = null; };
  }
}
