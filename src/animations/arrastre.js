// MOTOR DE ARRASTRE (Etapa 8, tanda 1): el script que viaja en el .html si algún elemento usa "Arrastrar".
// Propio y sin librerías (~3 KB). Se probó con Motion (docs/prueba-arrastrar.html, 33 KB): su rebote atraviesa el borde y el
// choque había que hacerlo a mano, así que Motion solo aportaba el gesto. Los valores y fórmulas son los de esa prueba aprobada.
//
// Mueve con la propiedad `translate` (inline): se suma al `transform` de hover y presionar en vez de pisarlo.
// En reposo queda en píxeles enteros y sin will-change (letras nítidas). Sin JS no pasa nada: cada cosa está en su sitio.
//
// ===== DÓNDE SE CAMBIAN LOS VALORES =====
// Solo en el objeto ARRASTRE. El exportador lo copia tal cual al .html.
export const ARRASTRE = {
  choque: { suave: 0.25, medio: 0.55, mucho: 0.85 },               // libre: cuánto conserva al chocar con el borde
  muelle: { suave: [300, 40], medio: [500, 20], mucho: [700, 11] }, // imán: [fuerza, freno]
  resbala: { nada: [0, 1], poco: [0.35, 150], medio: [0.8, 250], mucho: [1.1, 450] }, // libre: [cuánto, cuánto dura en ms]
  elastico: 0.2,   // libre: cuánto se estira al tirar más allá del borde
  umbral: 4,       // px antes de considerarlo arrastre (menos = es un clic)
  volando: 80,     // px/s: por encima, pulsarlo es cogerlo en el aire (no un clic)
  areaMovil: 0.25, // móvil automático: se apaga si ocupa más de esta parte de la pantalla (no dejaría bajar la página)
};

// Esta función se copia (toString) al .html exportado: NO puede usar nada de fuera. cfg = ARRASTRE.
// Cada elemento lleva data-dg="modo|rebote|resbala|limite|movil".
export function arrastre(cfg) {
  const quieto = matchMedia('(prefers-reduced-motion:reduce)');
  const acotar = (v, a, b) => Math.max(a, Math.min(b, v));
  // Resbala en línea recta como si no hubiera paredes y "dobla" el camino en cada una
  const doblar = (u, a, b, e) => {
    for (let i = 0; i < 12; i++) { if (u > b) u = b - (u - b) * e; else if (u < a) u = a + (a - u) * e; else break; }
    return acotar(u, a, b);
  };
  // Lo último que se coge queda ENCIMA (si no, al caer detrás de un texto ya no se podría volver a coger). Como mucho 40, para no
  // tapar una barra fija (50); al llegar, todas bajan a 1 y se vuelve a contar.
  const piezas = document.querySelectorAll('[data-dg]');
  let cima = 1;
  const sube = (el, propio) => {
    if (cima >= 40) { cima = 1; piezas.forEach((p) => { if (p.style.zIndex) p.style.zIndex = 1; }); }
    el.style.zIndex = Math.max(propio, ++cima);
  };
  piezas.forEach((el) => {
    if (el.closest('[inert]') || el.parentElement.hasAttribute('data-mz')) return; // copias de la marquesina y cartas de un mazo
    const [modo, rebote, resbala, limite, movil] = el.dataset.dg.split('|');
    let x = 0, y = 0, g = null, cuadro = 0, rapidez = 0, conDedo = true;
    const pinta = () => { el.style.translate = x || y ? x + 'px ' + y + 'px' : ''; };
    const reposo = () => { x = Math.round(x); y = Math.round(y); pinta(); el.style.willChange = el.style.transition = ''; if (!x && !y && !g) el.style.zIndex = ''; }; // en su sitio: su capa de siempre
    const frena = () => { cancelAnimationFrame(cuadro); cuadro = 0; };
    const dedo = () => { // ¿se puede arrastrar con el dedo? Si no, el dedo sigue bajando la página
      const r = el.getBoundingClientRect();
      conDedo = movil === 'si' || (movil !== 'no' && r.width * r.height < innerWidth * innerHeight * cfg.areaMovil);
      el.style.touchAction = conDedo ? 'none' : '';
    };
    el.style.userSelect = el.style.webkitUserSelect = 'none';
    el.style.cursor = 'grab';
    const propio = parseInt(getComputedStyle(el).zIndex) || 0; // el z-index que le puso la página
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    if (getComputedStyle(el).display === 'inline') el.style.display = 'inline-block';
    dedo();

    /** Hasta dónde puede ir (en px desde su sitio). Si no cabe en un eje, en ese eje no se mueve. */
    function limites() {
      const zona = (limite === 'padre' ? el.parentElement : el.closest('section') || el.parentElement);
      const z = zona.getBoundingClientRect(), r = el.getBoundingClientRect();
      const l = { x0: z.left + zona.clientLeft - (r.left - x), x1: z.left + zona.clientLeft + zona.clientWidth - (r.right - x),
        y0: z.top + zona.clientTop - (r.top - y), y1: z.top + zona.clientTop + zona.clientHeight - (r.bottom - y) };
      if (l.x0 > l.x1) l.x0 = l.x1 = 0;
      if (l.y0 > l.y1) l.y0 = l.y1 = 0;
      return l;
    }
    const estira = (v, a, b) => { const e = quieto.matches ? 0 : cfg.elastico; return v < a ? a + (v - a) * e : v > b ? b + (v - b) * e : v; };

    /** Lleva cada eje a su final: p = { v, hacia(t, dt) } devuelve la posición y si ya terminó. */
    function anima(px, py) {
      frena();
      el.style.willChange = 'translate';
      let antes = performance.now();
      const t0 = antes;
      const paso = (t) => {
        const dt = Math.min(0.05, Math.max(0, (t - antes) / 1000)); antes = t;
        const a = px(Math.max(0, t - t0), dt), b = py(Math.max(0, t - t0), dt);
        if (dt) rapidez = Math.hypot(a[0] - x, b[0] - y) / dt;
        x = a[0]; y = b[0];
        if (a[1] && b[1]) { cuadro = 0; reposo(); return; }
        pinta();
        cuadro = requestAnimationFrame(paso);
      };
      cuadro = requestAnimationFrame(paso);
    }
    const muelle = (desde, hasta, vel) => {
      const [k, c] = cfg.muelle[rebote];
      let p = desde - hasta, v = vel;
      return (t, dt) => {
        for (let q = dt; q > 1e-6; q -= 0.002) { const h = Math.min(q, 0.002); v += (-k * p - c * v) * h; p += v * h; }
        const fin = Math.abs(p) < 0.4 && Math.abs(v) < 8;
        return [fin ? hasta : hasta + p, fin];
      };
    };
    const desliza = (desde, vel, a, b) => {
      const [cuanto, dura] = cfg.resbala[resbala], amp = cuanto * vel;
      return (t) => { const r = amp * Math.exp(-t / dura), fin = Math.abs(r) < 0.5; return [doblar(desde + amp - (fin ? 0 : r), a, b, cfg.choque[rebote]), fin]; };
    };

    function suelta(vx, vy) {
      if (modo === 'iman') {
        if (quieto.matches) { x = y = 0; reposo(); return; }
        return anima(muelle(x, 0, vx), muelle(y, 0, vy));
      }
      const l = limites();
      if (quieto.matches) { x = acotar(x, l.x0, l.x1); y = acotar(y, l.y0, l.y1); reposo(); return; }
      const eje = (p, v, a, b) => (p < a ? muelle(p, a, 0) : p > b ? muelle(p, b, 0) : desliza(p, v, a, b));
      anima(eje(x, vx, l.x0, l.x1), eje(y, vy, l.y0, l.y1));
    }

    el.addEventListener('dragstart', (e) => e.preventDefault()); // el "arrastrar enlace/imagen" del navegador
    el.addEventListener('pointerdown', (e) => {
      if (g || e.button || !e.isPrimary || e.target.closest('[data-dg]') !== el || (e.pointerType === 'touch' && !conDedo)) return;
      const volando = cuadro && rapidez > cfg.volando; // casi parado cuenta como quieto: un clic ahí sigue siendo un clic
      if (cuadro) { frena(); reposo(); } // cogerlo en el aire lo detiene
      g = { id: e.pointerId, cx: e.clientX, cy: e.clientY, x, y, l: modo === 'iman' ? null : limites(), puntos: [[e.timeStamp, e.clientX, e.clientY]], mueve: false };
      if (volando) empieza(e);
    });
    function empieza(e) {
      g.mueve = true;
      el.setPointerCapture(e.pointerId);
      el.style.transition = 'none';
      el.style.willChange = 'translate';
      el.style.cursor = 'grabbing';
      sube(el, propio);
    }
    addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.cx, dy = e.clientY - g.cy;
      if (!g.mueve) { if (Math.hypot(dx, dy) < cfg.umbral) return; empieza(e); }
      x = g.l ? estira(g.x + dx, g.l.x0, g.l.x1) : g.x + dx;
      y = g.l ? estira(g.y + dy, g.l.y0, g.l.y1) : g.y + dy;
      g.puntos.push([e.timeStamp, e.clientX, e.clientY]);
      while (g.puntos.length > 2 && e.timeStamp - g.puntos[0][0] > 100) g.puntos.shift();
      pinta();
    });
    const fin = (e) => {
      if (!g || e.pointerId !== g.id) return;
      const f = g; g = null;
      if (!f.mueve) return; // era un clic: que siga su curso
      el.style.cursor = 'grab';
      if (e.type === 'pointerup') { // el clic que llega al soltar no abre el enlace
        const no = (c) => { c.preventDefault(); c.stopPropagation(); };
        addEventListener('click', no, { capture: true, once: true });
        setTimeout(() => removeEventListener('click', no, { capture: true }), 50);
      }
      const a = f.puntos[0], b = f.puntos[f.puntos.length - 1], dt = (b[0] - a[0]) / 1000;
      const parado = e.type !== 'pointerup' || e.timeStamp - b[0] > 100 || dt < 0.005; // lo tenía quieto: sin impulso
      const vel = (i) => (parado ? 0 : acotar((b[i] - a[i]) / dt, -5000, 5000));
      suelta(vel(1), vel(2));
    };
    addEventListener('pointerup', fin);
    addEventListener('pointercancel', fin);
    let ancho = innerWidth;
    addEventListener('resize', () => { // al cambiar el ancho la página se recoloca: a su sitio (en el móvil, la barra que sube y baja no cuenta)
      if (innerWidth === ancho) return;
      ancho = innerWidth; frena(); x = y = 0; reposo(); dedo();
    });
  });
}

/** Texto del <script> del export (solo viaja si algún elemento usa "Arrastrar"). */
export const SCRIPT_ARRASTRE = `(${arrastre.toString()})(${JSON.stringify(ARRASTRE)});`;
