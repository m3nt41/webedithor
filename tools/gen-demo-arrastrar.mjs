// Genera docs/demo-arrastrar.html: "Arrastrar" con el motor real del export (para juzgarlo a ojo).
// Uso: node tools/gen-demo-arrastrar.mjs
import { writeFileSync } from 'node:fs';
import { createNode as n } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';

const texto = (t, s = {}) => n('text', { content: { text: t }, styles: { margin: '0', ...s } });
const con = (nodo, drag, mas = {}) => Object.assign(nodo, { animation: { drag, ...mas } });
const zona = (titulo, ...hijos) => n('section', { styles: { display: 'flex', flexDirection: 'column', gap: '20px', padding: '32px', minHeight: '380px', background: '#f7f5f0', borderBottom: '2px dashed #c9c4b8' }, children: [
  texto(titulo, { fontSize: '20px', fontWeight: '600' }),
  n('container', { styles: { display: 'flex', gap: '24px', flexWrap: 'wrap', alignItems: 'flex-start' }, children: hijos })] });
const tarjeta = (rebote) => con(n('container', { styles: { width: '220px', padding: '22px', background: '#111111', color: '#ffffff', borderRadius: '16px' }, children: [
  texto(`Rebote ${rebote}`, { fontWeight: '700', fontSize: '20px' }), texto('Agárrame y lánzame.', { fontSize: '14px' })] }), { effect: 'libre', rebote, resbala: 'medio' });
const boton = (t, drag, mas) => con(n('button', { content: { text: t, href: '#clic' }, styles: { display: 'inline-block', padding: '16px 28px', background: '#1e3a8a', color: '#ffffff', textDecoration: 'none', borderRadius: '999px', fontSize: '17px' } }), drag, mas);

const p = n('page', { name: 'P', content: { title: 'Arrastrar' }, styles: { fontFamily: 'system-ui, sans-serif' } });
p.children.push(
  zona('1 · Libre: los tres rebotes', tarjeta('suave'), tarjeta('medio'), tarjeta('mucho')),
  zona('2 · Libre: cuánto resbala', ...['nada', 'poco', 'medio', 'mucho'].map((r) => boton(`Resbala ${r}`, { effect: 'libre', rebote: 'medio', resbala: r }))),
  zona('3 · Imán: los tres rebotes', ...['suave', 'medio', 'mucho'].map((r) => con(n('container', { styles: { width: '140px', height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#c2410c', color: '#ffffff', borderRadius: '50%' }, children: [texto(r, { fontWeight: '600' })] }), { effect: 'iman', rebote: r }))),
  zona('4 · Botones con enlace y hover: un clic abre, arrastrar no', boton('Libre + Tinte', { effect: 'libre' }, { hover: { effect: 'tint', duration: 0.15, ease: 'suave' } }), boton('Imán + Elevar', { effect: 'iman' }, { hover: { effect: 'lift', duration: 0.2, ease: 'suave' }, press: { effect: 'shrink', duration: 0.12, ease: 'suave' } })),
);
writeFileSync('docs/demo-arrastrar.html', exportHTML(p));
console.log('docs/demo-arrastrar.html listo');
