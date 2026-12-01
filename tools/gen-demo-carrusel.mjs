// Genera docs/demo-carrusel.html: el Carrusel con el motor real del export (para juzgarlo a ojo).
// Uso: node tools/gen-demo-carrusel.mjs
import { writeFileSync } from 'node:fs';
import { createNode as n } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';

const texto = (t, s = {}) => n('text', { content: { text: t }, styles: { margin: '0', ...s } });
const COLORES = ['#1e3a8a', '#0f766e', '#b45309', '#7e22ce', '#be123c', '#15803d', '#334155'];
const tarjeta = (i, s = {}) => Object.assign(n('container', { styles: { display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: '14px', minHeight: '260px', padding: '24px', borderRadius: '20px', background: COLORES[i % 7], color: '#ffffff', ...s }, children: [
  texto(`Proyecto ${i + 1}`, { fontSize: '26px', fontWeight: '700' }),
  n('button', { content: { text: 'Ver más', href: `#p${i + 1}` }, styles: { display: 'inline-block', width: 'fit-content', padding: '10px 20px', background: '#ffffff', color: '#111111', borderRadius: '999px', textDecoration: 'none' } })] }), { animation: { hover: { effect: 'lift', duration: 0.2, ease: 'suave' } } });
const zona = (titulo, carrusel, hijos, bg = '#ffffff', fg = '#111111') => n('section', { styles: { display: 'flex', flexDirection: 'column', gap: '24px', padding: '48px max(24px, calc((100% - 1160px) / 2))', background: bg, color: fg }, children: [
  texto(titulo, { fontSize: '20px', fontWeight: '600' }),
  Object.assign(n('container', { styles: { gap: '20px' }, children: hijos }), { animation: { carrusel } })] });
const siete = () => COLORES.map((_, i) => tarjeta(i));

const p = n('page', { name: 'P', content: { title: 'Carrusel' }, styles: { fontFamily: 'system-ui, sans-serif' } });
p.children.push(
  zona('1 · Se para en cada tarjeta, 3 a la vez y asoma la siguiente', { effect: 'tarjeta', ver: '3', asoma: 'si', verMovil: '1', flechas: 'si', puntos: 'si' }, siete()),
  zona('2 · Libre: se queda donde lo sueltas', { effect: 'libre', ver: '4', asoma: 'si', verMovil: '2', flechas: 'si', puntos: 'no' }, siete(), '#f1f5f9'),
  zona('3 · Una en el centro, solo puntos', { effect: 'tarjeta', ver: 'centro', asoma: 'no', verMovil: 'centro', flechas: 'no', puntos: 'si' }, siete(), '#111827', '#ffffff'),
  zona('4 · Cada una su ancho, sin nada', { effect: 'tarjeta', ver: 'propio', asoma: 'no', verMovil: 'propio', flechas: 'no', puntos: 'no' }, [220, 380, 260, 460, 240, 340, 300].map((w, i) => tarjeta(i, { width: `${w}px` }))),
);
writeFileSync('docs/demo-carrusel.html', exportHTML(p));
console.log('docs/demo-carrusel.html listo');
