// Genera docs/comparar-cascada-lado.html: la cascada "Entra desde el lado" (Todo su ancho + Deslizar) con contenido que parece
// real, en tres versiones para elegir a ojo:
//   A = como está hoy: sale primero la tarjeta más cercana al borde por el que entran (se pisan un poco al entrar)
//   B = "en tren": sale primero la que va DELANTE (la más lejana al borde); las de detrás siempre van más atrasadas y no se pisan
//   C = todas a la vez, como un bloque
// El movimiento es el del motor (animEntrada y KEYFRAMES de src/animations/base.js); aquí solo cambia el orden de los retrasos.
// Las "fotos" son degradados de CSS (un solo archivo, sin descargas ni derechos de imagen).
// Uso: node tools/gen-comparar-cascada-lado.mjs
import { writeFileSync } from 'node:fs';
import { KEYFRAMES, animEntrada, curva } from '../src/animations/base.js';

const A = { ease: 'deslizar', trigger: 'load' }; // "load": sin paused; aquí lo arranca la clase .play
const DUR = 1.2;
const PASO = 0.12;

// ---- "Fotos" de mentira: capas de degradados (luz de ventana + plato + comida sobre mesa) ----
const luz = 'radial-gradient(120% 90% at 18% 8%,rgba(255,244,220,.38),transparent 55%)';
const vineta = 'radial-gradient(140% 120% at 50% 40%,transparent 55%,rgba(0,0,0,.35))';
const madera = (a, b) => `repeating-linear-gradient(97deg,${a} 0 14px,${b} 14px 15px,${a} 15px 31px),linear-gradient(${a},${b})`;
const plato = (x, y, r) => `radial-gradient(circle at ${x}% ${y}%,#f7f3ea 0 ${r}%,#e2dccd ${r + 0.6}% ${r + 2.2}%,rgba(0,0,0,.28) ${r + 2.6}%,transparent ${r + 6}%)`;
const FOTOS = {
  tostada: [luz, vineta,
    'radial-gradient(ellipse 9% 7% at 44% 50%,#f4d35e 0 60%,#e8a33d 62% 100%,transparent 101%)',
    'radial-gradient(ellipse 22% 15% at 50% 54%,#7fb069 0 45%,#4f7942 48% 70%,#c98b4a 72% 92%,transparent 94%)',
    plato(50, 55, 34), madera('#5a3e2b', '#4a3222')],
  croissant: [luz, vineta,
    'radial-gradient(ellipse 26% 12% at 50% 52%,#f0b45a 0 35%,#d98b2b 40% 70%,#a8601b 75% 92%,transparent 94%)',
    'radial-gradient(ellipse 30% 16% at 50% 56%,rgba(0,0,0,.25),transparent 70%)',
    plato(50, 55, 32), madera('#d8c3a5', '#c9b18f')],
  cafe: [luz, vineta,
    'radial-gradient(circle at 50% 50%,#e8d2b0 0 7%,#9c6b3f 9% 18%,#5c3a1e 19% 21%,#f4efe6 22% 27%,#d9d2c3 28% 29%,rgba(0,0,0,.3) 30%,transparent 35%)',
    'radial-gradient(circle at 50% 50%,#f4efe6 0 37%,#ddd5c4 38% 39%,rgba(0,0,0,.25) 40%,transparent 44%)', madera('#2f2a26', '#25211e')],
  pan: [luz, vineta,
    'repeating-linear-gradient(35deg,transparent 0 22px,rgba(255,240,210,.35) 22px 25px)',
    'radial-gradient(ellipse 32% 24% at 50% 52%,#c9853f 0 55%,#9b5e27 70% 92%,transparent 94%)',
    'linear-gradient(#e9dcc4,#d9c7a6)'],
  tarta: [luz, vineta,
    'conic-gradient(from 200deg at 50% 50%,transparent 0 0deg,#fbe9c8 0 55deg,transparent 0)',
    'radial-gradient(circle at 50% 50%,#8e2b2b 0 4%,transparent 5%)',
    plato(50, 52, 33), madera('#3d4a3d', '#334033')],
  granola: [luz, vineta,
    'radial-gradient(circle at 42% 45%,#4a2c6b 0 3%,transparent 3.5%),radial-gradient(circle at 56% 52%,#b5213a 0 2.6%,transparent 3%),radial-gradient(circle at 48% 58%,#4a2c6b 0 2.8%,transparent 3.2%)',
    'radial-gradient(circle at 50% 52%,#c98b4a 0 10%,#f5f0e6 11% 25%,#cfc6b4 26% 28%,rgba(0,0,0,.3) 29%,transparent 34%)', madera('#b9a07c', '#a88f6c')],
  // galería: el local
  barra: [luz, 'linear-gradient(transparent 62%,#3a2a1f 62% 66%,#2a1e16 66%)', 'repeating-linear-gradient(90deg,#efe6d6 0 60px,#e4d8c3 60px 62px)'],
  granos: [vineta, 'radial-gradient(ellipse 3% 2% at 30% 40%,#2b170c 0 70%,transparent 75%)', 'repeating-radial-gradient(circle at 40% 30%,#6b3d1f 0 6px,#4a2913 6px 9px,#7a4726 9px 13px)'],
  ventana: [vineta, 'linear-gradient(90deg,transparent 48%,#2c2622 48% 52%,transparent 52%)', 'linear-gradient(transparent 46%,#2c2622 46% 50%,transparent 50%)', 'linear-gradient(#a9c6d9,#e9dcc0 70%,#7b8f5a 70%)'],
  taza: [luz, vineta, 'radial-gradient(circle at 50% 50%,#f1e2c6 0 6%,#a1703f 8% 17%,#5c3a1e 18% 20%,#2f5d62 21% 30%,rgba(0,0,0,.3) 31%,transparent 36%)', madera('#7a5a3e', '#6a4c33')],
};
const fondoFoto = (k) => FOTOS[k].join(',');

const CARTA = [
  ['tostada', 'Tostada de aguacate', 'Pan de masa madre, huevo a la plancha', '₡ 4 200'],
  ['croissant', 'Croissant de mantequilla', 'Horneado a las 6:30 cada mañana', '₡ 1 900'],
  ['cafe', 'Café de filtro', 'Tarrazú, tueste medio, V60', '₡ 1 700'],
];
const GALERIA = ['barra', 'granos', 'ventana', 'taza'];

// ---- Orden de los retrasos: el índice de cada tarjeta en la salida ----
const VERSIONES = [
  ['A', 'A · Hoy: sale primero la del borde por el que entran', (k) => k],
  ['B', 'B · En tren: sale primero la que va delante', (k, n) => n - 1 - k],
  ['C', 'C · Todas a la vez', () => 0],
];
// Ojo: desde la DERECHA el orden de hoy ya es "en tren" (sale primero la de la izquierda, que es la que va delante),
// así que el solape solo pasa desde la izquierda: las dos zonas entran desde la izquierda.

let css = '';
function reglas(id, lado, n, fn) {
  for (let k = 0; k < n; k++) {
    const i = fn(k, n);
    css += `#${id}.play>:nth-child(${k + 1}){--ad:100%;animation:${animEntrada(lado, DUR, curva(A), `${(i * PASO).toFixed(2)}s`, A)}}\n`;
    css += `#${id}:not(.play)>:nth-child(${k + 1}){opacity:0}\n`;
  }
}

const tarjeta = ([f, t, d, p]) => `<article class="tj"><div class="foto" style="background:${fondoFoto(f)}"></div>
<div class="tx"><h3>${t}</h3><p>${d}</p><div class="pie"><b>${p}</b><a href="#" onclick="return false">Pedir</a></div></div></article>`;
const fotoG = (f) => `<div class="g" style="background:${fondoFoto(f)}"></div>`;

let cuerpo = '';
for (const [bloque, titulo, lado, items, html] of [
  ['carta', 'Carta · 3 tarjetas que entran desde la izquierda', 'left', CARTA, tarjeta],
  ['galeria', 'Galería · 4 fotos que entran desde la izquierda', 'left', GALERIA, fotoG],
]) {
  cuerpo += `<h2 class="bloque">${titulo}</h2>\n`;
  for (const [v, nombre, fn] of VERSIONES) {
    const id = `${bloque}${v}`;
    reglas(id, lado, items.length, fn);
    cuerpo += `<section class="zona"><div class="cab"><span>${nombre}</span><button data-z="${id}">▶ otra vez</button></div>
<div id="${id}" class="fila ${bloque}">${items.map(html).join('\n')}</div></section>\n`;
  }
}

const doc = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Comparar: cascada que entra desde el lado</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#f4efe6;color:#1f1a14}
header{position:sticky;top:0;z-index:5;background:#1f1a14;color:#f4efe6;padding:14px 24px;display:flex;gap:18px;align-items:center;flex-wrap:wrap}
header p{margin:0;font-size:15px;max-width:720px;opacity:.85}header button,header label{font:inherit;font-size:14px}
header button{background:#b4471f;color:#fff;border:0;border-radius:999px;padding:8px 16px;cursor:pointer}
.bloque{margin:0;padding:56px 24px 8px;font-size:15px;letter-spacing:.06em;text-transform:uppercase;color:#b4471f}
.zona{overflow-x:clip;padding:24px 24px 48px;border-bottom:1px solid #e2d8c6}
.cab{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;font-weight:700}
.cab button{font:inherit;font-size:14px;background:none;border:1px solid #1f1a14;border-radius:999px;padding:6px 14px;cursor:pointer}
.fila{display:grid;gap:20px;max-width:1180px;margin:0 auto}
.carta{grid-template-columns:repeat(3,1fr)}.galeria{grid-template-columns:repeat(4,1fr)}
.tj{background:#fffaf2;border-radius:20px;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.06)}
.foto{aspect-ratio:4/3}.tx{padding:18px 20px 20px}.tx h3{margin:0 0 6px;font-size:19px}.tx p{margin:0 0 16px;font-size:15px;color:#6b5d4f}
.pie{display:flex;justify-content:space-between;align-items:center}.pie a{background:#1f1a14;color:#fff;text-decoration:none;border-radius:999px;padding:8px 16px;font-size:14px}
.g{aspect-ratio:3/4;border-radius:16px}
.capas .fila>*{will-change:translate,opacity}
@media (max-width:768px){.carta,.galeria{grid-template-columns:1fr 1fr}}
${KEYFRAMES}
${css}</style></head><body>
<header><p>Las mismas tarjetas, con el mismo movimiento (Todo su ancho + Deslizar, 1,2 s, cascada de 0,12 s). Solo cambia el ORDEN en que salen. (Desde la derecha, la de hoy ya sale en tren: el solape solo pasa desde la izquierda.) Cada zona arranca al verla; "▶ otra vez" la repite.</p>
<button id="todas">▶ Repetir todas</button><label><input type="checkbox" id="lento"> Lento (×3)</label>
<label title="Recarga la página: así también se prueba la primera entrada"><input type="checkbox" id="capas"> Capas preparadas (will-change)</label></header>
${cuerpo}
<div style="height:40vh"></div>
<script>
const lento=document.getElementById('lento');
// Prueba "Capas preparadas": con #capas en la dirección, cada tarjeta tiene su capa lista desde que carga la página
// (will-change), en vez de que el navegador la dibuje justo cuando arranca a moverse (el "tirón" del principio).
const capas=document.getElementById('capas');
capas.checked=location.hash==='#capas';document.body.classList.toggle('capas',capas.checked);
capas.onchange=()=>{location.hash=capas.checked?'capas':'';location.reload()};
function play(z){z.classList.remove('play');void z.offsetWidth;z.classList.add('play');if(lento.checked)z.getAnimations({subtree:true}).forEach(a=>a.playbackRate=1/3)}
document.querySelectorAll('.cab button').forEach(b=>b.onclick=()=>play(document.getElementById(b.dataset.z)));
document.getElementById('todas').onclick=()=>document.querySelectorAll('.fila').forEach(play);
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){play(e.target.querySelector('.fila'));io.unobserve(e.target)}}),{threshold:.3});
document.querySelectorAll('.zona').forEach(z=>io.observe(z));
</script></body></html>
`;
writeFileSync('docs/comparar-cascada-lado.html', doc);
console.log('docs/comparar-cascada-lado.html generado');
