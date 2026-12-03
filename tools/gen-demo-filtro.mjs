// Genera docs/demo-filtro.html: la Galería con filtro con el motor real del export (para juzgarla a ojo).
// Uso: node tools/gen-demo-filtro.mjs
import { writeFileSync } from 'node:fs';
import { createNode as n } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';

const texto = (t, s = {}) => n('text', { content: { text: t }, styles: { margin: '0', ...s } });
// [nombre, categorías, color]
const OBRAS = [
  ['Órbita', 'Web', '#1e3a8a'], ['Candela', 'Logos', '#c2410c'], ['Norte', 'Fotos', '#15803d'],
  ['Pulso', 'Web, Logos', '#7e22ce'], ['Brisa', 'Fotos', '#0f766e'], ['Cobre', 'Logos', '#b45309'],
  ['Faro', 'Web', '#be123c'], ['Lince', 'Fotos, Web', '#334155'], ['Mar', 'Logos', '#0369a1'],
];
const tarjeta = ([nombre, cats, color]) => Object.assign(n('container', { styles: { display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: '6px', minHeight: '180px', padding: '22px', borderRadius: '18px', background: color, color: '#ffffff' }, children: [
  texto(nombre, { fontSize: '24px', fontWeight: '700' }), texto(cats, { fontSize: '14px', opacity: '0.8' })] }), { animation: { filtroitem: { cats } } });
const zona = (titulo, filtro, rejilla, bg = '#ffffff', fg = '#111111') => n('section', { styles: { display: 'flex', flexDirection: 'column', gap: '28px', padding: '56px 24px', background: bg, color: fg }, children: [
  texto(titulo, { fontSize: '20px', fontWeight: '600', textAlign: 'center' }),
  Object.assign(n('container', { styles: { display: 'grid', gap: '18px', width: '100%', maxWidth: '1000px', margin: '0 auto', ...rejilla }, mobile: { gridTemplateColumns: '1fr 1fr', gap: '12px' }, children: OBRAS.map(tarjeta) }), { animation: { filtro } }),
  texto('Esto de debajo sube y baja suave cuando la galería cambia de alto.', { textAlign: 'center', opacity: '0.7' })] });

const p = n('page', { name: 'P', content: { title: 'Galería con filtro' }, styles: { fontFamily: 'system-ui, sans-serif' } });
p.children.push(
  zona('1 · Se funden, velocidad media, sin rebote (3 columnas fijas)', { effect: 'fundido', vel: 'medio', rebote: 'suave' }, { gridTemplateColumns: 'repeat(3, 1fr)' }),
  zona('2 · Se funden y encogen, rebote poco (columnas que se estiran: auto-fit)', { effect: 'zoom', vel: 'medio', rebote: 'medio' }, { gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }, '#f1f5f9'),
  zona('3 · Rápida, fondo oscuro, botón "Todo"', { effect: 'fundido', vel: 'rapido', rebote: 'suave', todos: 'Todo' }, { gridTemplateColumns: 'repeat(4, 1fr)' }, '#111827', '#ffffff'),
);
writeFileSync('docs/demo-filtro.html', exportHTML(p));
console.log('docs/demo-filtro.html listo');
