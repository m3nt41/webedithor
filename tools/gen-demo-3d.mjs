// Genera docs/demo-3d.html: el 3D con el exportador real (para juzgarlo a ojo). Las "fotos" son dibujos SVG.
// Uso: node tools/gen-demo-3d.mjs
import { writeFileSync } from 'node:fs';
import { createNode as n } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';

const WEB = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760">
  <rect width="1200" height="760" fill="#f8fafc"/><rect width="1200" height="56" fill="#e2e8f0"/>
  <circle cx="32" cy="28" r="8" fill="#ef4444"/><circle cx="58" cy="28" r="8" fill="#f59e0b"/><circle cx="84" cy="28" r="8" fill="#22c55e"/>
  <rect x="140" y="16" width="620" height="24" rx="12" fill="#fff"/>
  <defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#4f46e5"/><stop offset="1" stop-color="#db2777"/></linearGradient></defs>
  <rect x="60" y="100" width="1080" height="300" rx="20" fill="url(#g)"/>
  <rect x="110" y="170" width="460" height="38" rx="8" fill="#fff" opacity=".95"/><rect x="110" y="226" width="380" height="16" rx="6" fill="#fff" opacity=".7"/>
  <rect x="110" y="254" width="340" height="16" rx="6" fill="#fff" opacity=".7"/><rect x="110" y="306" width="170" height="48" rx="24" fill="#fff"/>
  ${[0, 1, 2].map((i) => `<rect x="${60 + i * 370}" y="440" width="340" height="270" rx="18" fill="#fff" stroke="#e2e8f0" stroke-width="2"/><rect x="${90 + i * 370}" y="470" width="60" height="60" rx="14" fill="${['#4f46e5', '#db2777', '#0ea5e9'][i]}"/><rect x="${90 + i * 370}" y="555" width="220" height="18" rx="6" fill="#0f172a"/>${[0, 1, 2, 3].map((k) => `<rect x="${90 + i * 370}" y="${590 + k * 24}" width="${270 - k * 30}" height="10" rx="5" fill="#94a3b8"/>`).join('')}`).join('')}
</svg>`;
const PAISAJE = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760">
  <defs><linearGradient id="c" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0ea5e9"/><stop offset=".6" stop-color="#fde68a"/><stop offset="1" stop-color="#fb923c"/></linearGradient></defs>
  <rect width="1200" height="760" fill="url(#c)"/><circle cx="860" cy="300" r="90" fill="#fff7ed" opacity=".9"/>
  <path d="M0 520 L180 360 L320 470 L520 280 L700 450 L860 330 L1040 470 L1200 380 L1200 760 L0 760Z" fill="#1e3a8a"/>
  <path d="M0 600 L240 470 L420 560 L640 430 L880 580 L1080 480 L1200 540 L1200 760 L0 760Z" fill="#172554"/>
</svg>`;
const src = (svg) => 'data:image/svg+xml,' + encodeURIComponent(svg);
const foto = (svg, tresd, alt) => Object.assign(n('image', { content: { src: src(svg), alt }, styles: { width: '100%', borderRadius: '14px', boxShadow: '0 20px 50px rgba(15,23,42,.18)' } }), { animation: { tresd } });
const texto = (t, s = {}) => n('text', { content: { text: t }, styles: { margin: '0', lineHeight: '1.6', ...s } });
const fila = (hijos) => n('container', { styles: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', alignItems: 'center', width: '100%', maxWidth: '1000px', margin: '0 auto' }, mobile: { gridTemplateColumns: '1fr' }, children: hijos });
const zona = (titulo, que, hijos, bg = '#ffffff', fg = '#111111') => n('section', { styles: { display: 'flex', flexDirection: 'column', gap: '24px', padding: '64px 24px', background: bg, color: fg }, children: [
  texto(titulo, { fontSize: '22px', fontWeight: '700', textAlign: 'center' }), texto(que, { textAlign: 'center', opacity: '0.7' }), fila(hijos)] });
const tarjeta = (bg) => Object.assign(n('container', { styles: { display: 'flex', flexDirection: 'column', gap: '10px', padding: '28px', borderRadius: '18px', background: bg, color: '#ffffff', boxShadow: '0 20px 50px rgba(15,23,42,.18)' }, children: [
  n('heading', { content: { text: 'Plan Pro', level: 3 }, styles: { margin: '0' } }),
  texto('Landings sin límite, plantillas y animaciones. Exporta un solo archivo .html y súbelo donde quieras.')] }), { animation: { tresd: { effect: 'raton', fuerza: 'media' } } });

const p = n('page', { name: 'P', content: { title: '3D' }, styles: { fontFamily: 'system-ui, sans-serif' } });
p.children.push(
  zona('1 · Inclinada fija', 'Hacia la izquierda (media) y hacia la derecha (fuerte). Sin animación.', [foto(WEB, { effect: 'fija', fuerza: 'media', lado: 'izquierda' }, 'Captura de una web'), foto(PAISAJE, { effect: 'fija', fuerza: 'fuerte', lado: 'derecha' }, 'Paisaje')]),
  zona('2 · Se inclina hacia el ratón', 'Pasa el ratón por encima. Fotos y, como excepción aprobada, tarjetas con texto.', [foto(WEB, { effect: 'raton', fuerza: 'media' }, 'Captura de una web'), tarjeta('#1e3a8a')], '#f1f5f9'),
  zona('3 · Se endereza con el scroll', 'Entra tumbada y se pone recta al bajar.', [foto(WEB, { effect: 'scroll', fuerza: 'media' }, 'Captura de una web'), foto(PAISAJE, { effect: 'scroll', fuerza: 'fuerte' }, 'Paisaje')]),
  zona('4 · Entra girando', 'La primera vez que se ve. Recarga y baja despacio para repetir.', [foto(WEB, { effect: 'entra', fuerza: 'media' }, 'Captura de una web'), foto(PAISAJE, { effect: 'entra', fuerza: 'suave' }, 'Paisaje')], '#111827', '#ffffff'),
  n('section', { styles: { padding: '200px 24px', background: '#111827' }, children: [texto(' ')] }),
);
writeFileSync('docs/demo-3d.html', exportHTML(p));
console.log('docs/demo-3d.html listo');
