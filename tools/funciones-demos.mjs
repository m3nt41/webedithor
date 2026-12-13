// MUESTRAS VIVAS DEL CATÁLOGO DE FUNCIONES (las usa tools/gen-funciones.mjs).
// Cada muestra es una PÁGINA DEL EDITOR (árbol JSON normal) que se exporta con el exportador de verdad: así el catálogo
// enseña exactamente lo que sale del editor, no una imitación. Una muestra por grupo de animación (todas sus opciones
// lado a lado), una por bloque (todas sus variantes) y una por cada extra (marquesina, texto en círculo, Superponer…).
// Regla del texto (CLAUDE.md): lo que escala o gira se enseña en fotos, iconos o cajas sin texto; el texto suelto, con fundido.
// Aspecto: se arma con Editorial y al final cada muestra se viste como un negocio distinto (tools/funciones-aspectos.mjs):
// el catálogo enseña funciones, no un estilo. Los textos de muestra (T) también son los de ese negocio.

import { createNode as n, createPage } from '../src/core/tree.js';
import { conEstilo, ESTILOS } from '../src/blocks/tema.js';
import { BLOCKS, createBlock } from '../src/blocks/index.js';
import { ICONOS } from '../src/blocks/iconos-data.js';
import { GRUPOS_ANIM } from '../src/animations/index.js';
import { ASPECTOS, vestir, fotosDe } from './funciones-aspectos.mjs';

const E = ESTILOS.editorial;
const MC = E.MODOS.claro, MO = E.MODOS.oscuro;
export const foto = (id, w = 900) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;
// fotos ya usadas en las plantillas y la demo del café (café, barbería, yoga, estudio)
export const FOTOS = ['1509042239860-f550ce710b93', '1503951914875-452162b0f3f1', '1506126613408-eca07ce68773', '1497935586351-b67a49e012bf',
  '1585747860715-2ba37e788b70', '1552196563-55cd4e45efb3', '1511920170033-f8396924c348', '1621605815971-fbc98d665033', '1556740758-90de374c12ad',
  '1447933601403-0c6688de566e', '1599351431202-1e0f0137899a', '1536520002442-39764a41e987'];
const F = (i, w) => foto(FOTOS[i % FOTOS.length], w);

// aspecto y textos de la muestra que se está armando (los pone muestraAnim / muestraBloque / muestraExtra)
let A = ASPECTOS[0];
let T = A.textos;
const icono = (i) => [...A.iconos, ...Object.keys(ICONOS).filter((k) => !A.iconos.includes(k))][i % Object.keys(ICONOS).length];

/** Opciones del campo principal de un grupo: [[valor, etiqueta], …] sin la vacía. */
export function opcionesDe(grupo) {
  const g = typeof grupo === 'string' ? GRUPOS_ANIM.find((x) => x.id === grupo) : grupo;
  const p = g.campos.find((c) => c.key === g.principal);
  const ops = (typeof p?.options === 'function' ? p.options({}) : p?.options) ?? [];
  return ops.map((o) => (Array.isArray(o) ? o : [o, o])).filter(([v]) => v !== '').map(([v, l]) => [String(v), l ?? String(v)]);
}

// ---------- atajos (editorial, como los bloques) ----------
const txt = (text, extra = {}, name = 'Texto') => n('text', { name, content: { text }, styles: { margin: '0', fontSize: '15px', lineHeight: '1.5', ...extra } });
const tit = (text, level = 3, extra = {}) => n('heading', { name: 'Título', content: { text, level }, styles: { margin: '0', fontFamily: E.FUENTE.titulo, fontWeight: '400', fontSize: level === 2 ? '34px' : '22px', lineHeight: '1.2', ...extra } });
const caja = (name, styles, children = [], mobile = {}) => n('container', { name, styles: { display: 'flex', flexDirection: 'column', ...styles }, mobile, children });
const img = (i, extra = {}, w = 700) => n('image', { name: 'Foto', content: { src: F(i, w), alt: '' }, styles: { width: '100%', display: 'block', objectFit: 'cover', aspectRatio: '4 / 3', ...extra } });
const ico = (name, extra = {}) => n('icon', { name: 'Icono', content: { name }, styles: { width: '40px', height: '40px', ...extra } });
const btn = (text, extra = {}, m = MC) => n('button', { name: 'Botón', content: { text, href: '#' }, styles: { display: 'inline-block', width: 'fit-content', padding: '13px 26px', fontSize: '15px', textDecoration: 'none', background: m.btnBg, color: m.btnFg, border: `1px solid ${m.btnBg}`, ...extra } });
const tarjeta = (children, extra = {}, m = MC) => caja('Tarjeta', { gap: '10px', padding: '24px', background: m.tarjeta, border: `1px solid ${m.linea}`, ...extra }, children);
/** Celda de la muestra: nombre de la opción (quieto) + lo que se anima. */
const celda = (etiqueta, sujeto, extra = {}) => caja(etiqueta, { gap: '12px', minWidth: '0', ...extra }, [
  txt(etiqueta, { fontSize: '12px', letterSpacing: '0.08em', textTransform: 'uppercase', color: MC.sec }, 'Etiqueta'), sujeto]);
const rejilla = (celdas, cols = 3, extra = {}) => caja('Rejilla', { display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: '28px', width: '100%', ...extra }, celdas, { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '20px' });
const sec = (children, m = MC, extra = {}) => n('section', { name: 'Muestra', styles: { display: 'flex', flexDirection: 'column', gap: '28px', padding: '48px 40px', background: m.bg, color: m.fg, ...extra }, mobile: { padding: '36px 20px' }, children });
const aviso = (text, m = MC) => txt(text, { color: m.sec, fontSize: '14px' }, 'Nota');
const anim = (nodo, a) => { nodo.animation = { ...(nodo.animation ?? {}), ...a }; return nodo; };
/** Caja de color con icono (sin texto: se puede mover, escalar o girar sin romper la regla del texto). */
const bloqueColor = (i, icono = 'star') => caja('Caja', { alignItems: 'center', justifyContent: 'center', aspectRatio: '4 / 3', background: ['#a68a56', '#17171a', '#d9d6cf', '#5f5c55'][i % 4], color: ['#0c0c0e', '#f2efe8', '#111', '#f2efe8'][i % 4] }, [ico(icono, { width: '44px', height: '44px' })]);

/** Cambia los huecos de foto de los bloques (SVG gris con texto) por fotos reales: el catálogo enseña páginas, no huecos. */
function conFotos(nodos) {
  let i = 0;
  const rec = (nd) => {
    if (nd.type === 'image' && String(nd.content?.src ?? '').startsWith('data:')) nd.content = { ...nd.content, src: F(i++, 900) };
    for (const est of [nd.styles?.base, nd.styles?.mobile]) if (est && String(est.fondoImagen ?? '').startsWith('data:')) est.fondoImagen = F(i++, 1600);
    for (const h of nd.children ?? []) rec(h);
  };
  nodos.forEach(rec);
  return nodos;
}

function pagina(titulo, secciones, extraContent = {}, { vestida = true, radios = true } = {}) {
  const p = createPage();
  Object.assign(p.content, { title: `${titulo} · WebEdiThor`, lang: 'es', estilo: 'editorial', ...extraContent });
  Object.assign(p.styles.base, { fontFamily: E.FUENTE.cuerpo, color: MC.fg, background: MC.bg, minHeight: '100vh' });
  p.children = conFotos(secciones);
  if (vestida) { vestir([p], A, { radios }); fotosDe(p.children, A); }
  // ids fijos (el exportador los usa en algunos nombres de animación): así el catálogo sale idéntico en cada pasada y el
  // test puede comprobar que public/funciones está al día
  let k = 0;
  const ids = (nd) => { nd.id = `d${k++}`; (Array.isArray(nd.animation?.variants) ? nd.animation.variants : []).forEach((e, j) => { e.id = `s${nd.id}x${j}`; }); nd.children.forEach(ids); };
  ids(p);
  return p;
}

// ---------- una muestra por grupo de animación ----------

const ANIM = {
  appear: () => {
    const ops = opcionesDe('appear');
    return [sec([aviso('Entran al cargar, uno tras otro (en una página entran al llegar con el scroll). Botón ↻ para repetir.'),
      rejilla(ops.map(([v, l], i) => celda(l, anim(['zoom', 'flip', 'rotate'].includes(v) ? img(i) : bloqueColor(i, icono(i)), { appear: { effect: v, trigger: 'load', delay: 0.15 * i, duration: 0.9 } }))))])];
  },
  stagger: () => {
    const ops = opcionesDe('stagger');
    return [sec([aviso('Cascada: los hijos de una caja entran uno tras otro con el mismo efecto.'),
      rejilla(ops.map(([v, l], i) => celda(l, anim(caja('Grupo', { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }, [0, 1, 2, 3].map((k) => (['zoom', 'flip', 'rotate'].includes(v) ? img(i + k, { aspectRatio: '1 / 1' }, 300) : bloqueColor(k, icono(k))))), { stagger: { effect: v, trigger: 'load', step: 0.15, delay: 0.3 * i } }))))])];
  },
  text: () => {
    const ops = opcionesDe('text');
    const frase = { ...T.frase, linesm: 'Una frase larga que el navegador parte en líneas según el ancho de la pantalla' };
    return [sec([aviso('El título se parte en piezas que aparecen una tras otra (con fundido: el texto no se mueve ni se escala).'),
      rejilla(ops.map(([v, l], i) => celda(l, anim(tit(frase[v] ?? 'Texto que aparece', 2), { text: { mode: v, effect: 'fade', trigger: 'load', delay: 0.4 * i, stagger: v === 'chars' ? 0.04 : 0.12 } }))), 2)])];
  },
  hover: () => {
    const ops = opcionesDe('hover');
    const sujeto = (v, i) => {
      if (['grow', 'shrink', 'bright'].includes(v)) return img(i);
      if (['lift', 'glow', 'tilt'].includes(v)) return tarjeta([ico(icono(i)), tit('Tarjeta', 3), txt('Pasa el ratón por encima.', { color: MC.sec })]);
      if (v === 'underline' || v === 'color') return n('button', { name: 'Enlace', content: { text: T.enlace, href: '#' }, styles: { width: 'fit-content', fontSize: '18px', color: MC.fg, textDecoration: 'none' } });
      return btn(T.boton);
    };
    return [sec([aviso('Pasa el ratón por encima de cada uno.'), rejilla(ops.map(([v, l], i) => celda(l, anim(sujeto(v, i), { hover: { effect: v } }))), 4)])];
  },
  press: () => [sec([aviso('Haz clic y mantén pulsado.'), rejilla(opcionesDe('press').map(([v, l]) => celda(l, anim(btn(T.boton), { press: { effect: v, duration: 0.15 } }))), 5)])],
  focus: () => [sec([aviso('Pulsa Tab para ir de un botón a otro con el teclado (lo que ve quien navega sin ratón).'), rejilla(opcionesDe('focus').map(([v, l]) => celda(l, anim(btn(T.boton), { focus: { effect: v, color: '#a68a56' } }))), 4)])],
  drag: () => [sec([aviso('Arrástralos con el ratón o con el dedo.'), rejilla(opcionesDe('drag').map(([v, l], i) => celda(l, anim(img(i, { maxWidth: '260px' }), { drag: { effect: v, movil: 'si' } }), { alignItems: 'center', minHeight: '320px' })), 2)])],
  carrusel: () => opcionesDe('carrusel').map(([v, l], k) => sec([txt(l, { fontSize: '12px', letterSpacing: '0.08em', textTransform: 'uppercase', color: MC.sec }),
    anim(caja('Carrusel', { display: 'flex', flexDirection: 'row', gap: '20px' }, [0, 1, 2, 3, 4, 5].map((i) => caja('Tarjeta', { gap: '10px' }, [img(i + k, {}, 500), tit(T.items[i], 3)]))), { carrusel: { effect: v, ver: '3', asoma: 'si', flechas: 'si', puntos: 'si' } })], k % 2 ? MC : E.MODOS.claro2)),
  mazo: () => [sec([aviso('Lanza la carta de arriba (o usa los botones).'), rejilla(opcionesDe('mazo').map(([v, l], k) => celda(l, anim(caja('Mazo', {}, [0, 1, 2, 3].map((i) => img(i + k * 2, { aspectRatio: '3 / 4' }, 500))), { mazo: { effect: v, ancho: '260', botones: 'si' } }), { alignItems: 'center' })), 3)])],
  filtro: () => opcionesDe('filtro').map(([v, l], k) => {
    const cats = [0, 1, 0, 2, 1, 0].map((j) => T.cats[j]);
    return sec([txt(l, { fontSize: '12px', letterSpacing: '0.08em', textTransform: 'uppercase', color: MC.sec }),
      anim(caja('Galería', { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '14px' }, cats.map((c, i) => anim(img(i + k, { aspectRatio: '1 / 1' }, 500), { filtroitem: { cats: c } }))), { filtro: { effect: v, todos: 'Todo' } })], k ? E.MODOS.claro2 : MC);
  }),
  acordeon: () => [sec([rejilla(opcionesDe('acordeon').map(([v, l]) => celda(l, anim(caja('Acordeón', {}, T.preguntas.map(([q, r]) => caja('Pregunta', { gap: '8px', padding: '16px 0', borderBottom: `1px solid ${MC.linea}` }, [tit(q, 3, { fontSize: '19px' }), txt(r, { color: MC.sec })]))), { acordeon: { effect: v, primera: 'si', icono: v === 'una' ? 'flecha' : 'mas' } }))), 2)])],
  pestanas: () => [sec([rejilla(opcionesDe('pestanas').map(([v, l], k) => celda(l, anim(caja('Pestañas', {}, T.pestanas.map(([nom, t2], i) => caja('Pestaña', { gap: '12px' }, [txt(nom), caja('Contenido', { gap: '10px', paddingTop: '8px' }, [img(i + k * 3, { aspectRatio: '16 / 9' }, 600), txt(t2, { color: MC.sec })])]))), { pestanas: { effect: v } }))), 2)])],
  // sin franjas vacías: debajo, tarjetas con texto (la excepción de la regla) y fotos que se enderezan al bajar
  tresd: () => [sec([aviso('Mueve el ratón encima de las fotos.'), rejilla(opcionesDe('tresd').map(([v, l], i) => celda(l, anim(img(i, { aspectRatio: '3 / 4' }), { tresd: { effect: v, fuerza: 'media' } }))), 4)]),
    sec([aviso('Única excepción de la regla del texto: «Se inclina hacia el ratón» en tarjetas con texto.', MO),
      rejilla([0, 1, 2].map((i) => anim(tarjeta([ico(icono(i)), tit(T.items[i], 3), txt(T.pestanas[i][1], { color: MO.sec })], {}, MO), { tresd: { effect: 'raton', fuerza: 'suave' } })), 3)], MO),
    sec([aviso('Baja dentro de la muestra: estas se enderezan al entrar.'), rejilla([0, 1, 2].map((i) => anim(img(i + 4, { aspectRatio: '4 / 3' }), { tresd: { effect: 'scroll', fuerza: 'media' } })), 3)], E.MODOS.claro2, { paddingBottom: '160px' })],
  parallax: () => {
    const cel = opcionesDe('parallax').map(([v, l], i) => celda(l, caja('Marco', { overflow: 'hidden', height: '320px' }, [anim(img(i + 3, { height: '420px', aspectRatio: 'auto' }), { parallax: { effect: v, amount: v === 'x' ? 80 : 100 } })])));
    return [sec([aviso('Baja con el scroll dentro de la muestra: la foto se desplaza más despacio que la página.')], MC, { minHeight: '60vh', justifyContent: 'flex-end' }), sec([rejilla(cel, 2)]), sec([], E.MODOS.claro2, { minHeight: '90vh' })];
  },
  scrolllink: () => [sec([aviso('Baja con el scroll: cada uno avanza según cuánto has bajado (y retrocede al subir).')], MC, { minHeight: '50vh', justifyContent: 'flex-end' }),
    ...opcionesDe('scrolllink').map(([v, l], i) => sec([celda(l, anim(['zoom-in', 'zoom-out', 'rotate'].includes(v) ? img(i, { maxWidth: '420px' }) : bloqueColor(i, icono(i)), { scrolllink: { effect: v, start: 0, end: 60 } }), { maxWidth: '420px' })], i % 2 ? E.MODOS.claro2 : MC, { minHeight: '70vh', justifyContent: 'center', ...(v === 'rotate' && { overflowX: 'clip' }) })),
    sec([], MC, { minHeight: '60vh' })],
  // historias y escena clásica: los bloques del editor ya las traen bien armadas (fotos, pasos, alturas)
  historia: () => ['apiladas', 'fija', 'destapa'].flatMap((v, k) => [sec([aviso(`${opcionesDe('historia')[k][1]}: baja con el scroll dentro de la muestra.`)], E.MODOS.claro2, { padding: '28px 40px' }), createBlock('scene', v, 'editorial')]).concat([sec([], E.MODOS.claro2, { minHeight: '40vh' })]),
  scene: () => [sec([aviso('La sección se queda fija mientras bajas y cambia por pasos (aquí, frases; abajo, fotos).')], E.MODOS.claro2, { padding: '28px 40px' }),
    createBlock('scene', 'textos', 'editorial'), createBlock('scene', 'imagenes', 'editorial'), sec([], E.MODOS.claro2, { minHeight: '50vh' })],
  variants: () => {
    const est = (trigger, props, sujeto) => anim(sujeto, { variants: [{ name: 'Estado', trigger, duration: 0.35, props }] });
    const cel = [
      ['Al pasar el ratón', est('hover', { y: -8, shadow: '0 18px 40px rgba(0,0,0,.18)' }, tarjeta([tit('Encima', 3), txt('Sube y echa sombra.', { color: MC.sec })]))],
      ['Al presionar', est('press', { bg: '#a68a56', borderColor: '#a68a56' }, btn('Mantén pulsado'))],
      ['Al enfocar', est('focus', { bg: '#a68a56', borderColor: '#a68a56' }, btn('Pulsa Tab'))],
      ['Al hacer clic', est('click', { radius: 30, bg: '#a68a56', borderColor: '#a68a56' }, btn('Haz clic'))],
      ['Al cargar', est('load', { radius: 40, brightness: 1.1 }, img(4))],
      ['Al llegar con el scroll', est('scroll', { radius: 40, brightness: 1.1 }, img(5))],
    ];
    return [sec([aviso('Estados: el elemento pasa a otro aspecto cuando ocurre algo (la lista de disparos de abajo).'), rejilla(cel.map(([l, s]) => celda(l, s)), 3)])];
  },
};

/** Muestras de los grupos de animación (los que no tienen muestra propia la comparten con otro). */
export const COMPARTE = { filtroitem: 'filtro', scenestep: 'scene' };
export function muestraAnim(id) {
  const fn = ANIM[id];
  if (!fn) return null;
  ponerAspecto(`a:${id}`);
  return pagina(GRUPOS_ANIM.find((g) => g.id === id)?.titulo ?? id, conEstilo('editorial', fn));
}
export const GRUPOS_CON_MUESTRA = Object.keys(ANIM);

// ---------- una muestra por bloque: todas sus variantes, una debajo de otra ----------
export function muestraBloque(id, estilo = 'editorial') {
  const b = BLOCKS.find((x) => x.id === id);
  ponerAspecto(`b:${id}`);
  return pagina(b.label ?? id, Object.keys(b.variants).map((v) => createBlock(id, v, estilo)), { estilo });
}

// ---------- extras: lo que no es animación ni bloque ----------
const EXTRAS = {
  // los dos estilos de verdad y, debajo, el MISMO bloque vestido a mano para tres negocios: los estilos son el punto de
  // partida de lo que se añade, no el aspecto final de una página
  estilos: () => [
    sec([aviso('"estilo": "editorial" (punto de partida)')], E.MODOS.claro2, { padding: '20px 40px' }), createBlock('hero', 'claro', 'editorial'),
    sec([aviso('"estilo": "calido" (punto de partida)')], E.MODOS.claro2, { padding: '20px 40px' }), createBlock('hero', 'claro', 'calido'),
    ...['software', 'obra', 'veterinaria'].flatMap((id) => {
      const X = ASPECTOS.find((a) => a.id === id);
      return [sec([aviso(`El mismo bloque Editorial, cambiado a mano en Estilo: ${X.nombre.toLowerCase()}`)], E.MODOS.claro2, { padding: '20px 40px' }), fotosDe(vestir([createBlock('hero', 'claro', 'editorial')], X), X)[0]];
    })],
  superponer: () => [sec([aviso('Superponer (apilar): los hijos van en la misma celda; aquí el texto encima de la foto, colocado con los 9 puntos.'),
    caja('Foto con texto', { apilar: 'si', maxWidth: '760px' }, [img(0, { aspectRatio: '16 / 9' }, 1200),
      caja('Texto encima', { alignSelf: 'end', justifySelf: 'start', margin: '24px', padding: '18px 22px', background: 'rgba(12,12,14,.78)', color: MO.fg, gap: '4px' }, [tit(T.encima[0], 3), txt(T.encima[1], { color: MO.sec })])])])],
  celda: () => [sec([aviso('Celda de la cuadrícula: cada hijo elige qué columnas y filas ocupa (aquí una foto grande de 2 × 2).'),
    caja('Cuadrícula', { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gridAutoRows: '170px', gap: '12px', width: '100%' }, [
      img(0, { gridColumn: '1 / 3', gridRow: '1 / 3', height: '100%', aspectRatio: 'auto' }), ...[1, 2, 3, 4].map((i) => img(i, { height: '100%', aspectRatio: 'auto' }))])])],
  textoCurvo: () => [sec([aviso('Texto en círculo: una frase corta en arco sobre una caja redonda (sin JS, quieto).'),
    caja('Fila', { flexDirection: 'row', gap: '40px', flexWrap: 'wrap', alignItems: 'center' }, [
      caja('Sello', { width: '200px', height: '200px', borderRadius: '50%', background: '#a68a56', color: '#0c0c0e', textoCurvo: T.sellos[0], alignItems: 'center', justifyContent: 'center' }, [ico(icono(0), { width: '56px', height: '56px' })]),
      caja('Sello 2', { width: '200px', height: '200px', borderRadius: '50%', background: '#17171a', color: '#f2efe8', textoCurvo: T.sellos[1], alignItems: 'center', justifyContent: 'center' }, [ico(icono(1), { width: '56px', height: '56px' })])])])],
  fondo: () => {
    const s = (capa, txt1) => { const x = sec([tit(txt1, 2, { color: '#fff' }), txt(`fondoCapa: ${capa} %`, { color: 'rgba(255,255,255,.8)' })], MO, { minHeight: '300px', justifyContent: 'flex-end', fondoImagen: F(1, 1600), fondoAjuste: 'cover', fondoPosicion: 'center', fondoCapa: capa }); return x; };
    return [s(20, 'Foto de fondo con capa suave'), s(60, 'Con capa fuerte, el texto se lee mejor')];
  },
  sombra: () => [sec([aviso('Sombra en reposo (sombra): también en fotos e iconos sueltos.'), rejilla(['0 1px 2px rgba(0,0,0,.08)', '0 10px 30px rgba(0,0,0,.12)', '0 24px 60px rgba(0,0,0,.22)'].map((s, i) => celda(['Suave', 'Media', 'Fuerte'][i], tarjeta([tit('Tarjeta', 3), txt(s, { color: MC.sec, fontSize: '13px' })], { sombra: s, border: '0' }))), 3)])],
  botones: () => {
    const tam = [['Pequeño', '9px 18px', '14px'], ['Mediano', '13px 26px', '15px'], ['Grande', '17px 34px', '17px']];
    return [sec([aviso('Botones: aspecto (relleno, contorno, enlace), forma (recto, redondeado, píldora) y tamaño.'),
      rejilla([
        celda('Relleno', btn(T.boton)), celda('Contorno', btn(T.boton, { background: 'transparent', color: MC.fg, border: `1px solid ${MC.fg}` })), celda('Enlace', btn(`${T.enlace} →`, { background: 'transparent', color: MC.fg, border: '0', padding: '0' })),
        celda('Recto', btn(T.boton)), celda('Redondeado', btn(T.boton, { borderRadius: '10px' })), celda('Píldora', btn(T.boton, { borderRadius: '999px' })),
        ...tam.map(([l, p, f]) => celda(l, btn(T.boton, { padding: p, fontSize: f }))),
      ], 3)])];
  },
  iconos: () => [sec([aviso(`Los ${Object.keys(ICONOS).length} iconos de línea de la biblioteca (toman el color del texto).`),
    caja('Iconos', { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: '18px', width: '100%' }, Object.keys(ICONOS).map((k) => caja(k, { alignItems: 'center', gap: '8px' }, [ico(k, { width: '32px', height: '32px' }), txt(k, { fontSize: '11px', color: MC.sec })])))])],
  marquesina: () => Object.keys(BLOCKS.find((b) => b.id === 'marquesina').variants).map((v) => createBlock('marquesina', v, 'editorial')),
  reserva: () => [createBlock('hero', 'reserva', 'editorial')],
  waFlotante: () => [sec([tit('Botón flotante de WhatsApp', 2), aviso('Abajo a la derecha, siempre a mano (en la página se puede dejar solo en el teléfono).')], MC, { minHeight: '70vh' })],
  fijo: () => {
    const nav = createBlock('navbar', 'boton', 'editorial');
    Object.assign(nav.styles.base, { position: 'sticky', top: '0', zIndex: '50' });
    return [nav, sec([tit('Fijo al hacer scroll', 2), aviso('Baja dentro de la muestra: la barra de arriba se queda pegada.')], MC, { minHeight: '60vh' }), sec([], E.MODOS.claro2, { minHeight: '80vh' })];
  },
  menuMovil: () => [createBlock('navbar', 'claro', 'editorial'), sec([aviso('En pantallas de teléfono los enlaces se recogen en un menú de tres rayas (abre la muestra aparte y estrecha la ventana).')], MC, { minHeight: '30vh' })],
  letras: () => [createBlock('hero', 'foto', 'calido')],
  scrollSuave: () => [sec([tit('Scroll suave', 2), aviso('Con la rueda del ratón la página se desliza con inercia (Lenis). En el teléfono el scroll es el de siempre.')], MC, { minHeight: '70vh' }), sec([], E.MODOS.claro2, { minHeight: '120vh' })],
};
export const EXTRAS_IDS = Object.keys(EXTRAS);
export function muestraExtra(id) {
  const extra = { waFlotante: { waFlotante: '50600000000', waFlotanteDonde: 'siempre' }, scrollSuave: { smoothScroll: true } }[id] ?? {};
  ponerAspecto(`e:${id}`);
  // estilos y letras enseñan el aspecto de fábrica (es su función); botones enseña las formas (sin cambiar esquinas)
  return pagina(id, conEstilo('editorial', EXTRAS[id]), extra, { vestida: !['estilos', 'letras'].includes(id), radios: id !== 'botones' });
}

// ---------- qué aspecto lleva cada muestra ----------
// En el orden del catálogo (animaciones, extras, bloques), uno tras otro: dos muestras seguidas nunca se visten igual.
function ponerAspecto(clave) {
  const orden = [...GRUPOS_ANIM.filter((g) => ANIM[g.id]).map((g) => `a:${g.id}`), ...EXTRAS_IDS.map((x) => `e:${x}`), ...BLOCKS.map((b) => `b:${b.id}`)];
  A = ASPECTOS[Math.max(0, orden.indexOf(clave)) % ASPECTOS.length];
  T = A.textos;
}
