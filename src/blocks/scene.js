// BLOQUE ESCENA (5 variantes). Las 3 primeras son HISTORIAS al hacer scroll (animations/historia.js, 2026-12-04): una lista de
// pasos (cada uno: foto + caja de texto) que se cuenta de tres formas: tarjetas que se apilan, foto fija y pasos, foto que se
// destapa. El mismo contenido vale para las tres (se cambia en el inspector, "Historia al hacer scroll"). La IA le da tantos
// pasos como quiera (es una LISTA: core/molde.js).
// Las 2 últimas (textos, imagenes) son la escena de antes: sección fijada con 3 pasos que cambian al hacer scroll. Retiradas: no salen en Añadir ni en la IA.
// La sección lleva animation.scene (3 pasos, 3 pantallas de scroll) y cada hijo directo lleva
// animation.scenestep (en qué paso aparece / se va). Los hijos se apilan en el mismo lugar (grid);
// por eso la alineación (centro) va en la sección y los hijos no necesitan posición.
// Solo se ve en la Vista previa y en el exportado; al editar, los hijos salen uno bajo otro.
// Los pasos y la duración se cambian en el inspector ("Escena por scroll" / "Paso de escena").

import { t } from '../i18n/index.js';
import { n, texto, boton, imagen, placeholder, tit, fondoModo, columna, cuerpo, etiqueta, seccion } from './util.js';
import { MODOS, CITA, botonTema, colorPh, tarjetaTema, padSeccion, RADIO, AIRE } from './tema.js';

// ---- Historias: los pasos de ejemplo (concretos, del mismo café que los demás bloques) ----
const PASOS = [
  ['01', 'Compramos el grano', 'Directo a seis fincas de Tarrazú y Naranjo, sin intermediarios.'],
  ['02', 'Tostamos los martes', 'En tandas de 12 kilos, para que te llegue con menos de una semana.'],
  ['03', 'Molemos al pedirlo', 'Para espresso, prensa francesa o goteo: dinos cómo lo preparas.'],
  ['04', 'Te llega a casa', 'Envío en San José el mismo día si pides antes de las 11.'],
];

/** Caja de texto de un paso: número, título y texto. */
const textoPaso = (m, num, titulo, txt, extra = {}) => columna('Texto', { display: 'flex', flexDirection: 'column', gap: '12px', ...extra }, [
  etiqueta(num, m, {}, 'Número'),
  tit(3, titulo, { fontSize: '34px' }, { fontSize: '26px' }),
  cuerpo(txt, m, { maxWidth: '38ch' }),
]);
/** Un paso: la foto PRIMERO y la caja de texto DESPUÉS (lo que esperan los tres efectos). */
const pasoHistoria = (styles, mobile, foto, caja) => n('container', { name: 'Paso', styles, mobile, children: [foto, caja] });
const fotoPaso = (i, styles = {}, mobile = {}) => {
  const f = imagen(placeholder(1200, 900, colorPh(i), `Paso ${i + 1}`), `Paso ${i + 1}`, { width: '100%', objectFit: 'cover', display: 'block', ...styles }, 'Foto');
  f.styles.mobile = mobile;
  return f;
};
/** Contenedor de la historia (los pasos dentro). */
const historiaCaja = (effect, styles, pasos, mobile = {}, iman = 'no') => {
  const c = n('container', { name: 'Historia', styles, mobile, children: pasos });
  c.animation = { historia: { effect, iman } };
  return c;
};
const cabeceraHistoria = (m, titulo) => columna('Cabecera', { display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center', textAlign: 'center', marginBottom: '56px' }, [
  etiqueta('Del grano a tu taza', m),
  tit(2, titulo, { maxWidth: '18ch' }),
]);

/** Pone el "Paso de escena" a un hijo. */
const paso = (nodo, effect, step, move = 'up') => {
  nodo.animation = { scenestep: { effect, step, move, distance: 40 } };
  return nodo;
};

/** Sección escena: centrada, alto lo pone el motor (100svh). */
const escena = (name, styles, hijos) => {
  const s = n('section', {
    name,
    styles: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '48px 32px', ...styles },
    mobile: { padding: '32px 20px' },
    children: hijos,
  });
  s.animation = { scene: { steps: '3', length: 4, transition: 40 } }; // 3 pasos: 4 pantallas (≈1 por paso); cambio = 40 % del tramo, 60 % quieto
  return s;
};

const t56 = (text, name) => tit(2, text, { fontSize: '56px', maxWidth: '16ch' }, { fontSize: '34px' }, name);

export default {
  id: 'scene',
  label: t('bloque.escena'),
  variants: {
    // C · cada paso es una tarjeta (texto + foto) que se queda arriba y la siguiente la tapa
    apiladas: { label: t('bloque.apiladas'), crear: () => {
      const m = MODOS.claro2;
      const pasos = PASOS.map(([num, ti, tx], i) => pasoHistoria(
        { ...tarjetaTema(m, { padding: '0' }), display: 'grid', gridTemplateColumns: '1fr 1fr', minHeight: '68vh', overflow: 'hidden' },
        { gridTemplateColumns: '1fr', minHeight: '0' },
        fotoPaso(i, { height: '100%', minHeight: '320px', order: '2' }, { height: '240px', minHeight: '0', order: '0' }),
        textoPaso(m, num, ti, tx, { justifyContent: 'center', padding: '48px' }),
      ));
      pasos.forEach((p) => { p.children[1].styles.mobile = { padding: '28px' }; });
      return seccion('Historia', { ...fondoModo(m), padding: padSeccion() }, [
        cabeceraHistoria(m, 'Así llega el café a tu casa'),
        historiaCaja('apila', { display: 'flex', flexDirection: 'column', gap: '12vh', maxWidth: '1000px', margin: '0 auto', width: '100%' }, pasos),
      ]);
    } },

    // A · los textos suben y la foto de al lado se queda, cambiando con un fundido
    fija: { label: t('bloque.foto_fija'), crear: () => {
      const m = MODOS.claro;
      const pasos = PASOS.map(([num, ti, tx], i) => pasoHistoria(
        { display: 'flex', flexDirection: 'column', gap: '20px' }, {},
        fotoPaso(i, { aspectRatio: '4 / 3', borderRadius: RADIO.tarjeta }),
        textoPaso(m, num, ti, tx),
      ));
      return seccion('Historia', { ...fondoModo(m), padding: padSeccion() }, [
        cabeceraHistoria(m, 'Así llega el café a tu casa'),
        historiaCaja('fija', { display: 'flex', flexDirection: 'column', gap: '64px', width: '100%' }, pasos, {}, 'si'), // imán encendido: el texto se asienta junto a su foto (m3nt41, 2026-12-04)
      ]);
    } },

    // B · la pantalla se queda y cada paso se destapa de abajo arriba; el texto va sobre la foto (Superponer)
    destapa: { label: t('bloque.se_destapa'), crear: () => {
      const m = MODOS.oscuro;
      const pasos = PASOS.map(([num, ti, tx], i) => pasoHistoria(
        { apilar: 'si', minHeight: '80vh', background: m.bg, color: m.fg },
        { minHeight: '70vh' },
        fotoPaso(i, { height: '100%', alignSelf: 'stretch', justifySelf: 'stretch' }),
        textoPaso(m, num, ti, tx, { alignSelf: 'end', justifySelf: 'start', margin: '0 0 48px 48px', padding: '32px', maxWidth: '460px', background: m.bg, borderRadius: RADIO.tarjeta }),
      ));
      pasos.forEach((p) => { p.children[1].styles.mobile = { margin: '0 16px 24px 16px', padding: '24px' }; });
      // cabecera arriba (con aire) y debajo los pasos a todo el ancho; el mismo molde que las otras dos (la IA rellena igual)
      return seccion('Historia', { ...fondoModo(m), padding: `${AIRE.d} 0 0` }, [
        cabeceraHistoria(m, 'Así llega el café a tu casa'),
        historiaCaja('destapa', { display: 'flex', flexDirection: 'column', width: '100%' }, pasos),
      ], { padding: `${AIRE.m} 0 0` });
    } },

    // Escenas viejas (m3nt41, 2026-12-04: "las más flojas"): retirada = no salen en Añadir; excluidoIA = la IA tampoco las ofrece.
    // Siguen aquí para que las páginas guardadas con ellas (y createBlock) funcionen igual.
    textos: { label: t('bloque.tres_mensajes'), excluidoIA: true, retirada: true, crear: () => {
      const m = MODOS.oscuro;
      return escena('Escena', fondoModo(m), [
        paso(t56('Primero, una idea', 'Paso 1'), 'out', 2),
        paso(t56('Luego, el diseño', 'Paso 2'), 'inout', 2),
        paso(n('container', { name: 'Paso 3', styles: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }, children: [
          tit(2, 'Y al final, tu landing', { fontSize: '56px', maxWidth: '16ch' }, { fontSize: '34px' }),
          boton('Hablemos', '#contacto', botonTema(m, 'l')),
        ] }), 'in', 3),
      ]);
    } },

    imagenes: { label: t('bloque.texto_imagen'), excluidoIA: true, retirada: true, crear: () => {
      const m = MODOS.claro2;
      return escena('Escena', fondoModo(m), [
        paso(texto('Mira cómo cambia mientras bajas', { ...CITA.d, maxWidth: '18ch' }, CITA.m, 'Texto inicial'), 'out', 2),
        paso(imagen(placeholder(900, 560, colorPh(0), 'Paso 2'), 'Paso 2', { maxWidth: '560px' }, 'Imagen paso 2'), 'inout', 2, 'zoom'),
        paso(imagen(placeholder(900, 560, colorPh(3), 'Paso 3'), 'Paso 3', { maxWidth: '560px' }, 'Imagen paso 3'), 'in', 3, 'zoom'),
      ]);
    } },
  },
};
