// Genera docs/demo-acordeon.html: el Acordeón (FAQ) con el motor real del export (para juzgarlo a ojo).
// Uso: node tools/gen-demo-acordeon.mjs
import { writeFileSync } from 'node:fs';
import { createNode as n } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';

const texto = (t, s = {}) => n('text', { content: { text: t }, styles: { margin: '0', ...s } });
const PREGUNTAS = [
  ['¿Cuánto tarda una landing?', 'Entre una y dos semanas, según cuántas secciones lleve y lo animada que la quieras.'],
  ['¿Necesito hosting?', 'No. Te entrego un solo archivo .html que se sube a cualquier sitio: Vercel, Netlify o tu propio servidor.\nSi quieres, también te ayudo a publicarla.'],
  ['¿Se ve bien en el teléfono?', 'Sí. Cada sección tiene su versión para móvil y se prueba en un teléfono real antes de entregarla.'],
  ['¿Puedo cambiar los textos yo mismo?', 'Sí: con el editor visual cambias textos, fotos y colores sin tocar código.'],
  ['¿Qué pasa si alguien no tiene JavaScript?', 'Todo sigue ahí: las preguntas salen abiertas y se leen igual.'],
];
const item = ([p, r], borde) => n('container', { styles: { display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px 4px', borderBottom: `1px solid ${borde}` }, children: [
  n('heading', { content: { text: p, level: 3 }, styles: { margin: '0', fontSize: '19px', fontWeight: '600' } }),
  texto(r, { fontSize: '16px', lineHeight: '1.6', opacity: '0.8' })] });
const zona = (titulo, acordeon, bg = '#ffffff', fg = '#111111', borde = '#e2e8f0') => n('section', { styles: { display: 'flex', flexDirection: 'column', gap: '20px', padding: '56px 24px', background: bg, color: fg }, children: [
  texto(titulo, { fontSize: '20px', fontWeight: '600', textAlign: 'center' }),
  Object.assign(n('container', { styles: { display: 'flex', flexDirection: 'column', width: '100%', maxWidth: '720px', margin: '0 auto' }, children: PREGUNTAS.map((q) => item(q, borde)) }), { animation: { acordeon } }),
  texto('Esto de debajo baja y sube suave.', { textAlign: 'center', opacity: '0.6' })] });

const p = n('page', { name: 'P', content: { title: 'Acordeón' }, styles: { fontFamily: 'system-ui, sans-serif' } });
p.children.push(
  zona('1 · Solo una abierta, flecha, la primera abierta', { effect: 'una', primera: 'si', icono: 'flecha', vel: 'medio' }),
  zona('2 · Varias a la vez, más / menos, todas cerradas', { effect: 'varias', primera: 'no', icono: 'mas', vel: 'medio' }, '#f1f5f9'),
  zona('3 · Lenta, fondo oscuro', { effect: 'una', primera: 'no', icono: 'flecha', vel: 'lento' }, '#111827', '#ffffff', '#334155'),
);
writeFileSync('docs/demo-acordeon.html', exportHTML(p));
console.log('docs/demo-acordeon.html listo');
