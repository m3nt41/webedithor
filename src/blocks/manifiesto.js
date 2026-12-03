// BLOQUE MANIFIESTO: un párrafo grande que hace de titular, con la segunda mitad en un tono apagado (como Casa Momo),
// y debajo unos datos cortos (6 fincas · 48 h · 2018). Dice en una frase quién eres sin parecer un anuncio.
// Los dos tonos son DOS textos seguidos con display:inline dentro de una caja (con letra a 0): se leen como un solo párrafo
// y cada uno se edita en el lienzo como siempre (sin texto enriquecido).

import { t } from '../i18n/index.js';
import { n, texto, columna, seccion, pequeno, fondoModo } from './util.js';
import { MODOS, FUENTE } from './tema.js';

// función, no constante: la letra es la del estilo ACTIVO al crear el bloque
const frase = () => ({ fontFamily: FUENTE.titulo, fontWeight: '400', fontSize: '60px', lineHeight: '1.12', letterSpacing: '-0.015em', display: 'inline' });
const FRASE_M = { fontSize: '34px' };

const dato = (m, cifra, txt) => columna('Dato', { gap: '6px' }, [
  texto(cifra, { fontFamily: FUENTE.titulo, fontWeight: '400', fontSize: '46px', lineHeight: '1', color: m.fg }, { fontSize: '32px' }, 'Cifra'),
  pequeno(txt, m, {}, 'Texto'),
]);

const bloque = (m) => seccion('Manifiesto', { gap: '72px', ...fondoModo(m), paddingTop: '144px', paddingBottom: '128px' }, [
  // fontSize 0 en la caja: el salto de línea que el export pone entre los dos textos no ocupa nada, así el lienzo y la
  // página se ven iguales (el espacio entre los dos tonos lo pone el margin-right del primero)
  n('container', { name: 'Frase', styles: { display: 'block', maxWidth: '1140px', fontSize: '0' }, children: [
    texto('Tostamos cada semana a dos cuadras de aquí, servimos sin prisas', { ...frase(), color: m.fg, marginRight: '0.25em' }, FRASE_M, 'Frase'),
    texto('y conocemos a cada productor por su nombre. Así de sencillo, así de rico.', { ...frase(), color: m.sec }, FRASE_M, 'Frase apagada'),
  ] }),
  n('container', { name: 'Datos', styles: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '28px', maxWidth: '900px', paddingTop: '28px', borderTop: `1px solid ${m.linea}` }, mobile: { gap: '14px' }, children: [
    dato(m, '6', 'fincas de Tarrazú y Naranjo'),
    dato(m, '48 h', 'del tueste a tu taza'),
    dato(m, '2018', 'en el barrio'),
  ] }),
], { paddingTop: '96px', paddingBottom: '80px', gap: '48px' });

export default {
  id: 'manifiesto',
  label: t('bloque.manifiesto'),
  variants: {
    claro: { label: t('bloque.claro'), crear: () => bloque(MODOS.claro) },
    oscuro: { label: t('bloque.oscuro'), crear: () => bloque(MODOS.oscuro) },
  },
};
