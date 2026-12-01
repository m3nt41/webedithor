// Genera docs/comparar-tinte.html: el Tinte con cada intensidad sobre botones oscuros y claros (CSS real del export).
// Uso: node tools/gen-comparar-tinte.mjs
import { writeFileSync } from 'node:fs';
import { createNode as n } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';

const BOTONES = [
  ['1 · Negro', { background: '#111111', color: '#ffffff' }],
  ['2 · Azul oscuro', { background: '#1e3a8a', color: '#ffffff' }],
  ['3 · Rojo', { background: '#c2410c', color: '#ffffff' }],
  ['4 · Blanco', { background: '#ffffff', color: '#111111' }],
  ['5 · Solo borde', { background: 'transparent', color: '#111111' }],
];
const COLUMNAS = [['Suave (8 %, como antes)', 'suave'], ['AUTOMÁTICA', ''], ['Media (16 %)', 'media'], ['Fuerte (24 %)', 'fuerte']];
const p = n('page', { name: 'P', content: { title: 'Intensidad del Tinte' }, styles: { fontFamily: 'system-ui, sans-serif' } });
const s = n('section', { styles: { display: 'flex', flexDirection: 'column', gap: '20px', padding: '32px', background: '#f7f5f0', minHeight: '100vh' } });
s.children.push(n('text', { content: { text: 'Pasa el ratón por cada botón. Compara Suave con Automática: ¿se nota lo justo?' }, styles: { margin: '0', fontSize: '18px' } }));
for (const [nombre, est] of BOTONES) {
  s.children.push(n('text', { content: { text: nombre }, styles: { margin: '8px 0 0', fontSize: '14px', color: '#5f5c55' } }));
  s.children.push(n('container', { styles: { display: 'flex', gap: '16px', flexWrap: 'wrap' }, children: COLUMNAS.map(([texto, intensidad]) =>
    Object.assign(n('button', { content: { text: texto, href: '#' }, styles: { ...est, padding: '16px 28px', fontSize: '17px', textDecoration: 'none', border: `1px solid ${est.background === 'transparent' || est.background === '#ffffff' ? '#111111' : est.background}` } }), { animation: { hover: { effect: 'tint', duration: 0.2, ease: 'suave', intensidad } } })) }));
}
p.children.push(s);
writeFileSync('docs/comparar-tinte.html', exportHTML(p));
console.log('docs/comparar-tinte.html listo');
