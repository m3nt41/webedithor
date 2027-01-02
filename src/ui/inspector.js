// INSPECTOR (derecha): edita el nodo seleccionado. De arriba abajo:
//   1. Cabecera fija: ruta de padres (clic = subir a ese elemento), nombre, tipo y acciones.
//   2. "Activo aquí": una etiqueta por cada cosa encendida (fijo, escena, hover…); clic = ir a sus opciones, × = quitarla.
//   3. Buscador y pestañas Contenido / Estilo / Animación (y "Todo" para verlas seguidas).
//   4. La pestaña: grupos plegables (fields.js) o tarjetas de animación (src/animations/).
//   Sin nada seleccionado muestra la guía de inicio (qué hay fijo, qué escenas e imágenes tiene la página).
// - Cada cambio llama a setStyle/setContent del store; el preview se redibuja.
// - Para no perder el foco al escribir, NO se reconstruye el panel en cambios de
//   página mientras el foco está dentro (salvo que cambie la selección o un
//   select altere qué campos se muestran: ahí se fuerza).

import { t as tr } from '../i18n/index.js';
import { nombreVisible } from '../i18n/nombres.js';
import { getState, subscribe, mutate, gestoActivo, select, setStyle, setStyles, setPosicion, setContent, setName, setAnimation, setAnimationVarios, cambiarHistoria, moveBy, duplicateNode, removeNode, addVariant, removeVariant, moveVariant, setVariant, setVariantProp, verEstado, setIconSize, setMarquesina, setEstilosGesto } from '../core/store.js';
import { findNode, findParent, walk, anchorValido, contarAncla, aspectoValido, capaValida } from '../core/tree.js';
import { reducirImagen, prepararImagen, pesoMB, IMAGEN_AVISO } from './imagen.js';
import { pasosEscena } from '../animations/scene.js';
import { PRESETS_SOMBRA, SOMBRA_PERSONALIZADA, leerSombraUi, colorSombra, armarSombra } from '../core/sombra.js';
import { modoSombra } from '../animations/base.js';
import { effectiveStyles, TIPOS_TEXTO } from '../render/renderer.js';
import { srcSeguro } from '../core/seguridad.js';
import { GRUPOS } from './fields.js';
import { SVG_AVISO, SVG_PLAY, SVG_PLEGAR, SVG_COPIAR, SVG_ENLACE, SVG_PEGAR, SVG_TIPO, SVG_FIJO, SVG_ESCENA, SVG_CHISPA, SVG_OJO, SVG_MAS, SVG_PAGINA, SVG_LUPA, SVG_ARRIBA, SVG_ABAJO, SVG_DUPLICAR, SVG_BASURA, SVG_CERRAR, SVG_MARCADOR } from './iconos.js';
import { copiarGuia, copiarInstruccion, abrirDialogoPlan, toast } from './plania.js';
import { abrirVistaPrevia } from './vistaprevia.js';
import { abrirEstilosPagina } from './estilos-pagina.js';
import { NOMBRES_ESTILO, estiloDe } from '../blocks/tema.js';
import { usaReserva } from '../core/reserva.js';
import { ICONOS } from '../blocks/iconos-data.js';
import { iconoSvg, TAMANOS_ICONO, TAMANO_ICONO_DEFECTO } from '../core/icono.js';
import { htmlCruceta, pintarCruceta, initCruceta, clavesCruceta } from './cruceta.js';
import { htmlMover, htmlPuntos, initMover } from './mover.js';
import { apila, admiteApilar } from '../core/apilar.js';
import { usaCarrusel } from '../animations/carrusel.js';
import { usaFiltro, categorias } from '../animations/filtro.js';
import { htmlCelda, initCelda } from './celda.js';
import { leerBordes, valoresBordes, LADOS_BORDE, CLAVES_CELDA } from '../core/celda.js';
import { GRUPOS_MAS, opcionRara, campoFino } from '../core/orden.js';
import { htmlAtajos, initRecetas, verGrupo, VISIBLES } from './recetas.js';
import { TIEMPOS, tiemposDe, leerTiempoGrupo, ponerTiempoGrupo } from '../animations/recetas.js';
import { modeloControl, columnasAuto, kebab, KINDS_CONTROL, KINDS_BOTONES, TAMANOS_BOTON, leerEstiloBoton, valoresEstiloBoton, cabeEnFila, OTRO_LISTA } from './controles.js';
import { guardarEnMisSecciones } from './galeria.js';
import { anchoDeCinta, cintaDeSeccion, usaMarquesina, MQ_VELOCIDADES, MQ_GAPS, MQ_COPIAS, MQ_VEL_MIN, MQ_VEL_MAX } from '../core/marquesina.js';
import { GRUPOS_ANIM, paginaUsaHistoria } from '../animations/index.js';
import { pareceBarra, ofreceAnim, ofreceEstilo, GRUPOS_REPARTO, hijosReparto, datosDeHijos, cajasDelBloque } from '../core/contexto.js'; // qué se ofrece según lo que ES la pieza (P1)
import { accionCopiarEfectos, accionPegarEfectos, accionPegarEnHermanos, accionRecomendados } from './efectos.js';
import { ancestrosConScroll } from '../animations/parallax.js';
import { DISPAROS_VARIANT, CAMPOS_PROPS, CAMPOS_TIEMPO, DEF_TIEMPO } from '../animations/variants.js';

// Las pestañas del panel, por TAREA: Contenido (qué dice/muestra), Estilo (cómo se ve) y Animación (cómo se mueve).
// "Todo" las pone seguidas. Se recuerda la última pestaña usada con cada tipo de elemento (en memoria) y si se quiere "Todo" (localStorage).
const PESTANAS = [['contenido', tr('insp.contenido')], ['estilo', tr('insp.estilo')], ['movimiento', tr('insp.movimiento')]];
const LS_PESTANA = 'editor-landings:pestana';
const LS_GRUPOS = 'editor-landings:grupos'; // ids de los grupos que el usuario plegó
const leerLS = (k, def) => { try { return localStorage.getItem(k) ?? def; } catch { return def; } };
const guardarLS = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin localStorage: no pasa nada */ } };
function leerPlegados() { try { const a = JSON.parse(leerLS(LS_GRUPOS, '[]')); return new Set(Array.isArray(a) ? a : []); } catch { return new Set(); } }

// Las animaciones se agrupan por lo que las dispara. 'pegado' es el grupo de fields.js (Fijo al hacer scroll).
const CATEGORIAS = [
  ['entrada', ['appear', 'text', 'stagger']],
  ['raton', ['hover', 'press', 'focus', 'drag', 'carrusel', 'mazo', 'filtro', 'filtroitem', 'acordeon', 'agrandar', 'pestanas', 'tresd']],
  ['scroll', ['historia', 'scenestep', 'scene', 'pegado', 'parallax', 'scrolllink']],
  ['estados', ['variants']],
];
const ICONO_GRUPO = { scene: SVG_ESCENA, scenestep: SVG_ESCENA, pegado: SVG_FIJO, fondoImagen: SVG_TIPO.image };

// Saltar a un grupo desde fuera (distintivos de Capas). Lo rellena initInspector.
let saltar = () => {};
export const irAGrupo = (grupo) => saltar(grupo);

// Cabecera del panel: nombre del tipo y su icono (los mismos glifos del árbol de capas)
const TIPO_ES = { page: tr('tipo.pagina'), section: tr('tipo.seccion'), container: tr('tipo.contenedor'), heading: tr('tipo.titulo'), text: tr('tipo.texto'), button: tr('tipo.boton'), image: tr('tipo.imagen'), icon: tr('tipo.icono') };
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** '#abc' -> '#aabbcc'; si no es hex devuelve null (el picker no admite rgba/gradientes). */
function aHex(v) {
  if (/^#[0-9a-f]{6}$/i.test(v)) return v;
  if (/^#[0-9a-f]{3}$/i.test(v)) return '#' + [...v.slice(1)].map((c) => c + c).join('');
  return null;
}

/** Aviso si un valor CSS no sirve (vacío = todo bien). El valor se guarda igual: solo se avisa. */
function avisoCss(key, v) {
  v = String(v ?? '').trim();
  if (!v) return '';
  const ok = key === 'aspectRatio' || key === 'hijosAspectRatio' ? aspectoValido(v) : typeof CSS === 'undefined' || CSS.supports(kebab(key), v);
  return ok ? '' : tr('insp.cssInvalido');
}

/** Explicación larga, plegada detrás de "¿Cómo funciona?" (para no tapar los controles). */
const ayuda = (texto) => `<details class="ayuda"><summary>${tr('insp.comoFunciona')}</summary><p class="modo">${texto}</p></details>`;

/** Grupo plegable con título. `id` sirve para saltar a él; data-kw son palabras que también lo encuentran en el buscador. */
const kw = (id) => { const c = `buscar.${id}`; const txt = tr(c); return txt === c ? '' : txt; };
const grupo = (id, titulo, cuerpo) => `<details class="grupo" data-grupo="${id}" data-kw="${esc(kw(id))}" open><summary><h3>${titulo}</h3></summary><div class="grupo-cuerpo">${cuerpo}</div></details>`;

/** Mensaje de aviso con su triángulo SVG (el texto va escapado). */
const avisoHtml = (msg) => `${SVG_AVISO}${esc(msg)}`;
/** Aviso del campo Paso si pasa del número de pasos de la escena padre ('' si está bien o el padre no es una escena). */
function avisoPaso(page, nodo, paso) {
  const escena = findParent(page, nodo.id);
  if (!escena?.animation?.scene?.steps) return '';
  const n = pasosEscena(escena);
  return Math.round(+paso) > n ? avisoHtml(tr('escena.pasoDeMas', { n })) : '';
}
// ¿La imagen subida pesa tanto que puede estorbar al autoguardado? (las URL normales no cuentan)
const imagenPesada = (src) => typeof src === 'string' && src.startsWith('data:') && src.length > IMAGEN_AVISO;

/** Etiqueta de un campo; en móvil marca con ● los que tienen un valor propio (pisan el de escritorio). */
const etiqueta = (texto, ov) => `<label${ov ? ` class="ov" title="${tr('insp.soloMovil')}"` : ''}>${texto}</label>`;

/** ¿Es un campo opcional para este tipo? (fields.js: opcional true o lista de tipos) */
const esOpcional = (f, tipo) => f.opcional === true || (Array.isArray(f.opcional) && f.opcional.includes(tipo));
/** Claves que escribe un campo (para saber si ya tiene valor): el borde también mira sus lados; Tamaño de botón, sus crudos. */
const clavesCampo = (f) => (f.kind === 'bordes' ? [f.key, ...LADOS_BORDE] : (f.crudos ?? [{ key: f.key }]).map((c) => c.key));

/** "Quitar" de un campo: una × (o ↺ en móvil: "igual que escritorio") al final de su fila. El texto entero va para el lector
 *  de pantalla y al pasar el ratón. `attrs` = lo que dice qué quita (data-ctl, data-tam…); va FUERA de .botones (columna propia). */
function htmlQuitar(attrs, movil, oculto = false) {
  const txt = movil ? tr('insp.igualDesk') : tr('insp.quitar');
  const [glifo, ...resto] = [...txt];
  return `<button type="button" class="quitar" ${attrs} title="${esc(resto.join('').trim())}"${oculto ? ' hidden' : ''}><span aria-hidden="true">${glifo}</span><span class="sr">${esc(txt)}</span></button>`;
}

/** Texto gris de un campo vacío: "ej. 24px" (sin el "ej." parecería un valor ya puesto). */
const ejemplo = (p) => (p ? tr('insp.ej', { v: p }) : '');

/** Campo de texto con valor CSS crudo + su aviso de validez. */
function htmlTexto(key, v, placeholder, texto, ov, compacto = false) {
  const av = avisoCss(key, v);
  return `<div class="campo${compacto ? ' v' : ''}">${etiqueta(texto, ov)}<input data-s="${key}" class="${av ? 'invalido' : ''}" value="${esc(v)}" placeholder="${esc(ejemplo(placeholder))}"></div>` +
    `<p class="aviso-css" data-aviso-css${av ? '' : ' hidden'}>${av ? avisoHtml(av) : ''}</p>`;
}

/** Control visual de un campo con kind de controles.js. Escribe los mismos strings CSS de siempre. Si sus opciones caben en la
 *  fila (cabeEnFila) son botones; si no, una lista. Los botones de icono (Aspecto, Esquinas) y los de talla (S/M/L) llevan su
 *  nombre para el lector de pantalla y al pasar el ratón. "Otro" (⋯) abre "Escribir el valor a mano". */
function htmlControl(f, v, modo, ov, tieneValor) {
  const m = modeloControl(f, v, modo);
  const heredado = modo === 'mobile' && !ov ? ' heredado' : '';
  const quitar = !tieneValor ? '' : htmlQuitar(f.kind === 'tamanoBoton' ? 'data-tam=""' : f.kind === 'estiloBoton' ? 'data-est=""' : `data-ctl="${f.key}" data-val=""`, modo === 'mobile');
  // la fila de "Mín." del Auto de Columnas va debajo, como un campo más
  const min = m.min != null ? `<div class="campo"><label>${tr('insp.minimo')}</label><span class="num"><input type="number" min="50" step="10" data-ctl-min="${f.key}" value="${m.min}"><i>px</i></span></div>` : '';
  const iconos = f.kind === 'forma' || f.kind === 'estiloBoton';
  if (!['tamanoBoton', 'estiloBoton'].includes(f.kind) && !cabeEnFila(m.opciones, { iconos, otro: !m.sinOtro })) {
    const txt = (o) => (f.kind === 'anchoMax' && /^\d+$/.test(o.txt) ? `${o.txt} px` : o.txt);
    const ops = m.opciones.map((o) => `<option value="${esc(o.val)}"${o.on ? ' selected' : ''}>${txt(o)}</option>`).join('')
      + (m.sinOtro ? '' : `<option value="${OTRO_LISTA}"${m.personalizado ? ' selected' : ''}>${tr('insp.otro')}…</option>`);
    return `<div class="campo ctl">${etiqueta(f.label, ov)}<select data-ctl-lista="${f.key}" class="${heredado.trim()}">${ops}</select>${quitar}</div>${min}`;
  }
  const nombre = (o) => `<span class="sr">${o.txt}</span>`;
  let botones;
  if (f.kind === 'estiloBoton') {
    // Cada botón lleva un dibujito del estilo y escribe background + color + border a la vez (data-est = estilo; el quitar usa data-est="")
    const dib = { relleno: '<rect x="2" y="2" width="24" height="14" fill="currentColor"/>',
      contorno: '<rect x="2.5" y="2.5" width="23" height="13" fill="none" stroke="currentColor" stroke-width="1.6"/>',
      suave: '<rect x="2" y="2" width="24" height="14" fill="currentColor" fill-opacity=".2"/><rect x="8" y="8" width="12" height="2" fill="currentColor"/>' };
    botones = m.opciones.map((o) => `<button type="button" class="forma ${o.on ? 'on' : ''}" data-est="${o.k}" title="${o.txt}"><svg viewBox="0 0 28 18" width="28" height="18" aria-hidden="true">${dib[o.k]}</svg>${nombre(o)}</button>`).join('');
  } else if (f.kind === 'tamanoBoton') {
    // Cada botón escribe padding Y fontSize a la vez (data-tam = tamaño; el quitar usa data-tam=""). Se ve S / M / L (CSS).
    botones = m.opciones.map((o) => `<button type="button" class="talla ${o.on ? 'on' : ''}" data-tam="${o.k}" title="${o.txt} · padding ${esc(o.vals.padding)} · ${esc(o.vals.fontSize)}">${nombre(o)}</button>`).join('');
  } else if (f.kind === 'forma') {
    // Cada botón lleva un dibujito de la forma (un rectángulo con ese redondeo)
    botones = m.opciones.map((o) => `<button type="button" class="forma ${o.on ? 'on' : ''}" data-ctl="${f.key}" data-val="${esc(o.val)}" title="${o.txt} (${o.val})"><svg viewBox="0 0 28 18" width="28" height="18" aria-hidden="true"><rect x="2" y="2" width="24" height="14" rx="${o.r === 999 ? 7 : o.r / 2}" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>${nombre(o)}</button>`).join('');
  } else {
    botones = m.opciones.map((o) => `<button type="button" data-ctl="${f.key}" data-val="${esc(o.val)}" class="${o.on ? 'on' : ''}">${o.txt}</button>`).join('');
  }
  const otro = m.sinOtro ? '' : `<button type="button" class="otro ${m.personalizado ? 'on' : ''}" data-ctl-otro="${f.key}" title="${tr('insp.otroCss')}"><span class="sr">${tr('insp.otro')}</span></button>`;
  return `<div class="campo ctl">${etiqueta(f.label, ov)}<div class="botones${heredado}">${botones}${otro}</div>${quitar}</div>${min}`;
}

const SOMBRA_LISTA_PERS = '__pers'; // opción "Personalizada" de la lista de sombras

/** Campo "Sombra": presets (botones) + números y color si hay sombra. Los presets escriben el mismo valor que escribirías a mano
 *  (data-ctl="sombra", como los demás controles); los números/color se leen del DOM en el listener de 'input' (data-sh). */
function htmlSombra(f, v, modo, ov, tieneValor, nodo) {
  const movil = modo === 'mobile';
  const l = leerSombraUi(v);
  const tecnica = modoSombra(nodo); // 'texto' | 'plano' | false
  const donde = tecnica === 'texto' ? tr('insp.sombraTexto') : tecnica === 'plano' ? tr('insp.sombraPlano') : tr('insp.sombraCaja');
  const ops = PRESETS_SOMBRA.map((p) => {
    const val = p.k === 'ninguna' ? (movil ? 'none' : '') : p.val;
    const on = p.k === 'ninguna' ? l.tipo === 'ninguna' && (!movil || ov || v !== '') : l.tipo === 'preset' && l.k === p.k;
    return `<option value="${esc(val)}"${on ? ' selected' : ''} title="${esc(p.ayuda)}">${p.txt}</option>`;
  }).join('')
    + `<option value="${SOMBRA_LISTA_PERS}"${l.tipo === 'custom' ? ' selected' : ''} title="${tr('insp.sombraPersAyuda')}">${tr('insp.personalizada')}</option>`
    + (l.tipo === 'otro' ? `<option value="" selected disabled>${tr('insp.otro')}</option>` : '');
  const quitar = tieneValor ? htmlQuitar('data-ctl="sombra" data-val=""', movil) : '';
  let h = `<div class="campo ctl">${etiqueta(f.label, ov)}<select data-sh-lista class="${movil && !ov ? 'heredado' : ''}" aria-label="${esc(f.label)}">${ops}</select>${quitar}</div>`;
  if (l.tipo === 'otro') return h + `<p class="modo">${tr('insp.sombraRara')}</p>`;
  if (l.tipo !== 'custom') return h; // los números (y su color) solo con "Personalizada": un preset es eso, un preset
  const c = l.capa, col = colorSombra(c.color);
  const px = (t) => Math.round(parseFloat(t) || 0);
  const anillo = px(c.x) === 0 && px(c.y) === 0 && px(c.blur) === 0;
  const campoNum = (k, txt, val, min, max) => `<label class="sh-n">${txt}<input type="number" data-sh="${k}" min="${min}" max="${max}" step="1" value="${val}"></label>`;
  h += `<div class="sombra-ed" data-sombra-ed>` +
    `<div class="fila" style="--n:${tecnica === false || anillo ? 4 : 3}">${campoNum('x', tr('insp.horizontal'), px(c.x), -200, 200)}${campoNum('y', tr('insp.vertical'), px(c.y), -200, 200)}${campoNum('blur', tr('insp.desenfoqueSombra'), px(c.blur), 0, 200)}${tecnica === false || anillo ? campoNum('spread', anillo && tecnica ? tr('campo.grosorBorde') : tr('insp.expansion'), px(c.spread), -100, 100) : ''}</div>` +
    `<div class="campo"><label>${tr('comun.color')}</label><span class="color"><input type="color" data-sh="hex" value="${col.hex}" aria-label="${tr('insp.colorSombra')}"></span></div>` +
    `<div class="campo rango"><label>${tr('comun.opacidad')}</label><span class="rango-fila"><input type="range" min="0" max="100" step="1" data-sh="alfa" value="${Math.round(col.alfa * 100)}"><output data-sh-out>${Math.round(col.alfa * 100)}%</output></span></div>` +
    `<p class="modo">${donde}</p></div>`;
  return h;
}

// Cada lado mantiene su grosor, trazo y color. La mezcla conserva incluso currentColor y colores semitransparentes.
function lineasCinta(nodo, vista) {
  const est = effectiveStyles(nodo, vista);
  if (est.borderColor) return [];
  const css = document.createElement('div').style;
  const lineas = [];
  for (const key of ['border', ...LADOS_BORDE]) {
    if (!est[key]) continue;
    css.border = '';
    const guardado = String(est[key]).match(/ color-mix\(in srgb, transparent 100%, (.+)\)$/);
    css.border = guardado ? est[key].slice(0, guardado.index) + ' ' + guardado[1] : est[key];
    if (!css.borderStyle || ['none', 'hidden'].includes(css.borderStyle)) continue;
    const rgb = css.borderColor.match(/^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/);
    const hex = rgb ? '#' + rgb.slice(1, 4).map(n => Number(n).toString(16).padStart(2, '0')).join('') : aHex(est.color) ?? '#000000';
    const transparente = css.borderColor === 'transparent' || rgb?.[4] === '0';
    const color = guardado?.[1] ?? (transparente ? hex : rgb && !rgb[4] ? hex : css.borderColor || 'currentColor');
    lineas.push({ key, trazo: [css.borderWidth, css.borderStyle].filter(Boolean).join(' '), hex, color, oculto: !!guardado || transparente });
  }
  return lineas;
}

function htmlBordeCinta(nodo, vista) {
  const lineas = lineasCinta(nodo, vista);
  if (!lineas.length) return '';
  const oculto = lineas.every(l => l.oculto);
  return `<div class="campo ctl" data-destino="${nodo.id}"><label>${tr('mq.bordeCinta')}</label><div class="botones">
    <input type="color" data-color-cinta value="${lineas[0].hex}" aria-label="${tr('anim.color_de_borde')}">
    <button type="button" data-transparente-cinta aria-pressed="${oculto}" class="${oculto ? 'on' : ''}">${tr('mq.transparente')}</button></div></div>`;
}

/** Grupo "Marquesina": controles visuales (botones). Cada botón lleva data-mq="campo" y data-val; "Repetición" va en Avanzado. */
function htmlMarq(mq, abierto) {
  const b = (k, val, txt, on, title = '') => `<button type="button" data-mq="${k}" data-val="${val}" class="${on ? 'on' : ''}"${title ? ` title="${esc(title)}"` : ''}>${txt}</button>`;
  const fila = (label, botones, extra = '') => `<div class="campo ctl"><label>${label}</label><div class="botones">${botones}${extra}</div></div>`;
  const velPreset = MQ_VELOCIDADES.some(([, , seg]) => seg === mq.vel);
  const reps = MQ_COPIAS.map((n) => b('copias', n, n, mq.copias === n)).join('');
  return fila(tr('insp.movimiento'), b('mov', 1, tr('mq.conMov'), mq.mov) + b('mov', 0, tr('mq.sinMov'), !mq.mov)) +
    (mq.mov ? fila(tr('mq.velocidad'), MQ_VELOCIDADES.map(([, txt, seg]) => b('vel', seg, txt, mq.vel === seg, tr('mq.segPorVuelta', { seg }))).join('')) +
      `<div class="campo"><label>${tr('mq.segundos')}</label><input type="number" min="${MQ_VEL_MIN}" max="${MQ_VEL_MAX}" step="1" data-mq-num="vel" value="${mq.vel}" class="${velPreset ? '' : 'on'}"></div>` +
      fila(tr('comun.direccion'), b('dir', 'izq', tr('mq.izq'), mq.dir === 'izq') + b('dir', 'der', tr('mq.der'), mq.dir === 'der')) +
      fila(tr('mq.pausa'), b('pausa', 1, tr('comun.si'), mq.pausa) + b('pausa', 0, tr('comun.no'), !mq.pausa)) : '') +
    fila(tr('mq.separacion'), MQ_GAPS.map((g) => b('gap', g, `${g}`, mq.gap === g)).join(''), '<span class="mini">px</span>') +
    (mq.mov ? `<details class="avanzado" data-g="Marquesina"${abierto ? ' open' : ''}><summary>${tr('insp.masOpciones')}</summary>` +
      fila(tr('mq.repeticion'), reps) +
      `<p class="modo">${tr('mq.notaRepeticion')}</p></details>` : '') +
    ayuda(tr('mq.notaEditor'));
}

/** Sección "Estados (variants)": lista de estados con su disparo, lo que cambian y su tiempo. */
function htmlEstados(nodo, verActual) {
  const lista = nodo.animation?.variants ?? [];
  // "Enfocar" solo tiene sentido en botones (los únicos que reciben foco de teclado)
  const disparos = DISPAROS_VARIANT.filter(([v]) => v !== 'focus' || nodo.type === 'button');
  let h = `<p class="modo"><strong>${tr('estados.reposo')}</strong> ${tr('estados.ayuda')}</p>`;
  lista.forEach((s, i) => {
    const viendo = verActual?.id === nodo.id && verActual.estado === s.id;
    const opts = disparos.map(([v, t]) => `<option value="${v}" ${v === s.trigger ? 'selected' : ''}>${t}</option>`).join('');
    h += `<div class="variante" data-vs="${esc(s.id)}">
      <div class="vhead">
        <input data-v="name" value="${esc(s.name)}" title="${tr('estados.nombre')}">
        <button data-vact="ver" class="${viendo ? 'on' : ''}" title="${tr('estados.verAyuda')}">${viendo ? tr('estados.dejarVer') : tr('estados.ver')}</button>
        <button data-vact="vup" title="${tr('comun.subir')}" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button data-vact="vdown" title="${tr('comun.bajar')}" ${i === lista.length - 1 ? 'disabled' : ''}>↓</button>
        <button data-vact="vdel" class="borrar" title="${tr('estados.borrar')}">✕</button>
      </div>
      <div class="campo"><label>${tr('estados.disparo')}</label><select data-v="trigger">${opts}</select></div>
      <p class="modo">${tr('estados.queCambia')}</p>`;
    for (const f of CAMPOS_PROPS) {
      const v = s.props?.[f.key] ?? '';
      if (f.kind === 'color') {
        h += `<div class="campo"><label>${f.label}</label><span class="color"><input type="color" data-vpick="${f.key}" value="${aHex(v) ?? '#000000'}"><input data-vp="${f.key}" value="${esc(v)}" placeholder="${tr('estados.sinCambio')}"></span></div>`;
      } else if (f.kind === 'text') {
        h += `<div class="campo"><label>${f.label}</label><input data-vp="${f.key}" value="${esc(v)}" placeholder="${esc(f.placeholder)}"></div>`;
      } else {
        h += `<div class="campo"><label>${f.label}</label><input type="number" data-vp="${f.key}" data-num step="${f.step ?? 1}" value="${v}" placeholder="${tr('estados.sinCambio')}"></div>`;
      }
    }
    h += `<p class="modo">${tr('estados.comoViaja')}</p>`;
    for (const f of CAMPOS_TIEMPO) {
      if (f.cuando && !f.cuando(s)) continue;
      const v = s[f.key] ?? DEF_TIEMPO[f.key] ?? '';
      if (f.kind === 'select') {
        const o = f.options.map(([val, t]) => `<option value="${esc(val)}" ${val === String(v) ? 'selected' : ''}>${t}</option>`).join('');
        h += `<div class="campo"><label>${f.label}</label><select data-v="${f.key}">${o}</select></div>`;
      } else {
        h += `<div class="campo"><label>${f.label}</label><input type="number" data-v="${f.key}" data-num step="${f.step ?? 1}" min="${f.min ?? 0}" value="${v}"></div>`;
      }
    }
    if (s.trigger === 'click') h += `<p class="modo">${tr('estados.notaClic')}</p>`;
    h += '</div>';
  });
  return h + `<button class="vadd" data-vact="add">${tr('estados.anadir')}</button>`;
}

/** Mensaje de validación del ancla (vacío si todo bien). */
function avisoAncla(page, nodo, valor) {
  if (!valor) return `${tr('ancla.paraEnlazar')} <code>#nombre</code>`;
  if (!anchorValido(valor)) return SVG_AVISO + tr('ancla.invalida');
  if (contarAncla(page, valor, nodo.id) > 0) return `${SVG_AVISO}"${esc(valor)}" ${tr('ancla.repetida')}`;
  return `${tr('ancla.enlace')} <code>#${esc(valor)}</code>`;
}

/** ¿Esta sección parece una barra de navegación? Por el nombre, o por su forma: hijos en fila y ningún título dentro. */

/** Todo lo que está encendido en este elemento: [{ grupo, texto, svg, quitar }] (quitar = false si no tiene un "apagar" simple). */
function activos(nodo, estilos) {
  const l = [];
  if (estilos.position === 'sticky') l.push({ grupo: 'pegado', texto: tr('campo.grupoPegado'), svg: SVG_FIJO, quitar: true });
  for (const g of GRUPOS_ANIM) {
    const datos = nodo.animation?.[g.id];
    if (!datos || (Array.isArray(datos) && !datos.length)) continue;
    if (g.propio) { l.push({ grupo: g.id, texto: tr('activo.estados', { n: datos.length }), svg: SVG_CHISPA, quitar: false }); continue; }
    const f = g.campos.find((c) => c.key === g.principal);
    const op = (f?.opcionesNodo ? f.opcionesNodo(nodo) : f?.options ?? []).find(([v]) => v === String(datos[g.principal]));
    l.push({ grupo: g.id, texto: `${g.titulo}: ${op ? op[1] : ''}`, svg: ICONO_GRUPO[g.id] ?? SVG_CHISPA, quitar: true });
  }
  if (usaMarquesina(nodo) || cintaDeSeccion(nodo)) l.push({ grupo: 'marquesina', texto: tr('tipo.marquesina'), svg: SVG_TIPO.marquesina, quitar: false });
  if (estilos.fondoImagen) l.push({ grupo: 'fondoImagen', texto: tr('campo.fondoImagen'), svg: SVG_TIPO.image, quitar: false });
  return l;
}

/** Lo que le afecta desde arriba: un padre fijo o una escena (clic = ir a ese padre y a su grupo). */
function heredados(page, nodo, viewMode) {
  const l = [];
  for (let p = findParent(page, nodo.id); p && p.type !== 'page'; p = findParent(page, p.id)) {
    if (effectiveStyles(p, viewMode).position === 'sticky') l.push({ id: p.id, grupo: 'pegado', texto: tr('activo.dentroFijo', { nombre: nombreVisible(p.name) }), svg: SVG_FIJO });
    if (p.animation?.scene?.steps) l.push({ id: p.id, grupo: 'scene', texto: tr('activo.dentroEscena', { nombre: nombreVisible(p.name) }), svg: SVG_ESCENA });
  }
  return l;
}

/** Nota de contexto de la cabecera (solo si hay algo): lo que le afecta desde arriba (un padre fijo, una escena), con un clic
 *  para ir. Lo propio ya no se repite arriba: cada efecto puesto es su tarjeta, y la pestaña Animación lleva cuántos hay. */
function htmlContexto(page, nodo, viewMode) {
  const padres = heredados(page, nodo, viewMode).map((a) => `<button type="button" class="contexto-ir" data-ir="${a.grupo}" data-sel="${a.id}" title="${tr('activo.irPadre')}">${a.svg}<span>${esc(a.texto)}</span></button>`);
  return padres.length ? `<div class="contexto" data-contexto>${padres.join('')}</div>` : '';
}

/** "en <padre>" de la línea de debajo del nombre: un clic sube a la caja madre (y otro, a la suya). La ruta entera ya está
 *  en Capas; aquí basta el escalón de arriba, para que la cabecera quepa en una línea. */
function htmlPadre(page, nodo) {
  const p = findParent(page, nodo.id);
  if (!p) return '';
  const nombre = p.type === 'page' ? tr('tipo.pagina') : nombreVisible(p.name);
  return ` · <span class="ruta">${tr('insp.ruta')} <button type="button" data-sel="${p.id}" title="${tr('insp.irA', { nombre: esc(nombre) })}">${esc(nombre)}</button></span>`;
}

/** Editor de los pasos de una escena, en la propia sección: una fila por hijo con en qué pasos se ve y qué hace. */
function htmlPasosEscena(nodo) {
  const n = pasosEscena(nodo);
  const opciones = [['', tr('escena.siempre')], ['in', tr('escena.desde')], ['out', tr('escena.antesDe')], ['inout', tr('escena.soloEn')]];
  const filas = nodo.children.map((h) => {
    const g = h.animation?.scenestep;
    const ef = g?.effect ?? '', paso = Math.max(1, Math.round(+(g?.step ?? 2)) || 2);
    const visible = (i) => (ef === 'in' ? i >= paso : ef === 'out' ? i < paso : ef === 'inout' ? i === paso : true);
    const barras = Array.from({ length: n }, (_, i) => `<i class="${visible(i + 1) ? 'on' : ''}" title="${tr('escena.pasoN', { n: i + 1 })}">${i + 1}</i>`).join('');
    const sel = opciones.map(([v, txt]) => `<option value="${v}" ${v === ef ? 'selected' : ''}>${txt}</option>`).join('');
    // si el paso guardado no cabe en la escena se muestra igual (leer no escribe; el aviso del campo Paso lo explica)
    const pasos = Array.from({ length: Math.max(n, paso) }, (_, i) => `<option value="${i + 1}" ${i + 1 === paso ? 'selected' : ''}>${tr('escena.pasoN', { n: i + 1 })}</option>`).join('');
    return `<div class="paso" data-hijo="${h.id}"><div class="paso-cab"><button type="button" class="paso-nom" data-sel="${h.id}" title="${tr('insp.irA', { nombre: esc(nombreVisible(h.name)) })}">${SVG_TIPO[h.type] ?? ''}<span>${esc(nombreVisible(h.name))}</span></button><span class="paso-barras" aria-hidden="true">${barras}</span></div>
      <div class="paso-ctl"><select data-hijo-k="effect" aria-label="${esc(nombreVisible(h.name))}: ${tr('anim.que_hace')}">${sel}</select>${ef ? `<select data-hijo-k="step" aria-label="${esc(nombreVisible(h.name))}: ${tr('anim.paso')}">${pasos}</select>` : ''}</div></div>`;
  }).join('');
  return `<div class="pasos"><p class="modo">${tr('escena.pasosAyuda')}</p>${filas || `<p class="modo">${tr('escena.sinHijos')}</p>`}</div>`;
}

/** Panel sin selección: cómo se usa y accesos directos a lo fijo, las escenas y las imágenes de la página. */
function htmlGuia(page, viewMode) {
  const fijos = [], escenas = [], imagenes = [];
  walk(page, (x) => {
    if (x.type === 'page') return;
    if (effectiveStyles(x, viewMode).position === 'sticky') fijos.push(x);
    if (x.animation?.scene?.steps) escenas.push(x);
    if (x.type === 'image') imagenes.push({ x, src: x.content.src });
    else if (effectiveStyles(x, viewMode).fondoImagen) imagenes.push({ x, src: effectiveStyles(x, viewMode).fondoImagen, ir: 'fondoImagen' });
  });
  const lista = (titulo, arr, svg, grupoIr) => (arr.length ? `<h3>${titulo}</h3><div class="guia-lista">${arr.slice(0, 12).map((x) => `<button type="button" data-sel="${x.id}"${grupoIr ? ` data-ir="${grupoIr}"` : ''}>${svg}<span>${esc(nombreVisible(x.name))}</span></button>`).join('')}</div>` : '');
  return `<div class="guia">
    <h2>${tr('guia.titulo')}</h2>
    <ul class="guia-pasos"><li><b>${tr('guia.clic')}</b> ${tr('guia.clicQue')}</li><li><b>${tr('guia.doble')}</b> ${tr('guia.dobleQue')}</li><li><b>${tr('insp.movimiento')}</b> ${tr('guia.animarQue')}</li></ul>
    <div class="guia-acciones"><button type="button" data-guia="anadir">${SVG_MAS}${tr('guia.anadir')}</button><button type="button" data-guia="pagina">${SVG_PAGINA}${tr('lateral.ajustesPagina')}</button><button type="button" data-guia="previa">${SVG_OJO}${tr('guia.previa')}</button></div>
    ${lista(tr('guia.fijos'), fijos, SVG_FIJO, 'pegado')}${lista(tr('guia.escenas'), escenas, SVG_ESCENA, 'scene')}${imagenes.length ? `<h3>${tr('guia.imagenes')}</h3><div class="guia-fotos">${imagenes.slice(0, 24).map(({ x, src, ir }) => `<button type="button" data-sel="${x.id}"${ir ? ` data-ir="${ir}"` : ''} title="${esc(nombreVisible(x.name))}"><img src="${esc(srcSeguro(src))}" alt=""><span>${esc(ir ? tr('guia.fondoDe', { nombre: nombreVisible(x.name) }) : nombreVisible(x.name))}</span></button>`).join('')}</div>` : ''}
  </div>`;
}

/** Campos de una tarjeta de animación (el selector principal va aparte, en `sel`, para la cabecera). Lo usan las tarjetas de
 *  la pestaña Animación y la tarjeta "Este bloque" (P2), así los dos enseñan y escriben exactamente lo mismo. */
function htmlCamposAnim(g, nodo, datos, page) {
  let h = '', sel = '', finos = '';
  for (const f of g.campos) {
    if (f.key !== g.principal && !datos) continue; // apagado: solo se ve el selector principal
    if (f.cuando && !f.cuando(datos, datos?.effect, nodo)) continue;
    if (f.kind === 'nota') { h += `<p class="modo">${SVG_AVISO} ${esc(f.texto)}</p>`; continue; } // aviso corto del efecto elegido
    const v = datos?.[f.key] ?? g.defaults[f.key] ?? '';
    const a = `data-a="${g.id}.${f.key}"`;
    let c = '';
    if (f.kind === 'select') {
      const vSel = f.key === g.principal ? (datos?.[f.key] ?? '') : v;
      // lo raro (core/orden.js) no se esconde: va al final de la lista, en «Más efectos»
      const op = ([val, txt]) => `<option value="${esc(val)}" ${val === String(vSel) ? 'selected' : ''}>${txt}</option>`;
      const todas = f.opcionesNodo ? f.opcionesNodo(nodo) : f.options;
      const raras = todas.filter(([val]) => opcionRara(g.id, f.key, val));
      const opts = todas.filter((o) => !raras.includes(o)).map(op).join('') + (raras.length ? `<optgroup label="${tr('anim.masEfectos')}">${raras.map(op).join('')}</optgroup>` : '');
      if (f.key === g.principal) { sel = `<select ${a} aria-label="${g.titulo}: ${f.label}">${opts}</select>`; continue; }
      c = `<div class="campo"><label>${f.label}</label><select ${a}>${opts}</select></div>`;
    } else if (f.kind === 'color') {
      c = `<div class="campo"><label>${f.label}</label><input type="color" ${a} value="${aHex(v) ?? '#7c5cff'}"></div>`;
    } else if (f.kind === 'text') { // texto libre (p. ej. las categorías de la galería con filtro)
      c = `<div class="campo"><label>${f.label}</label><input type="text" ${a} value="${esc(v)}" placeholder="${esc(f.placeholder ?? '')}"></div>`;
    } else {
      c = `<div class="campo"><label>${f.label}</label><input type="number" ${a} data-num step="${f.step ?? 1}" min="${f.min ?? 0}"${f.max != null ? ` max="${f.max}"` : ''} value="${v}"></div>`;
      if (g.id === 'scenestep' && f.key === 'step') { const av = avisoPaso(page, nodo, v); c += `<p class="modo" data-aviso-paso${av ? '' : ' hidden'}>${av}</p>`; }
    }
    if (campoFino(g.id, f.key)) finos += c; else h += c; // segundos, curva, distancia…: en «Ajustes finos»
  }
  return { h, sel, finos };
}

/** «Ajustes finos ▸» de una tarjeta de animación (plegado salvo que el usuario lo abriera o algo fino no sea el de fábrica). */
function htmlFinos(g, datos, finos, abierto) {
  if (!finos) return '';
  const raro = ['ease', 'distance', 'angle', 'orden', 'textoFijo'].some((k) => datos && k in datos && String(datos[k]) !== String(g.defaults[k] ?? ''));
  return `<details class="avanzado finos" data-g="anim.${g.id}"${abierto || raro ? ' open' : ''}><summary>${tr('anim.finos')}</summary>${finos}</details>`;
}

/** Un mando de tiempo (Velocidad, Empieza después, Separación) con la regla de siempre: botones si caben, lista si no; «Otro» (⋯)
 *  abre «Ajustes finos» con el cursor en sus segundos. Leer nunca escribe: un valor a mano se ve como «Otro». */
function htmlTiempo(g, que, datos) {
  const T = TIEMPOS[que];
  const tabla = T.tabla(g.id, datos);
  const actual = leerTiempoGrupo(g.id, que, datos, g.defaults);
  const ops = Object.keys(tabla).map((k) => ({ val: k, txt: tr(`${T.prefijo}${k}`), on: k === actual, seg: tabla[k] }));
  const a = `${g.id}.${que}`, clave = `${g.id}.${T.clave}`;
  const segs = (n) => `${String(n).replace('.', tr('comun.decimal'))} s`;
  if (cabeEnFila(ops, { otro: true })) {
    const bs = ops.map((o) => `<button type="button" data-anim-t="${a}" data-val="${o.val}" class="${o.on ? 'on' : ''}" title="${segs(o.seg)}">${o.txt}</button>`).join('');
    return `<div class="campo ctl"><label>${tr(T.label)}</label><div class="botones">${bs}<button type="button" class="otro ${actual ? '' : 'on'}" data-anim-t-otro="${clave}" title="${tr('anim.exactoAyuda')}"><span class="sr">${tr('insp.otro')}</span></button></div></div>`;
  }
  const v = datos?.[T.clave] ?? g.defaults[T.clave] ?? 0;
  const opts = ops.map((o) => `<option value="${o.val}"${o.on ? ' selected' : ''}>${o.txt} · ${segs(o.seg)}</option>`).join('')
    + `<option value="${OTRO_LISTA}"${actual ? '' : ' selected'}>${actual ? `${tr('insp.otro')}…` : segs(v)}</option>`;
  return `<div class="campo ctl"><label>${tr(T.label)}</label><select data-anim-t-lista="${a}" data-clave="${clave}">${opts}</select></div>`;
}

/** Tarjeta "Este bloque" (P2): al pinchar una sección, los mandos que la definen aunque vivan en una caja de dentro (la
 *  historia, las preguntas, las pestañas…). Son los mismos campos que la tarjeta de esa caja (htmlCamposAnim) y escriben en
 *  ELLA (data-destino): no hay datos duplicados. Debajo: cuántos hay, añadir otro igual al último e ir a la caja. */
function htmlEsteBloque(page, seccion) {
  return cajasDelBloque(seccion).map(({ caja, grupo: gid }) => {
    const g = GRUPOS_ANIM.find((x) => x.id === gid);
    if (!g) return '';
    const { h, sel, finos } = htmlCamposAnim(g, caja, caja.animation[gid], page);
    const hijos = caja.children ?? [];
    const ultimo = hijos[hijos.length - 1];
    const pie = `<div class="este-pie"><span>${tr('esteBloque.cuantos', { n: hijos.length })}</span>`
      + (ultimo ? `<button type="button" data-anadir-igual="${ultimo.id}">${SVG_MAS}${tr('esteBloque.anadir')}</button>` : '')
      + `<button type="button" data-sel="${caja.id}" data-ir="${gid}">${tr('esteBloque.irCaja')}</button></div>`;
    return `<section class="este-bloque" data-destino="${caja.id}" data-grupo-bloque="${gid}"><p class="este-eti" title="${tr('esteBloque.que')}">${tr('esteBloque.titulo')}</p><div class="anim-cab"><div><h3>${g.titulo}</h3></div>${sel}</div><div class="anim-cuerpo">${h}${htmlFinos(g, caja.animation[gid], finos, false)}${pie}</div></section>`;
  }).join('');
}

const normal = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function initInspector(host) {
  const subidasFondo = new Map();
  let todo = leerLS(LS_PESTANA, '') === 'todo'; // "Todo": las pestañas seguidas
  const pestanaDe = {}; // última pestaña usada con cada tipo de nodo (en memoria)
  let salto = null; // { id, nivel }: pestaña abierta por un salto (etiqueta, distintivo); vale solo mientras siga ese elemento
  let buscando = ''; // texto del buscador ('' = no se busca)
  let idDibujado = null; // id del nodo para el que está construido el panel
  let huboGesto = false; // un arrastre de tirador actualizó el panel sin reconstruirlo
  let forzar = false; // un select pidió reconstruir el panel
  const dondeElegido = new Map(); // "Dónde" de los efectos de ratón: `${id}:${grupo}` -> 'cada' | 'caja' (solo memoria: no se guarda)
  let claveSlider = null; // gesto de un slider (input range) en curso: de la primera `input` hasta `change` (soltar); todo el arrastre = 1 paso de Undo
  let contSliders = 0;
  const abiertos = new Set(); // grupos cuyo "Avanzado" el usuario abrió (se conservan al reconstruir el panel)
  const anadidos = new Set(); // campos opcionales a la vista ("grupo.clave"): los puestos y los que se añadieron con «+» (solo memoria)
  const animAbiertas = new Set(); // tarjetas de animación desplegadas (por id de grupo; se borran al cambiar de elemento)

  function selectorConFoco() {
    const activo = document.activeElement;
    if (!host.contains(activo) || activo.tagName !== 'SELECT') return null;
    const atributo = (el, a) => `[${a}="${CSS.escape(el.getAttribute(a))}"]`;
    const campo = activo.getAttributeNames().filter((a) => a.startsWith('data-')).map((a) => atributo(activo, a)).join('');
    if (!campo) return null;
    const grupos = ['data-vs', 'data-hijo', 'data-grupo-bloque', 'data-grupo'];
    const ambito = activo.closest(grupos.map((a) => `[${a}]`).join(','));
    const contexto = ambito ? atributo(ambito, grupos.find((a) => ambito.hasAttribute(a))) + ' ' : '';
    return `${contexto}select${campo}`;
  }

  function dibujar() {
    const { page, selectedId, viewMode } = getState();
    host.classList.toggle('movil', viewMode === 'mobile');
    const nodo = selectedId ? findNode(page, selectedId) : null;
    const idPrevio = idDibujado;
    const restaurarSelect = nodo?.id === idPrevio ? selectorConFoco() : null;
    if ((nodo?.id ?? null) !== idDibujado) { abiertos.clear(); anadidos.clear(); animAbiertas.clear(); buscando = ''; salto = null; }
    idDibujado = nodo?.id ?? null;
    if (!nodo) {
      host.innerHTML = `<div class="insp-cuerpo">${htmlGuia(page, viewMode)}</div>`;
      return;
    }
    const estilos = effectiveStyles(nodo, viewMode);
    const mqDe = usaMarquesina(nodo);
    const scrollPrevio = idPrevio === idDibujado ? (host.querySelector('.insp-cuerpo')?.scrollTop ?? 0) : 0;

    // ---- Cabecera fija: icono + nombre + tipo (+ modo) y las acciones ----
    let acciones = '';
    if (nodo.type !== 'page') {
      const padre = findParent(page, nodo.id);
      const i = padre.children.indexOf(nodo);
      acciones = `<div class="acciones">
        <button data-act="up" title="${tr('insp.subir')}" aria-label="${tr('insp.subir')}" ${i === 0 ? 'disabled' : ''}>${SVG_ARRIBA}</button>
        <button data-act="down" title="${tr('insp.bajar')}" aria-label="${tr('insp.bajar')}" ${i === padre.children.length - 1 ? 'disabled' : ''}>${SVG_ABAJO}</button>
        <button data-act="dup" title="${tr('insp.duplicar')}" aria-label="${tr('insp.duplicar')}">${SVG_DUPLICAR}</button>
        ${nodo.type === 'section' ? `<button data-act="mia" title="${tr('insp.guardarSeccion')}" aria-label="${tr('insp.guardarSeccion')}">${SVG_MARCADOR}</button>` : ''}
        <button data-act="del" class="borrar" title="${tr('insp.borrar')}" aria-label="${tr('insp.borrar')}">${SVG_BASURA}</button>
      </div>`;
    }
    // una línea: icono · nombre (y debajo: tipo · en <padre> · Móvil) · acciones
    const cabecera = `<header class="insp-cab"><div class="insp-fila"><span class="insp-ico" aria-hidden="true">${SVG_TIPO[mqDe ? 'marquesina' : nodo.type] ?? SVG_TIPO.section}</span>
      <div class="insp-nom"><input data-name value="${esc(nombreVisible(nodo.name))}" aria-label="${tr('insp.nombre')}" title="${tr('insp.nombre')}">
      <div class="insp-tipo">${mqDe ? tr('tipo.marquesina') : TIPO_ES[nodo.type] ?? nodo.type}${htmlPadre(page, nodo)}${viewMode === 'mobile' ? ` · <b>${tr('comun.movil')}</b>` : ''}</div></div>${acciones}</div>
      ${viewMode === 'mobile' ? `<p class="aviso-movil">${tr('insp.avisoMovil')}</p>` : ''}${htmlContexto(page, nodo, viewMode)}</header>`;

    // ---- Las 3 pestañas (Contenido / Estilo / Animación): cada pieza se añade a la que le toca ----
    const N = { contenido: '', estilo: '', movimiento: '' };
    let cima = ''; // texto, enlace e imagen del elemento: lo primero de Contenido, sin título de grupo

    // Contenido (texto, enlace, imagen, icono)
    const c = nodo.content;
    let cont = '', contAv = '', anclaH = '';
    if (nodo.type === 'page') {
      const modo = c.smoothScroll === true ? 'suave' : c.smoothScroll === false ? 'nativo' : 'auto';
      const opciones = [
        ['auto', tr('pagina.scrollAuto'), paginaUsaHistoria(nodo) ? tr('pagina.notaAuto') : tr('pagina.notaSinHistoria')],
        ['nativo', tr('pagina.scrollNativo'), tr('pagina.notaNativo')],
        ['suave', tr('pagina.scrollSuave'), tr('pagina.notaSuave')],
      ];
      const segmentos = opciones.map(([valor, nombre]) =>
        `<button type="button" data-scroll-modo="${valor}" class="${modo === valor ? 'on' : ''}" aria-pressed="${modo === valor}">${nombre}</button>`
      ).join('');
      cont += `<div class="campo"><label>${tr('tipo.titulo')}</label><input data-c="title" value="${esc(c.title)}"></div>
        <div class="ia-botones"><button type="button" data-estilos-pagina>${tr('estilosPagina.titulo')}</button></div>`;
      contAv += grupo('pagina', tr('tipo.pagina'), `<div><div class="campo v"><label id="titulo-scroll">${tr('pagina.desplazamiento')}</label>
        <div class="botones" role="group" aria-labelledby="titulo-scroll" aria-describedby="nota-scroll" data-c="smoothScroll" data-tri>${segmentos}</div></div>
        <p class="modo" id="nota-scroll" aria-live="polite">${opciones.find(([v]) => v === modo)[2]}</p></div>
        <div class="campo"><label>${tr('pagina.estilo')}</label><select data-c="estilo">${NOMBRES_ESTILO.map((k) => `<option value="${k}" ${estiloDe(nodo) === k ? 'selected' : ''}>${tr(`estilo.${k}`)}</option>`).join('')}</select></div>
        <p class="modo">${tr('pagina.notaEstilo')}</p>
        <div class="campo"><label>${tr('pagina.waFlotante')}</label><input data-c="waFlotante" inputmode="tel" maxlength="22" value="${esc(c.waFlotante ?? '')}" placeholder="50600000000"></div>
        <div class="campo"><label>${tr('pagina.waDonde')}</label><select data-c="waFlotanteDonde">${['movil', 'siempre'].map((k) => `<option value="${k}" ${(c.waFlotanteDonde ?? 'movil') === k ? 'selected' : ''}>${tr(`pagina.wa_${k}`)}</option>`).join('')}</select></div>
        <p class="modo">${tr('pagina.notaWa')}</p>`) + grupo('seo', tr('pagina.seo'), `<div class="campo v"><label>${tr('pagina.descripcion')}</label><textarea data-c="description" rows="3" maxlength="500" placeholder="${tr('pagina.descripcionEj')}">${esc(c.description)}</textarea></div>
        <p class="modo">${tr('pagina.notaDescripcion')}</p>
        <div class="campo"><label>${tr('pagina.ogImage')}</label><input data-c="ogImage" value="${esc(c.ogImage)}" placeholder="https://..."></div>
        <p class="modo">${tr('pagina.notaOg')}</p>
        <div class="campo"><label>${tr('pagina.idioma')}</label><input data-c="lang" list="idiomas-pagina" maxlength="12" value="${esc(c.lang)}" placeholder="es"><datalist id="idiomas-pagina"><option value="es"><option value="en"><option value="pt"><option value="fr"><option value="de"><option value="it"><option value="ca"></datalist></div>
        <p class="modo">${tr('pagina.notaIdioma')}</p>`);
    }
    // Reserva rápida por WhatsApp (core/reserva.js): número y principio del mensaje. Los campos y el botón son sus hijos.
    const rsvDe = usaReserva(nodo);
    if (rsvDe) cont += `<div class="campo"><label>${tr('rsv.numero')}</label><input data-rsv="numero" inputmode="tel" maxlength="22" value="${esc(rsvDe.numero)}"></div>
        <div class="campo v"><label>${tr('rsv.mensaje')}</label><input data-rsv="mensaje" maxlength="120" value="${esc(rsvDe.mensaje)}"></div>
        <p class="modo">${tr('rsv.nota')}</p>`;
    if (nodo.type === 'icon') {
      const botones = Object.entries(ICONOS).map(([k, ic]) => `<button type="button" data-icono="${k}" title="${esc(ic.t)}" aria-label="${esc(ic.t)}" aria-pressed="${c.name === k}" class="${c.name === k ? 'on' : ''}">${iconoSvg(k, 18)}</button>`).join('');
      cont += `<div class="campo"><label>${tr('tipo.icono')}</label></div><div class="icono-grid" role="group" aria-label="${tr('insp.elegirIcono')}">${botones}</div>`;
    }
    if (TIPOS_TEXTO.includes(nodo.type)) cima += `<div class="campo v"><label for="insp-texto">${tr('tipo.texto')}</label><textarea data-c="text" id="insp-texto" rows="3">${esc(c.text)}</textarea></div>`;
    if (nodo.type === 'heading') {
      cima += `<div class="campo"><label>${tr('insp.nivel')}</label><select data-c="level" data-num>${[1, 2, 3, 4].map((n) => `<option value="${n}" ${+c.level === n ? 'selected' : ''}>H${n}</option>`).join('')}</select></div>`;
    }
    if (nodo.type === 'button') cima += `<div class="campo"><label for="insp-enlace">${tr('insp.enlace')}</label><input data-c="href" id="insp-enlace" value="${esc(c.href)}" placeholder="https://wa.me/506..."></div>`;
    if (nodo.type === 'image') {
      cima += `<div class="img-pick">${c.src ? `<img src="${esc(srcSeguro(c.src))}" alt="">` : ''}<label class="subir">${SVG_TIPO.image}${tr('insp.cambiarImagen')}<input type="file" accept="image/*" data-file class="oculto"></label></div>
        <p class="fondo-msg" data-img-msg ${imagenPesada(c.src) ? '' : 'hidden'}>${imagenPesada(c.src) ? avisoHtml(tr('imagen.pesada', { mb: pesoMB(c.src) })) : ''}</p>
        <div class="campo v"><label>${tr('insp.pegaUrl')}</label><input data-c="src" value="${esc(c.src?.startsWith('data:') ? '' : c.src)}" placeholder="${c.src?.startsWith('data:') ? tr('insp.imagenSubida') : 'https://...'}"></div>
        <div class="campo v"><label>${tr('insp.alt')}</label><input data-c="alt" value="${esc(c.alt)}"></div>`;
    }
    if (nodo.type === 'section' && nodo.animation?.scene?.steps) cima += `<button type="button" class="ir-escena" data-ir="scene">${SVG_ESCENA}${tr('escena.editar', { n: pasosEscena(nodo) })}</button>`;
    // Ancla: en secciones (o si ya tiene una); en cajas, al final de Contenido con «+ Ancla» (core/contexto.js)
    const masChips = { contenido: [], estilo: [], movimiento: [] }; // «+ Nombre» de lo raro, al final de su pestaña
    const ofertaAncla = (nodo.type === 'section' || nodo.type === 'container') && ofreceEstilo('ancla', nodo, { enUso: !!c.anchor });
    if (ofertaAncla === 'mas' && !anadidos.has('grupo.ancla')) masChips.contenido.push(['grupo.ancla', tr('ancla.titulo')]);
    else if (ofertaAncla) {
      anclaH = grupo('ancla', tr('ancla.titulo'), `<div class="campo"><label>${tr('ancla.id')}</label><input data-anchor value="${esc(c.anchor)}" placeholder="${tr('ancla.ejemplo')}"></div>
        <p class="modo" data-aviso-ancla>${avisoAncla(page, nodo, c.anchor ?? '')}</p>`);
    }
    let iaPage = '';
    if (nodo.type === 'page') {
      iaPage = grupo('ia', tr('ia.titulo'), `<p class="modo">${tr('ia.ayuda')}</p>
        <div class="ia-botones"><button type="button" data-ia="copiar">${SVG_COPIAR} ${tr('ia.copiar')}</button><button type="button" data-ia="enlace">${SVG_ENLACE} ${tr('ia.copiarEnlace')}</button><button type="button" data-ia="pegar">${SVG_PEGAR} ${tr('ia.pegar')}</button></div>`);
    }
    // Menú hamburguesa en móvil: en cualquier sección que parezca una barra (por su forma o su nombre) o que ya lo tenga
    if (nodo.type === 'section' && (c.menuMovil === true || pareceBarra(nodo))) {
      contAv += grupo('menu', tr('menu.titulo'), `<div class="campo"><label>${tr('menu.campo')}</label><select data-c="menuMovil" data-bool><option value="no" ${c.menuMovil ? '' : 'selected'}>${tr('comun.no')}</option><option value="si" ${c.menuMovil ? 'selected' : ''}>${tr('comun.si')}</option></select></div>
        ${ayuda(tr('menu.nota'))}`);
    }

    // El nodo page NO usa pestañas: vista plana con todo seguido (Contenido, Página, IA y luego los grupos de estilo en orden)
    const planoPage = nodo.type === 'page';
    let planoCab = '', planoEstilos = '';
    if (planoPage) planoCab = (cont ? grupo('contenido', tr('insp.contenido'), cont) : '') + contAv + iaPage;

    const cinta = cintaDeSeccion(nodo);
    if (mqDe || cinta) {
      const mandos = htmlMarq(mqDe ?? usaMarquesina(cinta), abiertos.has('Marquesina'));
      N.movimiento += grupo('marquesina', tr('tipo.marquesina'), cinta ? `<div data-destino="${cinta.id}">${mandos}</div>` : mandos);
    }

    // ---- Estilos: cada grupo va ENTERO a la pestaña que dice su `acordeon` en fields.js ----
    const tarjetas = {}; // Animación: id de grupo -> HTML de su tarjeta (se montan por categorías)
    let gruposCont = ''; // grupos de fields.js que viven en Contenido
    // Superponer: para decidir qué campos se ven cuenta como una disposición más ('apilar'); flex y columnas quedan guardados sin usarse
    const estilosCuando = apila(nodo, estilos) ? { ...estilos, display: 'apilar' } : estilos;
    const padreNodo = findParent(page, nodo.id);
    const tira = cinta ?? (mqDe && nodo);
    const borde = tira?.content?.marquesina?.ancho === 'borde';
    const mostrarAncho = tira && (borde || anchoDeCinta(cinta ? nodo : padreNodo, viewMode === 'mobile'));
    const estPadre = padreNodo && effectiveStyles(padreNodo, viewMode);
    const enApilado = padreNodo && apila(padreNodo, estPadre);
    const enRejilla = padreNodo && !enApilado && estPadre.display === 'grid' && !usaCarrusel(padreNodo) && !usaMarquesina(padreNodo) && !padreNodo.animation?.scene?.steps;
    for (const g of GRUPOS) {
      if (!g.tipos.includes(nodo.type)) continue;
      // Contexto (core/contexto.js): "Fijo" solo en la barra (Esencial) o en secciones y cajas (Completo); imagen de fondo en
      // secciones y tarjetas (Esencial). Lo que ya está puesto se ve siempre.
      const enUsoE = g.campos.some((f) => f.key && (f.key in nodo.styles.base || f.key in nodo.styles.mobile));
      const oferta = ofreceEstilo(g.id, nodo, { padre: padreNodo, enUso: enUsoE, arriba: page.children.indexOf(nodo) >= 0 && page.children.indexOf(nodo) < 2 });
      if (!oferta) continue;
      if (oferta === 'mas' && !anadidos.has(`grupo.${g.id}`) && !planoPage) {
        const pest = (typeof g.acordeon === 'function' ? g.acordeon(nodo.type) : g.acordeon) ?? 'estilo';
        masChips[pest].push([`grupo.${g.id}`, g.titulo]);
        continue;
      }
      const ofrecidos = g.campos.filter((f) => (!f.tipos || f.tipos.includes(nodo.type)) && (!f.cuando || f.cuando(estilosCuando))
        && !(mqDe && borde && ['width', 'maxWidth', 'margin'].includes(f.key)));
      // Campos opcionales (fields.js): se ven si ya tienen valor o si se añadieron con «+»; los demás quedan como «+ Nombre» al final.
      // Una vez a la vista no se esconden mientras el elemento siga elegido (vaciar el campo no lo hace desaparecer bajo el cursor).
      const porAnadir = [];
      const visibles = ofrecidos.filter((f) => {
        if (!esOpcional(f, nodo.type)) return true;
        const k = `${g.id}.${f.key}`;
        if (anadidos.has(k) || clavesCampo(f).some((c) => c in nodo.styles.base || c in nodo.styles.mobile)) { anadidos.add(k); return true; }
        porAnadir.push(f);
        return false;
      });
      const acordeon = (typeof g.acordeon === 'function' ? g.acordeon(nodo.type) : g.acordeon) ?? 'estilo'; // el grupo entero vive en UNA pestaña
      let G = ''; // HTML de este grupo
      if (g.id === 'fondo' && cinta) G += htmlBordeCinta(cinta, viewMode);
      if (g.id === 'medidas' && mostrarAncho) {
        const opcion = (valor, texto, activo) => `<button type="button" data-ancho-cinta="${valor}" aria-pressed="${activo}" class="${activo ? 'on' : ''}">${texto}</button>`;
        G += `<div class="campo ctl" data-destino="${tira.id}"><label>${tr('mq.ancho')}</label><div class="botones">${opcion('contenido', tr('insp.contenido'), !borde)}${opcion('borde', tr('mq.borde'), borde)}</div></div>`;
      }
      const conControl = []; // campos con control visual: su valor CSS crudo va en "Escribir el valor a mano" al final del grupo
      for (const f of visibles) {
        const v = estilos[f.key] ?? '';
        const ov = viewMode === 'mobile' && f.key in nodo.styles.mobile; // en móvil: ¿tiene valor propio?
        let h = '';
        if (f.kind === 'fondoImagen') {
          const quitar = htmlQuitar('data-ctl="fondoImagen" data-val=""', viewMode === 'mobile', !(v || ov));
          h = `<div class="campo ctl campo-img">${etiqueta(tr('tipo.imagen'), ov)}<div class="img-pick">${v ? `<img src="${esc(srcSeguro(v))}" alt="">` : ''}<label class="subir">${SVG_TIPO.image}${v ? tr('insp.cambiarImagen') : tr('insp.subirImagen')}<input type="file" accept="image/*" data-fondo-file class="oculto"></label></div>${quitar}</div>` +
            `<div class="campo v"><label>${tr('insp.pegaUrl')}</label><input data-fondo-url value="${esc(v.startsWith('data:') ? '' : v)}" placeholder="${v.startsWith('data:') ? tr('insp.imagenSubida') : 'https://…'}"></div>` +
            '<p class="fondo-msg" data-fondo-msg hidden></p>';
        } else if (f.kind === 'iconoTamano') {
          const px = parseFloat(v) || TAMANO_ICONO_DEFECTO; // efectivo (en móvil: ya mezclado con escritorio)
          const tieneValor = viewMode === 'mobile' ? ov : f.key in nodo.styles.base;
          const preset = TAMANOS_ICONO.includes(px) && (v === '' || /^\d+(\.\d+)?px$/.test(String(v)));
          const bs = TAMANOS_ICONO.map((t) => `<button type="button" data-isz="${t}" class="${preset && t === px ? 'on' : ''}">${t}</button>`).join('');
          const quitar = tieneValor ? htmlQuitar('data-isz=""', viewMode === 'mobile') : '';
          h = `<div class="campo ctl">${etiqueta(f.label, ov)}<div class="botones${viewMode === 'mobile' && !ov ? ' heredado' : ''}">${bs}<button type="button" class="otro ${preset ? '' : 'on'}" data-isz-otro title="${tr('insp.otroTam')}"><span class="sr">${tr('insp.otro')}</span></button></div>${quitar}</div>`
            + `<div class="campo" data-isz-fila${preset ? ' hidden' : ''}><label>${tr('insp.tamPx')}</label><span class="num"><input type="number" min="4" max="512" step="1" data-isz-num value="${Math.round(px)}"><i>px</i></span></div>`;
        } else if (f.kind === 'fondoCapa') {
          const n = capaValida(v) ?? 0;
          const quitar = ov || (viewMode !== 'mobile' && f.key in nodo.styles.base) ? htmlQuitar('data-ctl="fondoCapa" data-val=""', viewMode === 'mobile') : '';
          h = `<div class="campo rango${quitar ? ' ctl' : ''}">${etiqueta(f.label, ov)}<span class="rango-fila"><input type="range" min="0" max="80" step="1" data-capa value="${n}"><output data-capa-out>${n}%</output></span>${quitar}</div>`;
        } else if (f.kind === 'sombra') {
          h = htmlSombra(f, v, viewMode, ov, viewMode === 'mobile' ? ov : f.key in nodo.styles.base, nodo);
        } else if (KINDS_BOTONES.includes(f.kind)) {
          const tieneValor = viewMode === 'mobile' ? ov : f.key in nodo.styles.base;
          h = htmlControl(f, v, viewMode, ov, tieneValor);
        } else if (f.kind === 'estiloBoton') {
          // Mira background, color y border a la vez; sin "Valor CSS exacto" (sus campos crudos son Fondo, Color y Borde, más abajo)
          const dest = viewMode === 'mobile' ? nodo.styles.mobile : nodo.styles.base;
          const tieneValor = ['background', 'color', 'border'].some((k) => k in dest);
          h = htmlControl(f, { background: estilos.background, color: estilos.color, border: estilos.border }, viewMode, viewMode === 'mobile' && tieneValor, tieneValor);
        } else if (KINDS_CONTROL.includes(f.kind)) {
          // Tamaño de botón mira padding y fontSize a la vez; los demás, su propia clave
          const claves = (f.crudos ?? [{ key: f.key }]).map((c) => c.key);
          const dest = viewMode === 'mobile' ? nodo.styles.mobile : nodo.styles.base;
          const tieneValor = claves.some((k) => k in dest);
          const ovC = viewMode === 'mobile' && tieneValor;
          const vC = f.kind === 'tamanoBoton' ? { padding: estilos.padding, fontSize: estilos.fontSize } : v;
          h = htmlControl(f, vC, viewMode, ovC, tieneValor);
          conControl.push({ f, v, ov: ovC, personalizado: modeloControl(f, vC, viewMode).personalizado, estilos });
        } else if (f.kind === 'mover') {
          // Celda de la cuadrícula: plegada salvo que ya tenga una celda propia
          const celdaPropia = CLAVES_CELDA.some((k) => k in (viewMode === 'mobile' ? nodo.styles.mobile : nodo.styles.base));
          h = enApilado ? htmlPuntos(estilos) : enRejilla ? htmlPuntos(estilos, true) + `<details class="avanzado celda-det" data-g="celda"${celdaPropia || abiertos.has('celda') ? ' open' : ''}><summary>${tr('celda.plegado')}</summary>${htmlCelda(nodo, estilos, padreNodo, viewMode === 'mobile')}</details>` : nodo.type === 'container' ? '' : htmlMover();
        } else if (f.kind === 'bordes') {
          const { valor, lados } = leerBordes(estilos);
          const ovB = viewMode === 'mobile' && ['border', ...LADOS_BORDE].some((k) => k in nodo.styles.mobile);
          const nombres = ['comun.arriba', 'comun.derecha', 'comun.abajo', 'comun.izquierda'];
          const control = mqDe && htmlBordeCinta(nodo, viewMode);
          if (control) conControl.push({ f, estilos: { border: valor }, ov: ovB });
          h = (control || htmlTexto(f.key, valor, f.placeholder, f.label, ovB))
            + `<div class="campo campo-lados"><label>${tr('campo.bordeLados')}</label><div class="botones" data-bordes="${lados.map(Number).join('')}">`
            + lados.map((on, i) => `<button type="button" data-borde-lado="${i}" class="lado l${i}${on ? ' on' : ''}" aria-pressed="${on}" title="${tr(nombres[i])}" aria-label="${tr('campo.borde')}: ${tr(nombres[i])}"><i></i></button>`).join('') + '</div></div>';
        } else if (f.kind === 'cruceta') {
          const dest = viewMode === 'mobile' ? nodo.styles.mobile : nodo.styles.base;
          const tieneValor = clavesCruceta(f.key).some((k) => k in dest);
          const ovC = viewMode === 'mobile' && tieneValor;
          const quitar = tieneValor ? htmlQuitar(`data-cruz-quitar="${f.key}"`, viewMode === 'mobile') : '';
          const cruz = `<div class="campo v campo-cruceta">${etiqueta(f.label, ovC)}${htmlCruceta(f.key, estilos, viewMode === 'mobile' && !ovC)}${quitar}</div>`;
          const enAMano = f.aMano?.includes(nodo.type); // dentro de "a mano" (abierto si ya tiene valor, para que se encuentre)
          if (!enAMano) h = cruz;
          conControl.push({ f, v, ov: ovC, personalizado: !!enAMano && tieneValor, estilos, cruz: enAMano ? cruz : '' });
        } else if (f.kind === 'nota') {
          h = `<p class="modo">${f.texto}</p>`;
        } else if (f.kind === 'select') {
          // En móvil, un select cuyo '' es un valor real (vacioMovil) separa dos cosas: '' = "Igual que escritorio"
          // (sin override) y el valor explícito (ej. static) = "Normal en móvil". El valor mostrado es solo el override móvil.
          let opciones = f.options, vSel = v;
          if (viewMode === 'mobile' && f.vacioMovil) {
            opciones = [['', tr('insp.igualDeskOpcion')], [f.vacioMovil, f.vacioTexto ?? f.options[0][1]], ...f.options.slice(1)];
            vSel = nodo.styles.mobile[f.key] ?? '';
          }
          if (f.key === 'display' && admiteApilar(nodo)) { // "Superpuestos" no es un display: es la clave propia `apilar`
            opciones = [...opciones, ['apilar', tr('apilar.opcion')]];
            const a = viewMode === 'mobile' ? nodo.styles.mobile.apilar : estilos.apilar;
            if (a === 'si') vSel = 'apilar';
            else if (viewMode === 'mobile' && a === 'no' && !vSel) vSel = f.vacioMovil;
          }
          const opts = opciones.map(([val, txt]) => `<option value="${esc(val)}" ${val === String(vSel) ? 'selected' : ''}>${txt}</option>`).join('');
          h = `<div class="campo">${etiqueta(f.label, ov)}<select data-s="${f.key}">${opts}</select></div>`;
        } else if (f.kind === 'color') {
          const av = avisoCss(f.key, v);
          h = `<div class="campo">${etiqueta(f.label, ov)}<span class="color"><input type="color" data-pick="${f.key}" class="${aHex(v) ? '' : 'sin-valor'}" value="${aHex(v) ?? '#000000'}" aria-label="${tr('insp.elegirColor')} ${esc(f.label)}"><input data-s="${f.key}" class="${av ? 'invalido' : ''}" value="${esc(v)}" placeholder="${esc(ejemplo('#ffffff'))}"></span></div><p class="aviso-css" data-aviso-css${av ? '' : ' hidden'}>${av ? avisoHtml(av) : ''}</p>`;
        } else {
          h = htmlTexto(f.key, v, f.placeholder, f.label, ov);
        }
        // cada campo, su fila (etiqueta a la izquierda); los opcionales van envueltos para poder llevarles el foco al añadirlos
        G += esOpcional(f, nodo.type) && h ? `<div class="opc" data-opc="${g.id}.${f.key}">${h}</div>` : h;
      }
      if (conControl.length) {
        // campos de texto crudos de cada control (tamanoBoton tiene dos: padding y fontSize)
        const crudosDe = (c) => (c.f.crudos ?? [{ key: c.f.key, label: c.f.crudo ?? c.f.label, placeholder: c.f.placeholder }])
          .map((r) => ({ ...r, v: c.estilos[r.key] ?? '', ov: c.f.kind === 'bordes' ? c.ov : viewMode === 'mobile' && r.key in nodo.styles.mobile }));
        const abrir = abiertos.has(g.titulo) || conControl.some((c) => c.personalizado || crudosDe(c).some((r) => avisoCss(r.key, r.v)));
        G += `<details class="avanzado" data-g="${esc(g.titulo)}"${abrir ? ' open' : ''}><summary>${tr('insp.aMano')}</summary>` +
          // botones: la cruceta vive aquí (arriba ya tienen Chico / Mediano / Grande)
          conControl.map((c) => (c.cruz ?? '') + (c.f.kind === 'tamanoBoton' ? `<div class="campo v campo-cruceta">${etiqueta(tr('campo.padding'), c.ov)}${htmlCruceta('padding', c.estilos, viewMode === 'mobile' && !c.ov)}</div>` : '') + crudosDe(c).map((r) => htmlTexto(r.key, r.v, r.placeholder, r.label, r.ov)).join('')).join('') + '</details>';
      }
      if (porAnadir.length) G += `<div class="anadir-campos">${porAnadir.map((f) => `<button type="button" data-anadir="${g.id}.${f.key}">+ ${f.anadir ?? f.label}</button>`).join('')}</div>`;
      if (!G) continue;
      if (planoPage) planoEstilos += grupo(g.id, g.titulo, G); // vista plana: todos los grupos seguidos
      else if (acordeon === 'movimiento') tarjetas[g.id] = grupo(g.id, g.titulo, G);
      else if (acordeon === 'contenido') gruposCont = (g.id === 'pegado' ? grupo(g.id, g.titulo, G) + gruposCont : gruposCont + grupo(g.id, g.titulo, G));
      else N.estilo += grupo(g.id, g.titulo, G);
    }

    // ---- Animaciones (los grupos viven en src/animations/) ----
    // Cada efecto, UNA tarjeta: puesta, se ve en una línea (título · efecto · ▶ · ×) y se despliega con un clic; dentro, sus
    // mandos (Velocidad, Empieza después…) y «Ajustes finos ▸». Lo raro sin poner va al final como «+ Nombre» (core/orden.js).
    for (const g of GRUPOS_ANIM) {
      if (!g.tipos.includes(nodo.type)) continue;
      // "Paso de escena" solo se ofrece a hijos directos de una escena (o si ya lo tienen puesto)
      if (g.soloEnEscena && !nodo.animation?.[g.id] && !findParent(page, nodo.id)?.animation?.scene?.steps) continue;
      // "Categoría del filtro" solo dentro de una galería con filtro (o si ya la tiene puesta)
      if (g.soloEnFiltro && !nodo.animation?.[g.id] && !usaFiltro(findParent(page, nodo.id))) continue;
      const enUsoG = Array.isArray(nodo.animation?.[g.id]) ? nodo.animation[g.id].length > 0 : !!nodo.animation?.[g.id];
      // Contexto (core/contexto.js): efectos de lista solo en cajas con una lista (y uno a la vez), la escena vieja solo si está
      // puesta; parallax en un texto o arrastrar un título, al final. Lo puesto se ve siempre.
      const oferta = enUsoG || ofreceAnim(g.id, nodo, { padre: findParent(page, nodo.id) });
      if (!oferta) continue;
      if (!enUsoG && (oferta === 'mas' || GRUPOS_MAS.has(g.id)) && !anadidos.has(`anim.${g.id}`)) {
        masChips.movimiento.push([`anim.${g.id}`, g.propio ? tr('estados.titulo') : g.titulo]);
        continue;
      }
      if (g.propio) { tarjetas[g.id] = grupo(g.id, tr('estados.titulo'), htmlEstados(nodo, getState().verEstado)); continue; } // los estados tienen su propia sección
      let datos = nodo.animation?.[g.id]; // undefined = grupo apagado
      let h = ''; // lo que va dentro de la tarjeta antes de los campos
      // "Dónde": en una caja con una fila o lista de cosas iguales (enlaces, fotos, iconos, tarjetas), los efectos de ratón se
      // pueden poner en CADA uno (lo normal) o en la caja entera. Con "cada", la tarjeta lee y escribe los de los hijos.
      let reparto = '';
      const rep = GRUPOS_REPARTO.includes(g.id) ? hijosReparto(nodo) : null;
      if (rep && GRUPOS_ANIM.find((x) => x.id === g.id).tipos.includes(rep.tipo)) {
        const donde = dondeElegido.get(`${nodo.id}:${g.id}`) ?? (datos ? 'caja' : 'cada');
        h += `<div class="campo"><label>${tr('reparto.donde')}</label><select data-donde="${g.id}">`
          + `<option value="cada"${donde === 'cada' ? ' selected' : ''}>${tr(`reparto.cada_${rep.tipo}`, { n: rep.hijos.length })}</option>`
          + `<option value="caja"${donde === 'caja' ? ' selected' : ''}>${tr('reparto.caja')}</option></select></div>`;
        if (donde === 'cada') {
          const dh = datosDeHijos(rep.hijos, g.id);
          if (!dh.iguales) h += `<p class="modo">${SVG_AVISO} ${tr('reparto.distintos')}</p>`;
          if (datos) h += `<p class="modo">${SVG_AVISO} ${tr('reparto.cajaTambien')}</p>`;
          datos = dh.datos;
          reparto = ` data-reparto="${rep.hijos.map((x) => x.id).join(',')}"`;
        }
      }
      if (g.id === 'scene' && datos) h += htmlPasosEscena(nodo);
      if (g.soloEnEscena && !findParent(page, nodo.id)?.animation?.scene?.steps) h += `<p class="modo">${SVG_AVISO}${tr('escena.sinEscena')}</p>`;
      if (g.soloEnFiltro) { // qué categorías hay ya en la galería, para no escribir "Logo" en una y "Logos" en otra
        const padreF = findParent(page, nodo.id);
        if (!usaFiltro(padreF)) h += `<p class="modo">${SVG_AVISO}${tr('filtroitem.sinFiltro')}</p>`;
        else h += `<p class="modo">${categorias(padreF).length ? tr('filtroitem.hay') + ' ' + esc(categorias(padreF).map((c) => c.texto).join(', ')) : tr('filtroitem.ninguna')}</p>`;
      }
      // Parallax: si un ancestro tiene scroll real (overflow auto/scroll) el efecto nativo no se mueve ahí (solo se avisa)
      if (g.id === 'parallax' && datos?.effect && ancestrosConScroll(page, nodo.id, viewMode).length) {
        h += `<p class="modo aviso-parallax">${SVG_AVISO} ${tr('insp.notaParallax')}</p>`;
      }
      const cf = htmlCamposAnim(g, nodo, datos, page);
      const cuerpo = h + cf.h + tiemposDe(g, datos, nodo).map((que) => htmlTiempo(g, que, datos)).join('')
        + htmlFinos(g, datos, cf.finos, abiertos.has(`anim.${g.id}`)) + (g.id === 'scene' && datos ? ayuda(tr('escena.nota')) : '');
      const abierta = !!datos && animAbiertas.has(g.id);
      const que = esc(tr(`que.${g.id}`));
      const titulo = datos && cuerpo
        ? `<button type="button" class="anim-tit" data-plegar="${g.id}" aria-expanded="${abierta}" title="${que}">${SVG_PLEGAR}<h3>${g.titulo}</h3></button>`
        : `<div class="anim-tit" title="${que}"><h3>${g.titulo}</h3></div>`;
      const ver = datos && !reparto && VISIBLES.includes(g.id) ? `<button type="button" class="anim-ver" data-ver-anim="${g.id}" title="${tr('anim.verAqui')}" aria-label="${tr('anim.verAqui')}">${SVG_PLAY}</button>` : '';
      const quitar = datos ? htmlQuitar(`data-quitar="${g.id}"`, false) : '';
      tarjetas[g.id] = `<section class="anim${datos ? ' on' : ''}${abierta ? ' abierta' : ''}" data-grupo="${g.id}"${reparto} data-kw="${esc(kw(g.id))}"><div class="anim-cab">${titulo}${cf.sel}${ver}${quitar}</div>${cuerpo ? `<div class="anim-cuerpo"${datos && !abierta ? ' hidden' : ''}>${cuerpo}</div>` : ''}</section>`;
    }
    // Atajos (recetas de un clic): arriba de todo; solo rellenan las tarjetas de abajo (ui/recetas.js)
    N.movimiento += htmlAtajos(nodo);
    for (const [cat, ids] of CATEGORIAS) {
      const dentro = ids.map((k) => tarjetas[k] ?? '').join('');
      if (dentro) N.movimiento += `<h4 class="cat">${tr(`cat.${cat}`)}</h4>${dentro}`;
    }
    // lo raro sin poner: «+ Nombre» al final de cada pestaña (no escribe nada: solo enseña su tarjeta o su grupo)
    // cada «+» lleva las palabras de su grupo: el buscador también lo encuentra ("sticky" → «+ Fijo al hacer scroll»)
    const htmlMas = (l) => (l.length ? `<div class="anadir-campos mas-efectos" data-mas>${l.map(([k, txt]) => `<button type="button" data-anadir="${k}" data-kw="${esc(kw(k.replace(/^(grupo|anim)\./, '')))}">+ ${txt}</button>`).join('')}</div>` : '');
    if (masChips.movimiento.length) N.movimiento += `<h4 class="cat">${tr('anim.masEfectos')}</h4>${htmlMas(masChips.movimiento)}`;
    if (nodo.type !== 'page') N.movimiento += grupo('efectos', tr('efectos.titulo'), '<div class="efectos-acciones">'
      + `<button type="button" data-efectos="copiar" title="Ctrl+Alt+C">${tr('efectos.copiar')}</button>`
      + `<button type="button" data-efectos="pegar" title="Ctrl+Alt+V">${tr('efectos.pegar')}</button>`
      + `<button type="button" data-efectos="hermanos" title="${tr('efectos.hermanosAyuda')}">${tr('efectos.hermanos')}</button>`
      + `${nodo.type === 'button' ? `<button type="button" data-efectos="recomendados" title="${tr('efectos.recomendadosAyuda')}">${tr('efectos.recomendados')}</button>` : ''}</div>`);
    if (N.movimiento) N.movimiento = `<div class="previa-aviso"><span>${tr('insp.animQuieta')}</span><button type="button" data-guia="previa">${SVG_OJO}${tr('comun.vistaPrevia')}</button></div>` + N.movimiento;
    if (nodo.type !== 'page') N.contenido += (cima || cont ? `<div class="insp-cima grupo" data-grupo="principal">${cima}${cont}</div>` : '') + gruposCont + contAv + anclaH + htmlMas(masChips.contenido);
    N.estilo += htmlMas(masChips.estilo);

    // JSON del nodo, plegado (útil para depurar); fuera de las pestañas, al final
    const { children, ...resto } = nodo;
    const jsonNodo = `<details class="json"><summary>${tr('insp.json')}</summary><pre>${esc(JSON.stringify(resto, null, 2))}</pre></details>`;

    // ---- Montaje: buscador + pestañas (fijos) y una <section> por pestaña ----
    const buscador = `<label class="buscar">${SVG_LUPA}<input type="search" data-buscar placeholder="${tr('insp.buscar')}" aria-label="${tr('insp.buscar')}" value="${esc(buscando)}"></label>`;
    let cuerpo = '', barra = '';
    if (planoPage) cuerpo = `<div class="nivel-plano" data-plano>${planoCab}${planoEstilos}${jsonNodo}</div>`;
    else {
      if (nodo.type === 'section') cuerpo += htmlEsteBloque(page, nodo); // encima del contenido de las pestañas: se ve en cualquiera
      const hay = PESTANAS.filter(([k]) => N[k]);
      const nActivos = activos(nodo, estilos).filter((a) => a.grupo !== 'fondoImagen' && !(a.grupo === 'pegado' && nodo.type === 'section')).length;
      barra = `<div class="insp-tabs" role="tablist" aria-label="${tr('insp.pestanas')}">${[...hay, ['todo', tr('insp.todo')]].map(([k, txt]) => `<button type="button" role="tab" id="insp-tab-${k}" data-tab="${k}" aria-controls="insp-nivel-${k}">${txt}${k === 'movimiento' && nActivos ? `<b class="cuenta">${nActivos}</b>` : ''}</button>`).join('')}</div>`;
      for (const [k, titulo] of hay) cuerpo += `<section class="nivel nivel-${k}" id="insp-nivel-${k}" data-nivel="${k}" role="tabpanel" aria-labelledby="insp-tab-${k}"><h2 class="nivel-t">${titulo}</h2><div class="nivel-cuerpo">${N[k]}</div></section>`;
      cuerpo += `<div class="insp-pie">${jsonNodo}</div>`;
    }
    barra = `<div class="insp-barra">${barra}${buscador}</div>`; // la lupa va a la derecha de las pestañas (se abre al pulsarla)
    host.innerHTML = cabecera + barra + `<div class="insp-cuerpo">${cuerpo}</div>`;
    const plegados = leerPlegados(); // los grupos que el usuario dejó plegados
    if (plegados.size) host.querySelectorAll('details.grupo').forEach((g) => { if (plegados.has(g.dataset.grupo)) g.open = false; });
    mostrarPestana();
    if (buscando) filtrar();
    if (scrollPrevio) host.querySelector('.insp-cuerpo').scrollTo({ top: scrollPrevio, behavior: 'instant' }); // 'instant': sin animar desde 0 (rebote)
    if (restaurarSelect) {
      const campo = [...host.querySelectorAll(restaurarSelect)].find((el) => el.getClientRects().length && !el.disabled);
      campo?.focus({ preventScroll: true });
    }
  }

  /** Pestaña que toca: "Todo", la última usada con este tipo de nodo, o Contenido. */
  function pestana() {
    if (todo || buscando) return 'todo';
    if (salto?.id === idDibujado) return salto.nivel;
    const tipo = findNode(getState().page, idDibujado)?.type;
    const p = pestanaDe[tipo] ?? 'contenido';
    return host.querySelector(`[data-nivel="${p}"]`) ? p : host.querySelector('[data-nivel]')?.dataset.nivel;
  }
  function mostrarPestana() {
    const p = pestana();
    host.classList.toggle('ver-todo', p === 'todo');
    host.querySelectorAll('[data-nivel]').forEach((n) => { n.hidden = p !== 'todo' && n.dataset.nivel !== p; });
    host.querySelectorAll('[data-tab]').forEach((b) => {
      const on = b.dataset.tab === (todo ? 'todo' : p);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
  }
  function elegirPestana(p) {
    const antes = todo;
    salto = null;
    todo = p === 'todo';
    if (todo !== antes) guardarLS(LS_PESTANA, todo ? 'todo' : '');
    if (!todo) pestanaDe[findNode(getState().page, idDibujado)?.type] = p;
    if (buscando) { buscando = ''; dibujar(); return; }
    mostrarPestana();
    host.querySelector('.insp-cuerpo').scrollTo({ top: 0, behavior: 'instant' });
  }

  /** Lleva a un grupo: abre su pestaña, lo despliega, lo centra y lo resalta un momento. */
  saltar = (id) => {
    if (buscando) { buscando = ''; dibujar(); }
    const g = host.querySelector(`[data-grupo="${id}"]`);
    if (!g) return;
    const nivel = g.closest('[data-nivel]')?.dataset.nivel;
    if (nivel && !todo) { salto = { id: idDibujado, nivel }; mostrarPestana(); }
    if (g.tagName === 'DETAILS') g.open = true;
    // una tarjeta de efecto plegada se despliega (y lo recuerda mientras siga elegido este elemento)
    const plegado = g.matches('section.anim') && g.querySelector('.anim-cuerpo[hidden]');
    if (plegado) {
      plegado.hidden = false;
      g.classList.add('abierta');
      g.querySelector('[data-plegar]')?.setAttribute('aria-expanded', 'true');
      animAbiertas.add(id);
    }
    const cuerpo = host.querySelector('.insp-cuerpo');
    cuerpo.scrollTo({ top: cuerpo.scrollTop + g.getBoundingClientRect().top - cuerpo.getBoundingClientRect().top - 12, behavior: 'instant' });
    g.classList.remove('destello');
    void g.offsetWidth; // reinicia la animación del resalte
    g.classList.add('destello');
  };

  /** Buscador: deja solo los grupos cuyo texto (o sus palabras clave) contiene lo escrito. */
  function filtrar() {
    const q = normal(buscando).trim();
    mostrarPestana();
    let n = 0;
    host.querySelectorAll('[data-grupo]').forEach((g) => {
      const si = !q || normal(g.textContent + ' ' + (g.dataset.kw ?? '')).includes(q);
      g.hidden = !si;
      if (si) n++;
      if (si && q && g.tagName === 'DETAILS') g.open = true;
    });
    // lo que aún no está puesto (los «+» de "Más efectos" y de cada pestaña) también se encuentra
    host.querySelectorAll('[data-mas] [data-anadir]').forEach((b) => {
      const si = !q || normal(b.textContent + ' ' + (b.dataset.kw ?? '')).includes(q);
      b.hidden = !si;
      if (si && q) n++;
    });
    host.querySelectorAll('[data-mas]').forEach((m) => { m.hidden = !!q && !m.querySelector('[data-anadir]:not([hidden])'); });
    host.querySelectorAll('.cat, .previa-aviso, .insp-pie').forEach((e) => { e.hidden = !!q; });
    host.querySelectorAll('[data-nivel]').forEach((e) => { e.hidden = !!q && !e.querySelector('[data-grupo]:not([hidden]), [data-mas]:not([hidden])'); });
    let vacio = host.querySelector('.sin-resultados');
    if (!n && q) {
      if (!vacio) { vacio = document.createElement('p'); vacio.className = 'sin-resultados modo'; host.querySelector('.insp-cuerpo').prepend(vacio); }
      vacio.textContent = tr('insp.sinResultados', { q: buscando });
    } else vacio?.remove();
  }

  /** × de una etiqueta "Activo aquí": apaga ese grupo (un paso de Undo). */
  function quitarActivo(id, g) {
    const { page, viewMode } = getState();
    const nodo = findNode(page, id);
    if (!nodo) return;
    forzar = true;
    if (g === 'pegado') setPosicion(id, viewMode === 'mobile' && nodo.styles.base.position === 'sticky' ? 'static' : '');
    else setAnimation(id, g, GRUPOS_ANIM.find((x) => x.id === g).principal, '');
    toast(tr(viewMode === 'mobile' && g !== 'pegado' ? 'activo.quitadoTodo' : 'activo.quitado'));
  }

  /** A quién escribe un mando de la tarjeta: los hijos ("Dónde: cada uno"), la caja de "Este bloque" o el elemento. */
  const destinos = (el) => el.closest('section.anim[data-reparto]')?.dataset.reparto?.split(',')
    ?? (el.closest('[data-destino]') ? [el.closest('[data-destino]').dataset.destino] : [idDibujado]);

  /** Pone un tiempo con nombre (Lenta, Un poco, Poca…) en el grupo: un paso de Deshacer, también en varios hijos. */
  function ponerTiempo(el, ref, nombre) {
    const [gid, que] = ref.split('.');
    const ids = destinos(el);
    forzar = true;
    mutate((page) => { for (const i of ids) { const n = findNode(page, i); if (n) ponerTiempoGrupo(n, gid, que, nombre); } });
  }

  /** «Otro» de un mando de tiempo: abre «Ajustes finos» de su tarjeta y deja el cursor en los segundos (no escribe nada). */
  function abrirFino(ref) {
    const [gid, clave] = ref.split('.');
    abiertos.add(`anim.${gid}`);
    const det = host.querySelector(`details[data-g="anim.${gid}"]`);
    if (det) det.open = true;
    det?.querySelector(`[data-a="${gid}.${clave}"]`)?.focus();
  }

  /** "Otro": abre "Escribir el valor a mano" y deja el cursor en el campo de texto de esa propiedad (no escribe nada).
   *  (Estilo de botón no tiene "a mano": lleva el cursor al campo Fondo de más abajo) */
  function abrirAMano(clave) {
    const campo = host.querySelector(`details.avanzado [data-s="${clave}"]`) ?? (clave === 'background' ? host.querySelector('[data-s="background"]') : null);
    if (campo) { for (let det = campo.closest('details'); det; det = det.parentElement?.closest('details')) det.open = true; campo.focus(); }
  }

  // Clave de gesto del slider: la misma de la primera `input` hasta `change`. Empieza por "gesto:" -> sin tope de tiempo y sin reconstruir el panel.
  const claveDeSlider = (id) => (claveSlider ??= `gesto:rng:${id}:${++contSliders}`);

  // ---- Eventos (delegados: un solo listener para todo el panel) ----
  function cambiarBordeCinta(control, color) {
    const [id] = destinos(control);
    const { page, viewMode } = getState();
    const lineas = lineasCinta(findNode(page, id), viewMode);
    const ocultar = !color && lineas.some(l => !l.oculto);
    const cambios = Object.fromEntries(lineas.map(l => {
      const invisible = aHex(l.color) ? l.color + '00' : `color-mix(in srgb, transparent 100%, ${l.color})`;
      const tinta = ocultar ? invisible : color || l.color;
      return [l.key, `${l.trazo} ${tinta}`];
    }));
    forzar = true;
    setStyles(id, cambios);
  }

  host.addEventListener('input', (e) => {
    const t = e.target;
    const id = idDibujado;
    if (!id) return;
    if (t.dataset.buscar !== undefined) { // buscador: no toca la página; al vaciarlo se vuelve al panel normal
      const antes = buscando;
      buscando = t.value;
      if (antes && !buscando) { dibujar(); host.querySelector('[data-buscar]')?.focus(); } else filtrar();
      return;
    }
    const hijo = t.closest('[data-hijo]')?.dataset.hijo;
    if (hijo) { // pasos de la escena, desde la propia sección
      forzar = true;
      setAnimation(hijo, 'scenestep', t.dataset.hijoK, t.dataset.hijoK === 'step' ? +t.value : t.value);
      return;
    }
    // Mínimo (px) del modo Auto de Columnas: escribe repeat(auto-fit, minmax(Npx, 1fr)); no se reconstruye el panel (se pierde el foco)
    if (t.dataset.ctlMin) {
      if (+t.value > 0) setStyle(id, t.dataset.ctlMin, columnasAuto(+t.value));
      return;
    }
    if (t.dataset.mqNum !== undefined) { // Marquesina: segundos por vuelta libres (no se reconstruye el panel: se perdería el foco)
      const x = +t.value;
      if (x >= MQ_VEL_MIN && x <= MQ_VEL_MAX) setMarquesina(destinos(t)[0], { vel: x });
      return;
    }
    if (t.dataset.iszNum !== undefined) { // Icono: tamaño libre (no se reconstruye el panel: se perdería el foco)
      if (+t.value > 0) setIconSize(id, Math.min(512, +t.value));
      return;
    }
    if (t.dataset.sh !== undefined) { // Sombra: números, color y opacidad -> un solo valor (no se reconstruye el panel: se perdería el foco)
      const ed = t.closest('[data-sombra-ed]');
      const g = (k) => ed.querySelector(`[data-sh="${k}"]`)?.value;
      if (t.dataset.sh === 'alfa') ed.querySelector('[data-sh-out]').textContent = `${t.value}%`;
      const valorSombra = armarSombra({ x: g('x'), y: g('y'), blur: g('blur'), spread: g('spread') ?? 0, hex: g('hex'), alfa: (+g('alfa')) / 100 });
      if (t.type === 'range') setEstilosGesto(id, { sombra: valorSombra }, [], claveDeSlider(id)); // slider: gesto (no reconstruye el panel hasta soltar)
      else setStyle(id, 'sombra', valorSombra);
      return;
    }
    if (t.dataset.ctlLista) { // control dibujado como lista (sus botones no cabían): lo mismo que pulsar el botón de esa opción
      if (t.value === OTRO_LISTA) { abrirAMano(t.dataset.ctlLista); return; }
      forzar = true;
      setStyle(id, t.dataset.ctlLista, t.value);
      return;
    }
    if (t.dataset.shLista !== undefined) { // Sombra: un preset, o "Personalizada" (si no hay sombra escribe una de partida; si ya hay, lleva el cursor al primer número)
      if (t.value === SOMBRA_LISTA_PERS) {
        const ed = host.querySelector('[data-sombra-ed] [data-sh="x"]');
        if (ed) { ed.focus(); return; }
        forzar = true; setStyle(id, 'sombra', SOMBRA_PERSONALIZADA); return;
      }
      forzar = true;
      setStyle(id, 'sombra', t.value);
      return;
    }
    // Un select puede mostrar/ocultar campos: pedimos reconstruir el panel (antes del cambio)
    if (t.tagName === 'SELECT' && (t.dataset.s || t.dataset.a || t.dataset.v)) forzar = true;
    // Estados (variants): los campos viven dentro de un [data-vs] con el id del estado
    const vs = t.closest('[data-vs]')?.dataset.vs;
    if (vs) {
      const num = t.dataset.num !== undefined;
      if (t.dataset.vpick) { // el selector de color rellena la caja de texto vecina
        t.nextElementSibling.value = t.value;
        setVariantProp(id, vs, t.dataset.vpick, t.value);
      } else if (t.dataset.vp) {
        const pick = t.previousElementSibling;
        if (pick?.dataset.vpick && aHex(t.value)) pick.value = aHex(t.value);
        setVariantProp(id, vs, t.dataset.vp, num ? (t.value === '' ? '' : +t.value) : t.value.trim());
      } else if (t.dataset.v) setVariant(id, vs, t.dataset.v, num ? (t.value === '' ? '' : +t.value) : t.value);
      return;
    }
    if (t.dataset.anchor !== undefined) {
      // Ancla: solo se guarda si es válida (o vacía); siempre se muestra el aviso
      const v = t.value.trim();
      const { page } = getState();
      const aviso = host.querySelector('[data-aviso-ancla]');
      if (aviso) aviso.innerHTML = avisoAncla(page, findNode(page, id), v);
      if (v === '' || anchorValido(v)) setContent(id, 'anchor', v || undefined);
      return;
    }
    if (t.dataset.fondoUrl !== undefined) { setStyle(id, 'fondoImagen', t.value.trim()); return; }
    if (t.dataset.capa !== undefined) { // deslizador de la capa oscura: muestra el valor y guarda
      host.querySelector('[data-capa-out]').textContent = `${t.value}%`;
      setEstilosGesto(id, { fondoCapa: t.value }, [], claveDeSlider(id)); // slider: gesto (no reconstruye el panel hasta soltar)
      return;
    }
    if (t.dataset.name !== undefined) setName(id, t.value);
    else if (t.dataset.donde) { // "Dónde" (la caja o cada uno): solo cambia lo que enseña la tarjeta; no escribe nada
      dondeElegido.set(`${id}:${t.dataset.donde}`, t.value);
      dibujar();
    } else if (t.dataset.animTLista) { // mando de tiempo dibujado como lista
      if (t.value === OTRO_LISTA) abrirFino(t.dataset.clave);
      else ponerTiempo(t, t.dataset.animTLista, t.value);
    } else if (t.dataset.a) {
      const [grupo, key] = t.dataset.a.split('.');
      if (t.value && key === GRUPOS_ANIM.find((g) => g.id === grupo)?.principal) animAbiertas.add(grupo); // al encenderlo, abierta
      const num = t.dataset.num !== undefined;
      const valor = num ? (t.value === '' ? '' : +t.value) : t.value;
      const enCada = t.closest('section.anim[data-reparto]')?.dataset.reparto; // "Dónde: cada uno" → en todos los hijos, un solo paso
      // con lo SELECCIONADO (la sección o la caja de la historia): decide también qué queda seleccionado después
      if (grupo === 'historia' && key === 'effect' && cambiarHistoria(id, valor)) { /* cambió la forma del bloque entero (core/bloque.js) */ }
      else if (enCada) setAnimationVarios(enCada.split(','), grupo, key, valor);
      else if (t.closest('[data-destino]')) setAnimation(t.closest('[data-destino]').dataset.destino, grupo, key, valor); // "Este bloque": en su caja
      else setAnimation(id, grupo, key, valor);
      if (grupo === 'scenestep' && key === 'step') { // el panel no se redibuja mientras se teclea: el aviso se pone al día aquí
        const p = host.querySelector('[data-aviso-paso]');
        const { page } = getState();
        const nodo = findNode(page, id);
        if (p && nodo) { p.innerHTML = avisoPaso(page, nodo, t.value); p.hidden = !p.innerHTML; }
      }
    } else if (t.dataset.rsv) { // reserva: se guarda tal cual se teclea; al exportar, core/reserva.js limpia el número
      const n0 = findNode(getState().page, id);
      if (n0?.content?.reserva) setContent(id, 'reserva', { ...n0.content.reserva, [t.dataset.rsv]: t.value });
    } else if (t.dataset.c) setContent(id, t.dataset.c, t.dataset.tri !== undefined ? ({ si: true, no: false }[t.value]) : t.dataset.bool !== undefined ? (t.value === 'si' ? true : undefined) : t.dataset.num !== undefined ? +t.value : t.value);
    else if (t.dataset.pick) {
      // el selector de color rellena la caja de texto vecina
      t.nextElementSibling.value = t.value;
      setStyle(id, t.dataset.pick, t.value);
    } else if (t.dataset.s) {
      const pick = t.previousElementSibling;
      if (pick?.dataset.pick && aHex(t.value)) pick.value = aHex(t.value);
      if (t.dataset.s === 'position') setPosicion(id, t.value); // escribe también top/zIndex en un solo mutate
      else if (t.dataset.s === 'display') { // Disposición: escribe también `apilar` en un solo paso
        const nodo = findNode(getState().page, id), movil = getState().viewMode === 'mobile';
        if (t.value === 'apilar') setStyles(id, { apilar: 'si' });
        else setStyles(id, { display: t.value, apilar: movil && t.value && nodo?.styles.base.apilar === 'si' ? 'no' : '' });
      } else if (t.dataset.s === 'border' && host.querySelector('[data-bordes]')) { // conserva en qué lados está
        const lados = [...host.querySelector('[data-bordes]').dataset.bordes].map((x) => x === '1');
        const vals = valoresBordes(t.value, lados.some(Boolean) ? lados : [true, true, true, true], getState().viewMode === 'mobile');
        const poner = Object.entries(vals).filter(([, x]) => x !== '');
        setEstilosGesto(id, Object.fromEntries(poner), Object.keys(vals).filter((k) => vals[k] === ''), `borde:${id}:${getState().viewMode}`);
      } else setStyle(id, t.dataset.s, t.value.trim());
      // Aviso en rojo si el navegador no entiende el valor (se guarda igual)
      const av = t.closest('.campo')?.nextElementSibling;
      if (t.tagName === 'INPUT' && av?.matches('[data-aviso-css]')) {
        const msg = avisoCss(t.dataset.s, t.value);
        t.classList.toggle('invalido', !!msg);
        av.hidden = !msg;
        av.innerHTML = msg ? avisoHtml(msg) : '';
      }
    }
  });

  initMover(host, { idActual: () => idDibujado, forzarDibujo: () => { forzar = true; } });
  initRecetas(host, { idActual: () => idDibujado, forzarDibujo: () => { forzar = true; }, alPoner: (grupos) => grupos.forEach((g) => animAbiertas.add(g)), irA: (g) => { animAbiertas.add(g); dibujar(); saltar(g); } });
  initCelda(host, { idActual: () => idDibujado, forzarDibujo: () => { forzar = true; } });
  initCruceta(host, { idActual: () => idDibujado, forzarDibujo: (si = true) => { forzar = si; } });

  // Controles visuales (botones de Columnas, Ancho máx., Centrar, Proporción): escriben el mismo string CSS que escribirías a mano.
  host.addEventListener('click', (e) => {
    if (e.target.closest('[data-estilos-pagina]')) { abrirEstilosPagina(); return; }
    const scroll = e.target.closest('[data-scroll-modo]');
    if (scroll && idDibujado) {
      if (scroll.getAttribute('aria-pressed') === 'true') return;
      const modo = scroll.dataset.scrollModo;
      forzar = true;
      setContent(idDibujado, 'smoothScroll', { nativo: false, suave: true }[modo]);
      host.querySelector('[data-scroll-modo].on')?.focus({ preventScroll: true });
      return;
    }
    const otro = e.target.closest('[data-ctl-otro]');
    if (otro) { abrirAMano(otro.dataset.ctlOtro); return; }
    // «+ Nombre»: muestra el campo opcional vacío y lleva el cursor a él. No escribe nada en la página.
    const an = e.target.closest('[data-anadir]');
    if (an) {
      const k = an.dataset.anadir;
      anadidos.add(k);
      dibujar();
      const fila = host.querySelector(`[data-opc="${CSS.escape(k)}"]`);
      if (fila) {
        fila.scrollIntoView({ block: 'nearest' });
        fila.querySelector('input:not([type=color]), select, button:not(.quitar)')?.focus({ preventScroll: true });
      } else if (/^(anim|grupo)\./.test(k)) { // un efecto o un grupo raro: a su tarjeta, con el cursor en su primer mando
        const gid = k.slice(k.indexOf('.') + 1);
        saltar(gid);
        host.querySelector(`[data-grupo="${CSS.escape(gid)}"]`)?.querySelector('select, input, button:not(.quitar)')?.focus({ preventScroll: true });
      }
      return;
    }
    // Tarjeta de animación: desplegar / plegar (no escribe nada; se recuerda mientras siga elegido el elemento)
    const pl = e.target.closest('[data-plegar]');
    if (pl) {
      const gid = pl.dataset.plegar, sec = pl.closest('section.anim');
      const abrir = !animAbiertas.has(gid);
      if (abrir) animAbiertas.add(gid); else animAbiertas.delete(gid);
      sec.classList.toggle('abierta', abrir);
      pl.setAttribute('aria-expanded', String(abrir));
      const cuerpo = sec.querySelector('.anim-cuerpo');
      if (cuerpo) cuerpo.hidden = !abrir;
      return;
    }
    // ▶ Verlo aquí: ese efecto, en el lienzo, una vez (no guarda nada)
    const va = e.target.closest('[data-ver-anim]');
    if (va && idDibujado) { const n = findNode(getState().page, idDibujado); if (n) verGrupo(n, va.dataset.verAnim); return; }
    // Velocidad / Empieza después / Separación con nombre
    const at = e.target.closest('[data-anim-t]');
    if (at && idDibujado) { ponerTiempo(at, at.dataset.animT, at.dataset.val); return; }
    const ao = e.target.closest('[data-anim-t-otro]');
    if (ao) { abrirFino(ao.dataset.animTOtro); return; }
    const lb = e.target.closest('[data-borde-lado]'); // Borde: encender o apagar un lado (un paso de Undo)
    if (lb && idDibujado) {
      const nodo = findNode(getState().page, idDibujado), movil = getState().viewMode === 'mobile';
      const { valor, lados } = leerBordes(effectiveStyles(nodo, getState().viewMode));
      lados[+lb.dataset.bordeLado] = !lados[+lb.dataset.bordeLado];
      const v = /^(0|none)\b/.test(valor.trim()) ? '' : valor.trim();
      forzar = true;
      setStyles(idDibujado, valoresBordes(v || '1px solid currentColor', lados, movil));
      return;
    }
    const transparente = e.target.closest('[data-transparente-cinta]');
    if (transparente) { cambiarBordeCinta(transparente); return; }
    const anchoCinta = e.target.closest('[data-ancho-cinta]');
    if (anchoCinta) {
      forzar = true;
      setMarquesina(destinos(anchoCinta)[0], { ancho: anchoCinta.dataset.anchoCinta });
      return;
    }
    const mqb = e.target.closest('[data-mq]'); // Marquesina: botones visuales
    if (mqb && idDibujado) {
      const raw = mqb.dataset.val;
      forzar = true;
      setMarquesina(destinos(mqb)[0], { [mqb.dataset.mq]: raw === '1' && ['mov', 'pausa'].includes(mqb.dataset.mq) ? true : raw === '0' && ['mov', 'pausa'].includes(mqb.dataset.mq) ? false : Number.isNaN(+raw) ? raw : +raw });
      return;
    }
    const ic = e.target.closest('[data-icono]'); // Icono: elegir de la cuadrícula
    if (ic && idDibujado) { forzar = true; setContent(idDibujado, 'name', ic.dataset.icono); return; }
    const sz = e.target.closest('[data-isz]'); // Icono: tamaño predefinido (o quitar)
    if (sz && idDibujado) { forzar = true; setIconSize(idDibujado, +sz.dataset.isz); return; }
    if (e.target.closest('[data-isz-otro]')) { const fila = host.querySelector('[data-isz-fila]'); if (fila) fila.hidden = false; host.querySelector('[data-isz-num]')?.focus(); return; }
    const tam = e.target.closest('[data-tam]'); // Tamaño de botón: padding + fontSize en una sola acción (un paso de Undo)
    if (tam && idDibujado) {
      forzar = true;
      const t = TAMANOS_BOTON.find((x) => x.k === tam.dataset.tam);
      setStyles(idDibujado, { padding: t?.padding ?? '', fontSize: t?.fontSize ?? '' });
      return;
    }
    const est = e.target.closest('[data-est]'); // Estilo de botón: background + color + border en una sola acción (un paso de Undo)
    if (est && idDibujado) {
      const nodo = findNode(getState().page, idDibujado);
      const e2 = effectiveStyles(nodo, getState().viewMode);
      const v = { background: e2.background, color: e2.color, border: e2.border };
      // pulsar el estilo que ya está activo no escribe nada
      if (est.dataset.est && leerEstiloBoton(v).k === est.dataset.est) return;
      forzar = true;
      setStyles(idDibujado, valoresEstiloBoton(est.dataset.est, v));
      return;
    }
    const b = e.target.closest('[data-ctl]');
    if (!b || !idDibujado) return;
    forzar = true; // reconstruir el panel para marcar el botón activo
    setStyle(idDibujado, b.dataset.ctl, b.dataset.val);
  });

  // Recuerda qué grupos dejó plegados el usuario (mientras busca no cuenta: el buscador abre grupos por su cuenta)
  host.addEventListener('toggle', (e) => {
    const det = e.target;
    if (!det.matches?.('details.grupo') || buscando) return;
    const p = leerPlegados();
    if (p.has(det.dataset.grupo) === !det.open) return;
    if (det.open) p.delete(det.dataset.grupo); else p.add(det.dataset.grupo);
    guardarLS(LS_GRUPOS, JSON.stringify([...p]));
  }, true);

  // Pestañas, etiquetas "Activo aquí", ruta de padres y guía de inicio
  host.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-tab]');
    if (tab) return elegirPestana(tab.dataset.tab);
    const x = e.target.closest('[data-quitar]');
    const enCadaX = x?.closest('section.anim[data-reparto]')?.dataset.reparto;
    if (x && enCadaX) { forzar = true; setAnimationVarios(enCadaX.split(','), x.dataset.quitar, GRUPOS_ANIM.find((g) => g.id === x.dataset.quitar).principal, ''); return; }
    if (x && idDibujado) return quitarActivo(idDibujado, x.dataset.quitar);
    const igual = e.target.closest('[data-anadir-igual]');
    if (igual) { forzar = true; duplicateNode(igual.dataset.anadirIgual, { seleccionar: false, nombre: false }); return; } // "Este bloque": otro paso, pregunta…
    const ir = e.target.closest('[data-sel], [data-ir]');
    if (ir) {
      if (ir.dataset.sel) select(ir.dataset.sel);
      if (ir.dataset.ir) saltar(ir.dataset.ir);
      return;
    }
    const g = e.target.closest('[data-guia]')?.dataset.guia;
    if (g === 'previa') abrirVistaPrevia();
    else if (g === 'pagina') select(getState().page.id);
    else if (g === 'anadir') document.getElementById('tab-anadir')?.click();
  });
  host.addEventListener('keydown', (e) => {
    const tab = e.target.closest('[data-tab]');
    if (tab) { // flechas entre pestañas
      const tabs = [...host.querySelectorAll('[data-tab]')], i = tabs.indexOf(tab);
      const j = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length : -1;
      if (j < 0) return;
      e.preventDefault();
      const k = tabs[j].dataset.tab;
      elegirPestana(k);
      host.querySelector(`[data-tab="${k}"]`)?.focus();
    } else if (e.key === 'Escape' && e.target.dataset.buscar !== undefined && buscando) {
      buscando = ''; dibujar(); host.querySelector('[data-buscar]')?.focus();
    }
  });

  // Recuerda qué "Avanzado" abrió el usuario (el evento toggle no burbujea: se escucha en captura)
  host.addEventListener('toggle', (e) => {
    const det = e.target;
    if (!det.matches?.('details.avanzado')) return;
    if (det.open) abiertos.add(det.dataset.g); else abiertos.delete(det.dataset.g);
  }, true);

  // Landing con IA (solo en Ajustes de la página)
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ia]');
    if (!b) return;
    if (b.dataset.ia === 'copiar') copiarGuia();
    else if (b.dataset.ia === 'enlace') copiarInstruccion();
    else abrirDialogoPlan();
  });

  // Copiar / pegar efectos (el panel se redibuja solo: pegarEfectos emite 'efectos')
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-efectos]');
    const id = idDibujado;
    if (!b || !id) return;
    if (b.dataset.efectos === 'copiar') accionCopiarEfectos(id);
    else if (b.dataset.efectos === 'pegar') accionPegarEfectos([id]);
    else if (b.dataset.efectos === 'recomendados') accionRecomendados(id);
    else accionPegarEnHermanos(id);
  });

  // Botones ↑ ↓ ⧉ ✕ del elemento seleccionado
  host.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    const id = idDibujado;
    if (!act || !id) return;
    forzar = true; // reconstruir el panel (los botones ↑ ↓ cambian de estado)
    if (act === 'up') moveBy(id, -1);
    else if (act === 'down') moveBy(id, 1);
    else if (act === 'dup') duplicateNode(id);
    else if (act === 'del') removeNode(id);
    else if (act === 'mia') { forzar = false; guardarEnMisSecciones(findNode(getState().page, id)); } // ui/galeria.js
  });

  // Botones de los estados: añadir, ver, subir, bajar, borrar
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-vact]');
    const id = idDibujado;
    if (!b || !id || b.disabled) return;
    const vs = b.closest('[data-vs]')?.dataset.vs;
    forzar = true;
    const act = b.dataset.vact;
    if (act === 'add') addVariant(id);
    else if (act === 'vup') moveVariant(id, vs, -1);
    else if (act === 'vdown') moveVariant(id, vs, 1);
    else if (act === 'vdel') removeVariant(id, vs);
    else if (act === 'ver') {
      const ya = getState().verEstado;
      verEstado(id, ya?.id === id && ya.estado === vs ? null : vs);
    }
  });

  host.addEventListener('change', (e) => {
    const t = e.target;
    if (t.hasAttribute('data-color-cinta')) { cambiarBordeCinta(t, t.value); return; }
    if (t.type === 'range') { // soltar el slider (o una flecha): fin del gesto; UNA reconstrucción para dejar botones y '✕ quitar' al día, devolviendo foco y scroll (cada flecha = un paso de Undo)
      claveSlider = null;
      if (!huboGesto) return;
      huboGesto = false;
      const marca = t.dataset.sh !== undefined ? `[data-sh="${t.dataset.sh}"]` : t.dataset.capa !== undefined ? '[data-capa]' : null;
      const cuerpo = host.querySelector('.insp-cuerpo');
      const top = cuerpo ? cuerpo.scrollTop : 0;
      dibujar();
      const nuevo = marca && host.querySelector(`input[type=range]${marca}`);
      if (nuevo) nuevo.focus({ preventScroll: true });
      const c2 = host.querySelector('.insp-cuerpo');
      if (c2 && Math.abs(c2.scrollTop - top) > 0.01) c2.scrollTo({ top, behavior: 'instant' });
      return;
    }
    if (t.tagName === 'SELECT' && t.dataset.c) return; // ya manejado en 'input'
    if (t.tagName === 'SELECT' && t.dataset.s) forzar = true; // puede mostrar/ocultar campos
    if (t.dataset.fondoFile !== undefined && t.files[0]) {
      const { page, viewMode } = getState();
      const id = idDibujado, archivo = t.files[0];
      const nivel = viewMode === 'mobile' ? 'mobile' : 'base';
      const clave = `${id}:${nivel}`;
      const subida = Symbol();
      const anterior = findNode(page, id)?.styles[nivel].fondoImagen;
      subidasFondo.set(clave, subida);
      const vigente = () => subidasFondo.get(clave) === subida;
      const msg = (txt, aviso = false) => {
        if (idDibujado !== id || getState().viewMode !== viewMode || !vigente()) return;
        const p = host.querySelector('[data-fondo-msg]');
        if (p) { if (aviso) p.innerHTML = avisoHtml(txt); else p.textContent = txt; p.hidden = !txt; }
      };
      msg(tr('insp.procesando'));
      t.value = '';
      reducirImagen(archivo).then((url) => {
        const actual = getState().page;
        const nodo = findNode(actual, id);
        if (!vigente() || actual.id !== page.id || !nodo || nodo.styles[nivel].fondoImagen !== anterior) { msg(''); return; }
        forzar = true;
        setStyle(id, 'fondoImagen', url, viewMode);
      }).catch((err) => msg(err.message, true))
        .finally(() => { if (vigente()) subidasFondo.delete(clave); });
      return;
    }
    if (t.dataset.file !== undefined && t.files[0]) {
      const id = idDibujado, archivo = t.files[0]; // el id se fija ANTES de leer: la selección puede cambiar mientras tanto
      const msg = (txt, aviso = false) => { const p = idDibujado === id && host.querySelector('[data-img-msg]'); if (p) { if (aviso) p.innerHTML = avisoHtml(txt); else p.textContent = txt; p.hidden = !txt; } };
      msg(tr('insp.procesando'));
      prepararImagen(archivo).then((url) => {
        if (!findNode(getState().page, id)) return; // se borró mientras se procesaba
        forzar = true;
        setContent(id, 'src', url);
      }).catch((err) => { msg(err.message, true); t.value = ''; }); // value '' = se puede volver a elegir el mismo archivo
    }
  });


  subscribe((state, cambio) => {
    if (cambio === 'selection' || cambio === 'view' || cambio === 'verestado' || cambio === 'efectos') return dibujar();
    if (cambio === 'text') return; // se escribe en el preview: no tocar el panel
    if (cambio === 'historial') { // Undo/Redo: el árbol cambió "por fuera"; si un slider tiene el foco, el panel no se habría reconstruido y mostraría el valor viejo
      const r = document.activeElement;
      const nodo = idDibujado && findNode(state.page, idDibujado);
      if (nodo) pintarCruceta(host, effectiveStyles(nodo, state.viewMode), true);
      const marca = r?.type === 'range' && host.contains(r) ? (r.dataset.sh !== undefined ? `[data-sh="${r.dataset.sh}"]` : r.dataset.capa !== undefined ? '[data-capa]' : null) : null;
      if (!marca) return; // sin slider enfocado, el 'page' anterior ya reconstruyó (o no hacía falta)
      const top = host.querySelector('.insp-cuerpo')?.scrollTop ?? 0;
      dibujar();
      host.querySelector(`input[type=range]${marca}`)?.focus({ preventScroll: true }); // el foco vuelve al slider: se pueden encadenar Ctrl+Z
      const c2 = host.querySelector('.insp-cuerpo');
      if (c2 && Math.abs(c2.scrollTop - top) > 0.01) c2.scrollTo({ top, behavior: 'instant' });
      return;
    }
    // Arrastre de un tirador: NO se reconstruye el panel (saltaba el scroll y se recreaban todos los nodos);
    // solo se ponen al día los campos de texto CSS. Al soltar (pointerup) se reconstruye UNA vez.
    if (cambio === 'page' && gestoActivo() && state.selectedId === idDibujado && idDibujado) {
      huboGesto = true;
      const nodo = findNode(state.page, idDibujado);
      const estilos = nodo && effectiveStyles(nodo, state.viewMode);
      if (estilos) pintarCruceta(host, estilos);
      if (estilos) host.querySelectorAll('input[data-s]').forEach((inp) => {
        const nuevo = estilos[inp.dataset.s] ?? '';
        if (inp !== document.activeElement && inp.value !== String(nuevo)) inp.value = nuevo;
      });
      return;
    }
    // Cambio de página: reconstruir solo si cambió el nodo, o se forzó, o el foco no está aquí
    const enfocado = host.contains(document.activeElement) && document.activeElement !== host;
    if (forzar || state.selectedId !== idDibujado || !enfocado) {
      forzar = false;
      dibujar();
    }
  });

  // Al soltar el tirador: una sola reconstrucción para que los controles visuales queden al día
  window.addEventListener('pointerup', () => { if (huboGesto && !claveSlider) { huboGesto = false; dibujar(); } });

  // Cuando se escribe en el preview, refresca la caja de "Texto" del panel
  subscribe((state, cambio) => {
    if (cambio !== 'text') return;
    const nodo = state.selectedId && findNode(state.page, state.selectedId);
    const area = host.querySelector('textarea[data-c="text"]');
    if (nodo && area && document.activeElement !== area) area.value = nodo.content.text ?? '';
  });

  dibujar();
}
