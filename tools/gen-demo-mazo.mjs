// Genera docs/demo-mazo.html: el Mazo de cartas con el motor real del export (para juzgarlo a ojo).
// Uso: node tools/gen-demo-mazo.mjs
import { writeFileSync } from 'node:fs';
import { createNode as n } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';

const texto = (t, s = {}) => n('text', { content: { text: t }, styles: { margin: '0', ...s } });
const COLORES = ['#111111', '#1e3a8a', '#c2410c', '#15803d', '#7e22ce'];
const carta = (i, alto) => Object.assign(n('container', { styles: { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px', minHeight: alto, padding: '28px', borderRadius: '22px', background: COLORES[i], color: '#ffffff' }, children: [
  texto(`Carta ${i + 1}`, { fontSize: '30px', fontWeight: '700' }),
  n('button', { content: { text: 'Abrir', href: `#c${i + 1}` }, styles: { display: 'inline-block', width: 'fit-content', padding: '10px 22px', background: '#ffffff', color: '#111111', borderRadius: '999px', textDecoration: 'none' } })] }), {});
const zona = (titulo, mazo, alto, bg = '#ffffff', fg = '#111111') => n('section', { styles: { display: 'flex', flexDirection: 'column', gap: '32px', padding: '48px 24px', background: bg, color: fg }, children: [
  texto(titulo, { fontSize: '20px', fontWeight: '600', textAlign: 'center' }),
  Object.assign(n('container', { styles: { display: 'flex', flexDirection: 'column', gap: '16px' }, children: COLORES.map((_, i) => carta(i, alto)) }), { animation: { mazo } })] });

const p = n('page', { name: 'P', content: { title: 'Mazo de cartas' }, styles: { fontFamily: 'system-ui, sans-serif' } });
p.children.push(
  zona('1 · Asoman por abajo, rebote medio', { effect: 'abajo', ancho: '320', rebote: 'medio', botones: 'si' }, '320px'),
  zona('2 · Asoman por un lado, rebote suave', { effect: 'lado', ancho: '400', rebote: 'suave', botones: 'si' }, '260px', '#f1f5f9'),
  zona('3 · Abanico, rebote mucho', { effect: 'abanico', ancho: '320', rebote: 'mucho', botones: 'si' }, '340px', '#111827', '#ffffff'),
);
writeFileSync('docs/demo-mazo.html', exportHTML(p));
console.log('docs/demo-mazo.html listo');
