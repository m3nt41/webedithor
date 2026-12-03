// Genera docs/demo-pestanas.html: las Pestañas con el motor real del export (para juzgarlas a ojo).
// Uso: node tools/gen-demo-pestanas.mjs
import { writeFileSync } from 'node:fs';
import { createNode as n } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';

const texto = (t, s = {}) => n('text', { content: { text: t }, styles: { margin: '0', lineHeight: '1.6', ...s } });
const titulo = (t) => n('heading', { content: { text: t, level: 3 }, styles: { margin: '0' } });
const caja = (bg, hijos) => n('container', { styles: { display: 'flex', flexDirection: 'column', gap: '8px', padding: '20px', borderRadius: '16px', background: bg }, children: hijos });
// cada pestaña: [nombre, contenido...] (alturas distintas a propósito)
const pestanas = (fondo) => [
  n('container', { styles: { display: 'flex', flexDirection: 'column', gap: '12px' }, children: [titulo('Funciones'),
    texto('Todo lo que necesitas para una landing que se mueve: animaciones al entrar, scroll suave, escenas y galerías.'),
    texto('Exporta un solo archivo .html, sin servidor ni base de datos.')] }),
  n('container', { styles: { display: 'flex', flexDirection: 'column', gap: '12px' }, children: [titulo('Precios'),
    n('container', { styles: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }, mobile: { gridTemplateColumns: '1fr' }, children: [
      caja(fondo, [titulo('Básico'), texto('Una landing de 5 secciones.'), texto('Gratis', { fontSize: '26px', fontWeight: '700' })]),
      caja(fondo, [titulo('Pro'), texto('Landings sin límite y plantillas.'), texto('9 €/mes', { fontSize: '26px', fontWeight: '700' })]),
      caja(fondo, [titulo('Equipo'), texto('Varias personas editando.'), texto('29 €/mes', { fontSize: '26px', fontWeight: '700' })])] })] }),
  n('container', { styles: { display: 'flex', flexDirection: 'column', gap: '12px' }, children: [titulo('Preguntas'),
    texto('¿Necesito saber programar? No: todo se hace con clics y el editor te enseña qué hace cada cosa.'),
    texto('¿Funciona en el teléfono? Sí: cada sección tiene su versión para móvil.'),
    texto('¿Puedo llevarme la página? Sí: es tuya, un archivo .html que subes donde quieras.'),
    texto('¿Y si alguien no tiene JavaScript? Ve todas las pestañas, una debajo de otra.')] }),
];
const zona = (titulo_, pest, bg = '#ffffff', fg = '#111111', fondo = '#f1f5f9') => n('section', { styles: { display: 'flex', flexDirection: 'column', gap: '24px', padding: '56px 24px', background: bg, color: fg }, children: [
  texto(titulo_, { fontSize: '20px', fontWeight: '600', textAlign: 'center' }),
  Object.assign(n('container', { styles: { display: 'flex', flexDirection: 'column', gap: '24px', width: '100%', maxWidth: '820px', margin: '0 auto' }, children: pestanas(fondo) }), { animation: { pestanas: pest } }),
  texto('Esto de debajo baja y sube suave cuando cambia el alto.', { textAlign: 'center', opacity: '0.6' })] });

const p = n('page', { name: 'P', content: { title: 'Pestañas' }, styles: { fontFamily: 'system-ui, sans-serif' } });
p.children.push(
  zona('1 · Con rayita, se funde, velocidad media', { effect: 'linea', cambio: 'fundido', vel: 'medio' }),
  zona('2 · Píldoras, se funde y sube', { effect: 'pildoras', cambio: 'sube', vel: 'medio' }, '#f1f5f9', '#111111', '#ffffff'),
  zona('3 · Con rayita, lenta, fondo oscuro', { effect: 'linea', cambio: 'fundido', vel: 'lento' }, '#111827', '#ffffff', '#1f2937'),
);
writeFileSync('docs/demo-pestanas.html', exportHTML(p));
console.log('docs/demo-pestanas.html listo');
