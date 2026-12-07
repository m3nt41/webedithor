// BLOQUE AVISO: franja fina arriba del todo con una novedad y un enlace (como Blue Bottle o The Hoxton).
// "Nuevo horario: abrimos los domingos · ver precios". Va arriba (alInicio), antes incluso del navbar.

import { t } from '../i18n/index.js';
import { n, texto, fondoModo } from './util.js';
import { MODOS, PEQUENO, lado, ANCHO } from './tema.js';

const franja = (m) => n('section', {
  name: 'Aviso',
  styles: { display: 'flex', justifyContent: 'center', alignItems: 'baseline', flexWrap: 'wrap', gap: '6px 10px', padding: `9px ${lado(ANCHO)}`, textAlign: 'center', ...fondoModo(m) },
  mobile: { padding: '8px 16px' },
  children: [
    texto('Nuevo horario: abrimos los domingos de 9 a 14 h', { ...PEQUENO.d, fontSize: '13px', letterSpacing: '0.02em' }, {}, 'Texto'),
    n('button', { name: 'Enlace', content: { text: 'Ver precios', href: '#carta' }, styles: { ...PEQUENO.d, fontSize: '13px', color: m.etiqueta, textDecoration: 'underline', display: 'inline-block' } }),
  ],
});

export default {
  id: 'aviso',
  label: t('bloque.aviso'),
  alInicio: true,
  variants: {
    oscuro: { label: t('bloque.oscuro'), crear: () => franja(MODOS.oscuro) },
    claro: { label: t('bloque.claro'), crear: () => franja(MODOS.claro2) },
  },
};
