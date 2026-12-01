// Genera docs/prueba-arrastrar.html: prueba suelta de "arrastrar con rebote" con Motion (sin React), todo en un solo archivo.
// No toca el editor: es para juzgarlo a ojo antes de la Etapa 8. Uso: node tools/gen-prueba-arrastrar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';

const ver = JSON.parse(readFileSync(new URL('../node_modules/motion/package.json', import.meta.url), 'utf8')).version;
// Solo lo que se usa de Motion: drag (arrastrar), animate (resbalar y volver a su sitio) y motionValue
const entrada = fileURLToPath(new URL('./_entrada-motion.virtual.js', import.meta.url));
const paquete = await rolldown({
  input: 'entrada', platform: 'browser',
  plugins: [{ name: 'virtual', resolveId: (id) => (id === 'entrada' ? entrada : null), load: (id) => (id === entrada ? "export { drag, animate, motionValue } from 'motion';" : null) }],
});
const { output } = await paquete.generate({ format: 'iife', name: 'Motion', minify: true });
const motion = output[0].code.trim();
if (motion.includes('</script')) throw new Error('el código de motion contiene </script: no se puede incrustar');

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Prueba: arrastrar con rebote</title>
<style>
* { box-sizing: border-box; }
body { margin: 0; font: 16px/1.5 system-ui, sans-serif; background: #f7f5f0; color: #111; }
header { position: sticky; top: 0; z-index: 10; display: flex; flex-wrap: wrap; gap: 12px 20px; align-items: center; padding: 12px 24px; background: #111; color: #f7f5f0; }
header b { margin-right: auto; }
select, header button { font: inherit; padding: 6px 12px; border-radius: 6px; border: 1px solid #555; background: #26262b; color: #f7f5f0; cursor: pointer; }
main { max-width: 1080px; margin: 0 auto; padding: 24px 24px 80px; }
h2 { margin: 32px 0 2px; font-size: 22px; }
p { margin: 0 0 14px; color: #5f5c55; }
.zona { position: relative; height: 340px; border: 2px dashed #c9c4b8; border-radius: 16px; background: #efece3; overflow: hidden; }
.centro { display: grid; place-items: center; }
/* Lo que se arrastra. La sombra va en un ::after que solo cambia de opacidad (animar box-shadow es caro) */
.cosa { position: relative; cursor: grab; border-radius: 16px; }
.cosa::after { content: ''; position: absolute; inset: 0; z-index: -1; border-radius: inherit; box-shadow: 0 24px 48px -12px rgba(0, 0, 0, .35); opacity: 0; transition: opacity .2s; }
.cosa.cogida { cursor: grabbing; z-index: 5; }
.cosa.cogida::after { opacity: 1; }
.cosa:focus-visible, button:focus-visible { outline: 3px solid #2563eb; outline-offset: 3px; }
.tarjeta { width: 220px; padding: 22px; background: #111; color: #fff; }
.tarjeta small { color: #c9c4b8; }
.fichas { display: flex; gap: 14px; padding: 24px; flex-wrap: wrap; align-content: flex-start; }
.ficha { padding: 14px 24px; border-radius: 999px; font-weight: 600; }
.iman { width: 150px; height: 150px; border-radius: 50%; display: grid; place-items: center; text-align: center; background: #c2410c; color: #fff; font-weight: 600; }
.hueco { position: absolute; width: 166px; height: 166px; border: 2px dashed #c2410c; border-radius: 50%; opacity: .5; }
.carrusel { height: auto; padding: 24px; }
.pista { display: flex; gap: 16px; width: max-content; }
.foto { width: 260px; height: 220px; border-radius: 14px; padding: 20px; color: #fff; font-size: 24px; font-weight: 600; display: flex; align-items: flex-end; }
.flechas { display: flex; gap: 8px; margin-top: 10px; }
.flechas button { font: inherit; padding: 8px 16px; border: 1px solid #111; background: transparent; border-radius: 8px; cursor: pointer; }
.mazo { height: 380px; }
.mazo .carta { position: absolute; left: calc(50% - 120px); top: 40px; width: 240px; height: 290px; padding: 24px; color: #fff; font-size: 26px; font-weight: 700; }
@media (max-width: 600px) { main { padding: 16px 16px 60px; } .zona { height: 300px; } .mazo { height: 380px; } .carrusel { height: auto; } }
</style>
</head>
<body>
<header><b>Arrastrar con rebote</b>
<label>Rebote <select id="rebote"><option value="suave">Suave</option><option value="medio" selected>Medio</option><option value="mucho">Mucho</option></select></label>
<label>Resbala <select id="resbala"><option value="poco">Poco</option><option value="medio" selected>Medio</option><option value="mucho">Mucho</option></select></label>
<button id="reset">Todo a su sitio</button></header>
<main>
<h2>1 · Lánzala</h2><p>Cógela, suéltala con impulso: resbala y rebota en el borde.</p>
<div class="zona centro" id="z1"><div class="cosa tarjeta" id="c1"><b>Tarjeta</b><br><small>Agárrame y lánzame. El texto debería verse bien al soltarme.</small></div></div>

<h2>2 · Fichas sueltas</h2><p>Varias a la vez, cada una por su lado.</p>
<div class="zona fichas" id="z2"><div class="cosa ficha" style="background:#1e3a8a;color:#fff">Diseño</div><div class="cosa ficha" style="background:#15803d;color:#fff">Web</div><div class="cosa ficha" style="background:#b45309;color:#fff">Marca</div><div class="cosa ficha" style="background:#fff;color:#111">Fotos</div><div class="cosa ficha" style="background:#7e22ce;color:#fff">Video</div></div>

<h2>3 · Imán</h2><p>Estírala a donde quieras: al soltarla vuelve a su hueco rebotando.</p>
<div class="zona centro" id="z3"><div class="hueco"></div><div class="cosa iman" id="c3">Tira<br>de mí</div></div>

<h2>4 · Carrusel</h2><p>Lánzalo a los lados: se para justo en una tarjeta (o al final). En el teléfono se sigue pudiendo bajar la página.</p>
<div class="zona carrusel" id="z4"><div class="pista" id="pista" style="cursor:grab">${['#1e3a8a', '#15803d', '#b45309', '#7e22ce', '#be123c', '#0f766e', '#334155'].map((c, i) => `<div class="foto" style="background:${c}">Proyecto ${i + 1}</div>`).join('')}</div></div>
<div class="flechas"><button id="ant">← Anterior</button><button id="sig">Siguiente →</button></div>

<h2>5 · Mazo de cartas</h2><p>Lanza la de arriba a un lado y sale la siguiente. Si la mueves poco, vuelve.</p>
<div class="zona mazo" id="z5"></div>
<div class="flechas"><button id="pasar">Pasar carta</button></div>
</main>
<!-- Motion ${ver} (MIT, motion.dev): solo drag, animate y motionValue -->
<script>${motion}</script>
<script>
const { drag, animate, motionValue } = Motion;
const $ = (s) => document.querySelector(s);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches; // sin resbalar ni rebotar
const REBOTE = { suave: [300, 40], medio: [500, 20], mucho: [700, 11] }; // [fuerza, freno] del muelle
const RESBALA = { poco: [.35, 150], medio: [.8, 250], mucho: [1.1, 450] }; // [cuánto, cuánto dura]
let parar = [];

const muelle = () => { const [s, d] = REBOTE[$('#rebote').value]; return quieto ? { duration: 0 } : { type: 'spring', stiffness: s, damping: d }; };
const opciones = () => {
  const [bounceStiffness, bounceDamping] = REBOTE[$('#rebote').value], [power, timeConstant] = RESBALA[$('#resbala').value];
  return { elastic: quieto ? 0 : .25, momentum: !quieto, transition: { bounceStiffness, bounceDamping, power, timeConstant } };
};
// "cogida" solo mientras se tiene agarrada
const agarre = (el) => ({ onStart: () => el.classList.add('cogida'), onEnd: () => el.classList.remove('cogida') });
const aSuSitio = (el) => animate(el, { x: 0, y: 0, rotate: 0 }, muelle());

// 1 y 2: rebote de pared. El rebote que trae Motion atraviesa el borde y deja la pieza pegada a él; aquí choca y vuelve.
// Truco: se resbala en línea recta sin paredes (u) y se "dobla" el camino en cada pared. CHOQUE = cuánto conserva al rebotar.
const CHOQUE = { suave: .25, medio: .55, mucho: .85 };
function doblar(u, min, max, e) {
  for (let i = 0; i < 12; i++) { if (u > max) u = max - (u - max) * e; else if (u < min) u = min + (min - u) * e; else break; }
  return Math.max(min, Math.min(max, u));
}
const piezas = new Map();
function pieza(el) {
  if (!piezas.has(el)) {
    const x = motionValue(0), y = motionValue(0);
    const pintar = () => { el.style.transform = x.get() || y.get() ? 'translate(' + x.get() + 'px,' + y.get() + 'px)' : ''; };
    x.on('change', pintar); y.on('change', pintar);
    piezas.set(el, { x, y, anim: [] });
  }
  return piezas.get(el);
}
const frenar = (p) => { p.anim.forEach((a) => a.stop()); p.anim = []; };
function lanzable(el, zona) {
  const p = pieza(el);
  const [cx, cy] = [el.offsetLeft, el.offsetTop];
  const lim = { left: -cx, right: zona.clientWidth - cx - el.offsetWidth, top: -cy, bottom: zona.clientHeight - cy - el.offsetHeight };
  const alPulsar = () => frenar(p); // cogerla en el aire la detiene
  el.addEventListener('pointerdown', alPulsar, true);
  const quitar = drag(el, { x: p.x, y: p.y, constraints: lim, elastic: quieto ? 0 : .2, momentum: false,
    onStart: () => el.classList.add('cogida'),
    onEnd: (e, info) => {
      el.classList.remove('cogida');
      if (quieto) return;
      frenar(p);
      const [power, timeConstant] = RESBALA[$('#resbala').value], choque = CHOQUE[$('#rebote').value];
      for (const [eje, min, max] of [['x', lim.left, lim.right], ['y', lim.top, lim.bottom]]) {
        const v = p[eje], desde = v.get();
        if (desde < min || desde > max) p.anim.push(animate(v, desde < min ? min : max, muelle())); // soltada fuera: vuelve al borde
        else p.anim.push(animate(desde, desde + 1, { type: 'inertia', velocity: info.velocity[eje], power, timeConstant, onUpdate: (u) => v.set(doblar(u, min, max, choque)) }));
      }
    } });
  return () => { quitar(); frenar(p); el.removeEventListener('pointerdown', alPulsar, true); };
}

// 4: carrusel
const pista = $('#pista');
let pos = 0;
const PASO = 276; // tarjeta + separación
const topeCarrusel = () => Math.min(0, $('#z4').clientWidth - 48 - pista.offsetWidth);
const aPaso = (x) => Math.max(topeCarrusel(), Math.min(0, Math.round(x / PASO) * PASO));
const irA = (x) => { pos = aPaso(x); animate(pista, { x: pos }, quieto ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 32 }); };
$('#ant').onclick = () => irA(pos + PASO);
$('#sig').onclick = () => irA(pos - PASO);

// 5: mazo
const COLORES = ['#111111', '#1e3a8a', '#c2410c', '#15803d', '#7e22ce'];
const mazo = COLORES.map((c, i) => { const d = document.createElement('div'); d.className = 'cosa carta'; d.style.background = c; d.textContent = 'Carta ' + (i + 1); $('#z5').append(d); return d; });
let soltarCarta = null;
function colocarMazo(primera) {
  mazo.forEach((el, i) => {
    el.style.zIndex = mazo.length - i;
    el.style.pointerEvents = i ? 'none' : '';
    animate(el, { x: 0, y: i * 20, scale: 1 - i * .05, rotate: 0, opacity: i < 4 ? 1 : 0 }, primera ? { duration: 0 } : muelle());
  });
  soltarCarta?.();
  const el = mazo[0], a = agarre(el);
  soltarCarta = drag(el, { axis: 'x', elastic: 1, momentum: false, constraints: { left: 0, right: 0 }, onStart: a.onStart,
    onEnd: (e, info) => { a.onEnd(); if (Math.abs(info.offset.x) > 110 || Math.abs(info.velocity.x) > 600) pasar(Math.sign(info.offset.x || info.velocity.x)); } });
}
let pasando = false;
async function pasar(lado) {
  if (pasando) return;
  pasando = true;
  const el = mazo[0];
  soltarCarta?.(); soltarCarta = null;
  await animate(el, { x: lado * 520, rotate: lado * 18, opacity: 0 }, quieto ? { duration: 0 } : { duration: .3, ease: 'easeOut' });
  mazo.push(mazo.shift());
  pasando = false;
  colocarMazo();
}
$('#pasar').onclick = () => pasar(1);

function montar() {
  parar.forEach((f) => f());
  const c1 = $('#c1'), c3 = $('#c3');
  parar = [
    lanzable(c1, $('#z1')),
    ...[...document.querySelectorAll('.ficha')].map((f) => lanzable(f, $('#z2'))),
    drag(c3, { ...opciones(), elastic: 1, constraints: { left: 0, right: 0, top: 0, bottom: 0 }, ...agarre(c3) }),
    drag(pista, { axis: 'x', elastic: quieto ? 0 : .2, momentum: !quieto, constraints: { left: topeCarrusel(), right: 0 },
      transition: { ...opciones().transition, modifyTarget: (x) => (pos = aPaso(x)) },
      onStart: () => { pista.style.cursor = 'grabbing'; }, onEnd: () => { pista.style.cursor = 'grab'; } }),
  ];
}
function reiniciar() {
  [$('#c1'), ...document.querySelectorAll('.ficha')].forEach((el) => { const p = pieza(el); frenar(p); p.anim = [animate(p.x, 0, muelle()), animate(p.y, 0, muelle())]; });
  aSuSitio($('#c3'));
  irA(0);
}
$('#reset').onclick = reiniciar;
$('#rebote').onchange = $('#resbala').onchange = montar;
let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { reiniciar(); montar(); }, 200); });
montar();
colocarMazo(true);
</script>
</body>
</html>
`;
writeFileSync('docs/prueba-arrastrar.html', html);
console.log(`docs/prueba-arrastrar.html listo · Motion ${ver}: ${(gzipSync(motion).length / 1024).toFixed(1)} KB comprimido`);
