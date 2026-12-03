// Genera docs/comparar-acordeon.html: cómo entra la respuesta del Acordeón, tres versiones lado a lado (para elegir a ojo).
//   A = como estaba antes: se funde y baja 6 px mientras la caja crece
//   B = ELEGIDA por m3nt41 (2026-12-03) y ya puesta en acordeon.js: solo se funde (no baja)
//   C = solo se funde y empieza cuando la caja casi ha terminado de crecer
// El código del acordeón NO se toca: aquí se hacen tres copias del script real, cada una con su cambio y limitada a su columna.
// Uso: node tools/gen-comparar-acordeon.mjs
import { writeFileSync } from 'node:fs';
import { createNode as n } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { SCRIPT_ACORDEON } from '../src/animations/acordeon.js';

const PREGUNTAS = [
  ['¿Cuánto tarda una landing?', 'Entre una y dos semanas, según cuántas secciones lleve y lo animada que la quieras.'],
  ['¿Necesito hosting?', 'No. Te entrego un solo archivo .html que se sube a cualquier sitio: Vercel, Netlify o tu propio servidor.\nSi quieres, también te ayudo a publicarla.'],
  ['¿Se ve bien en el teléfono?', 'Sí. Cada sección tiene su versión para móvil y se prueba en un teléfono real antes de entregarla.'],
  ['¿Puedo cambiar los textos yo mismo?', 'Sí: con el editor visual cambias textos, fotos y colores sin tocar código.'],
];
const COLUMNAS = [['zA', 'A · Antes: se funde y baja 6 px'], ['zB', 'B · ELEGIDA: solo se funde'], ['zC', 'C · Se funde cuando la caja ya casi creció']];
const item = ([p, r]) => n('container', { styles: { display: 'flex', flexDirection: 'column', gap: '12px', padding: '18px 4px', borderBottom: '1px solid #e2e8f0' }, children: [
  n('heading', { content: { text: p, level: 3 }, styles: { margin: '0', fontSize: '18px', fontWeight: '600' } }),
  n('text', { content: { text: r }, styles: { margin: '0', fontSize: '16px', lineHeight: '1.6', opacity: '0.8' } })] });
const columna = ([id, titulo]) => n('container', { content: { anchor: id }, styles: { display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '0' }, children: [
  n('text', { content: { text: titulo }, styles: { margin: '0 0 8px', fontSize: '15px', fontWeight: '700', color: '#7c3aed' } }),
  Object.assign(n('container', { styles: { display: 'flex', flexDirection: 'column' }, children: PREGUNTAS.map(item) }), { animation: { acordeon: { effect: 'una', primera: 'no', icono: 'flecha', vel: 'medio' } } })] });

const p = n('page', { name: 'P', content: { title: 'Comparar: cómo entra la respuesta del acordeón' }, styles: { fontFamily: 'system-ui, sans-serif', color: '#111111' } });
p.children.push(n('section', { styles: { display: 'flex', flexDirection: 'column', gap: '28px', padding: '32px 24px 80px', background: '#ffffff', minHeight: '100vh' }, children: [
  n('text', { content: { text: 'Abre la misma pregunta en las tres columnas (o usa los botones de arriba, que lo hacen a la vez). Fíjate solo en cómo aparece el texto de la respuesta: lo demás es igual en las tres.' }, styles: { margin: '0', fontSize: '17px', maxWidth: '760px' } }),
  n('container', { styles: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '40px' }, mobile: { gridTemplateColumns: '1fr' }, children: COLUMNAS.map(columna) })] }));

let html = exportHTML(p);

// ---- Las tres copias del script, cada una con su cambio ----
const cambia = (src, de, a) => { if (!src.includes(de)) throw new Error('No encuentro en el script: ' + de); return src.split(de).join(a); };
const soloEn = (src, id) => cambia(src, "document.querySelectorAll('[data-ac]')", `document.querySelectorAll('#${id} [data-ac]')`);
const FUNDIDO = '[{ opacity: oAhora[i] }, { opacity: abrir ? oFin[i] : 0 }]';
const TIEMPO = "{ duration: ms, delay: oAhora[i] > 0 ? 0 : ms * 0.15, easing: 'ease-out', fill: 'backwards' }";
const scriptA = cambia(soloEn(SCRIPT_ACORDEON, 'zA'), FUNDIDO, "(abrir ? [{ opacity: oAhora[i], translate: '0 -6px' }, { opacity: oFin[i], translate: '0 0' }] : [{ opacity: oAhora[i] }, { opacity: 0 }])");
const scriptB = soloEn(SCRIPT_ACORDEON, 'zB');
const scriptC = cambia(soloEn(SCRIPT_ACORDEON, 'zC'), TIEMPO, "{ duration: ms * 0.65, delay: oAhora[i] > 0 ? 0 : ms * 0.35, easing: 'ease-out', fill: 'backwards' }");
html = cambia(html, SCRIPT_ACORDEON, [scriptA, scriptB, scriptC].join('\n'));

// ---- Mandos: abrir la misma pregunta en las tres a la vez, y cámara lenta ----
const MANDOS = `<div id="mandos" style="position:sticky;top:0;z-index:9;display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 24px;background:#f1f5f9;border-bottom:1px solid #e2e8f0;font:15px system-ui,sans-serif">
<b>En las tres a la vez:</b>
${PREGUNTAS.map((_, i) => `<button type="button" data-p="${i}" style="font:inherit;padding:6px 14px;border-radius:999px;border:1px solid #94a3b8;background:#fff;cursor:pointer">Pregunta ${i + 1}</button>`).join('\n')}
<label style="margin-left:12px;display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" id="lento"> Cámara lenta (×4)</label>
</div>
<script>
document.querySelectorAll('#mandos [data-p]').forEach((b) => b.onclick = () => {
  ['zA', 'zB', 'zC'].forEach((id) => document.querySelectorAll('#' + id + ' .ac-b')[b.dataset.p].click());
});
// cámara lenta: cada animación nueva va 4 veces más despacio
const animar = Element.prototype.animate;
Element.prototype.animate = function (k, o) { const a = animar.call(this, k, o); if (document.getElementById('lento').checked) a.playbackRate = 0.25; return a; };
</script>
`;
html = cambia(html, '<body>', '<body>\n' + MANDOS);

writeFileSync('docs/comparar-acordeon.html', html);
console.log('docs/comparar-acordeon.html listo');
