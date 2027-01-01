// ESTADO ÚNICO DEL EDITOR
// Toda la app lee de aquí y se entera de los cambios con subscribe().
// Para cambiar el árbol SIEMPRE se usa mutate(fn): clona la página, aplica fn,
// guarda la versión anterior en el historial (undo/redo) y notifica.
// El árbol se autoguarda en localStorage.

import { createPage, createNode, findNode, findParent, cloneWithNewIds, normalizePage, canContain, anclasUnicas, walk } from './tree.js';
import { idioma, BASE } from '../i18n/index.js';
import { traducirMuestras } from '../i18n/muestras.js';
import { DEFAULTS, PRINCIPAL } from '../animations/index.js';
import { crearEstado } from '../animations/variants.js';
import { copiarAnimacion, efectosParaNodo } from '../animations/copiar.js';
import { normalizarMarquesina, usaMarquesina } from './marquesina.js';
import { verInicial } from '../animations/carrusel.js';
import { efectosRecomendados } from '../animations/recomendados.js';
import { bloqueDe, cambiarForma, formaDeHistoria } from './bloque.js';
import { estiloDe } from '../blocks/tema.js';

const CLAVE_LS = 'editor-landings:pagina';
const CLAVE_DANADA = 'editor-landings:pagina-danada'; // copia de un guardado que no se pudo leer
const MAX_HISTORIAL = 100;
const VENTANA_AGRUPAR_MS = 1000; // cambios seguidos al mismo campo = un solo paso de undo

// ---- Estado ----
let quitadosAlCargar = 0; // valores peligrosos descartados al cargar lo guardado en localStorage
export const valoresQuitadosAlCargar = () => quitadosAlCargar;
let habiaGuardado = false; // había ALGO guardado (aunque fuera una página vacía o ilegible)
let danado = null; // null, o { texto, copiado } si lo guardado no se pudo leer
export const nadaGuardado = () => !habiaGuardado;
export const guardadoDanado = () => danado;
function cargarGuardado() {
  let txt = null;
  try { txt = localStorage.getItem(CLAVE_LS); } catch { return null; } // localStorage bloqueado: empezamos de cero
  if (txt === null) return null;
  habiaGuardado = true;
  try {
    const informe = {};
    const pagina = normalizePage(JSON.parse(txt), informe);
    quitadosAlCargar = informe.quitados; // main.js lo avisa al arrancar
    return pagina;
  } catch {
    // Dañado: se aparta una copia ANTES de que el próximo autoguardado lo pise (main.js lo avisa)
    danado = { texto: txt, copiado: false };
    try { localStorage.setItem(CLAVE_DANADA, txt); danado.copiado = true; } catch { /* sin espacio: queda en memoria para descargarlo */ }
    return null;
  }
}

const state = {
  page: cargarGuardado() ?? paginaNueva(),
  selectedId: null, // id del nodo seleccionado
  viewMode: 'desktop', // 'desktop' | 'mobile'
  conflicto: null, // JSON (texto) que otra pestaña guardó mientras esta estaba abierta; null = sin aviso
  errorGuardado: false, // true si el último autoguardado falló (cuota de localStorage llena o bloqueado)
  verEstado: null, // { id (nodo), estado (id del variant) }: "Ver este estado" en el preview; no se guarda
};

const pasado = []; // versiones anteriores de la página (undo)
const futuro = []; // versiones deshechas (redo)
const selDe = new WeakMap(); // versión del historial -> lo que estaba seleccionado en ella (para volver a seleccionarlo al deshacer un borrado)
let ultimaClave = null;
let ultimoCambio = 0;

const listeners = new Set();

/** Suscribe un callback(state, cambio). cambio = 'page' | 'text' | 'selection' | 'view' | 'verestado'. */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit(cambio) {
  listeners.forEach((fn) => fn(state, cambio));
}

export function getState() {
  return state;
}

export const puedeDeshacer = () => pasado.length > 0;
export const puedeRehacer = () => futuro.length > 0;

// ---- Autoguardado ----
let temporizador = null;
let pendiente = false; // hay cambios sin guardar

/** Guarda YA (sin esperar los 300 ms). Si otra pestaña guardó algo distinto y el usuario
 *  aún no eligió qué hacer (state.conflicto), NO se guarda: así no se pisa lo de la otra pestaña. */
export function guardarAhora() {
  clearTimeout(temporizador);
  temporizador = null;
  if (state.conflicto != null) return;
  pendiente = false;
  let fallo = false;
  try {
    localStorage.setItem(CLAVE_LS, JSON.stringify(state.page));
  } catch {
    fallo = true; // sin espacio (imágenes grandes) o bloqueado: se avisa; el usuario aún puede exportar el JSON
  }
  if (fallo !== state.errorGuardado) { state.errorGuardado = fallo; emit('guardado'); }
}

function programarGuardado() {
  pendiente = true;
  clearTimeout(temporizador);
  temporizador = setTimeout(guardarAhora, 300);
}

// Al salir (cerrar pestaña, recargar, cambiar de pestaña) se guarda sin esperar.
window.addEventListener('pagehide', () => { if (pendiente) guardarAhora(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && pendiente) guardarAhora(); });

// ---- Varias pestañas ----
// El evento `storage` solo se dispara en las OTRAS pestañas (nunca en la que guardó),
// así que nuestro propio guardado no puede generar el aviso.
window.addEventListener('storage', (e) => {
  if (e.storageArea !== localStorage || (e.key !== CLAVE_LS && e.key !== null)) return;
  const otra = e.key === null ? null : e.newValue;
  if (otra == null) return;
  // Si la otra pestaña deshizo su cambio, también hay que descartar la copia anterior.
  const conflicto = otra === JSON.stringify(state.page) ? null : otra;
  if (conflicto === state.conflicto) return;
  state.conflicto = conflicto;
  emit('conflicto');
});

/** "Recargar con lo guardado": carga lo que guardó la otra pestaña (se puede deshacer). */
export function recargarGuardado() {
  const txt = state.conflicto;
  state.conflicto = null;
  try { replacePage(JSON.parse(txt)); } catch { /* JSON dañado: nos quedamos con lo actual */ }
  emit('conflicto');
}

/** "Seguir con esta versión": esta pestaña vuelve a guardar y pisa lo de la otra. */
export function seguirConEsta() {
  state.conflicto = null;
  guardarAhora();
  emit('conflicto');
}

// ---- Selección y vista ----
/** Cambia la selección (null = deseleccionar). */
export function select(id) {
  if (state.selectedId === id) return;
  const habiaVer = state.verEstado;
  state.verEstado = null; // al cambiar de elemento se deja de "ver" el estado
  state.selectedId = id;
  emit('selection');
  if (habiaVer) emit('verestado');
}

/** Fuerza en el preview el estado `estadoId` del nodo `nodeId` (null = volver a lo normal). Solo editor. */
export function verEstado(nodeId, estadoId) {
  state.verEstado = estadoId ? { id: nodeId, estado: estadoId } : null;
  emit('verestado');
}

/** 'desktop' o 'mobile'. En móvil, los cambios de estilo se guardan en styles.mobile. */
export function setViewMode(modo) {
  if (state.viewMode === modo) return;
  state.viewMode = modo;
  emit('view');
}

// ---- Mutaciones ----
/** Modifica el árbol. fn recibe una COPIA de la página y puede mutarla.
 *  tipo  = 'page' (el preview se redibuja) o 'text' (silencioso: no redibuja,
 *          se usa mientras se escribe en el propio preview).
 *  clave = identifica "el mismo campo"; cambios seguidos con la misma clave se
 *          agrupan en un solo paso de undo. null = paso propio siempre. */
export function mutate(fn, tipo = 'page', clave = null) {
  const copia = structuredClone(state.page);
  fn(copia);

  const ahora = Date.now();
  // Una clave que empieza por "gesto:" (arrastres, p. ej. los tiradores de espaciado) agrupa SIN tope de tiempo:
  // un arrastre lento con pausas sigue siendo un solo paso de undo. Cada gesto usa una clave nueva.
  const sinTope = typeof clave === 'string' && clave.startsWith('gesto:');
  const agrupar = clave && clave === ultimaClave && (sinTope || ahora - ultimoCambio < VENTANA_AGRUPAR_MS);
  if (!agrupar) {
    selDe.set(state.page, state.selectedId);
    pasado.push(state.page); // el árbol anterior no se muta nunca, así que no hace falta copiarlo
    if (pasado.length > MAX_HISTORIAL) pasado.shift();
  }
  futuro.length = 0;
  ultimaClave = clave;
  ultimoCambio = ahora;

  state.page = copia;
  if (state.selectedId && !findNode(copia, state.selectedId)) state.selectedId = null;
  programarGuardado();
  emit(tipo);
}

/** ¿El último cambio fue parte de un gesto (arrastre de tirador)? El inspector lo usa para no reconstruirse en cada paso. */
export const gestoActivo = () => typeof ultimaClave === 'string' && ultimaClave.startsWith('gesto:');

/** Redibuja sin cambiar datos (p. ej. al terminar de editar texto). */
export function refresh() {
  emit('page');
}

function irA(pagina) {
  state.page = pagina;
  ultimaClave = null;
  if (state.selectedId && !findNode(pagina, state.selectedId)) state.selectedId = null;
  if (!state.selectedId && findNode(pagina, selDe.get(pagina))) state.selectedId = selDe.get(pagina); // lo borrado vuelve seleccionado
  programarGuardado();
  emit('page');
  emit('historial'); // aviso extra: el inspector se reconstruye aunque un slider tenga el foco (si no, el slider queda con el valor viejo)
}

export function undo() {
  if (!pasado.length) return;
  futuro.push(state.page);
  irA(pasado.pop());
}

export function redo() {
  if (!futuro.length) return;
  pasado.push(state.page);
  irA(futuro.pop());
}

// ---- Acciones concretas (las usa la UI) ----

export function addSection(node) {
  mutate((page) => page.children.push(node));
  select(node.id);
}

/** Cambia una propiedad CSS. Por defecto escribe en la vista actual.
 *  Una acción asíncrona puede pasar la vista en la que empezó. value vacío = borra la propiedad. */
export function setStyle(id, key, value, modo = state.viewMode) {
  mutate((page) => {
    const n = findNode(page, id);
    if (!n) return;
    const destino = modo === 'mobile' ? n.styles.mobile : n.styles.base;
    if (value === '' || value == null) delete destino[key];
    else destino[key] = value;
    if (n.autoPos) delete n.autoPos[modo === 'mobile' ? 'mobile' : 'base'][key]; // lo escribió el usuario: ya no es automático
  }, 'page', `s:${id}:${key}:${modo}`);
}

/** Escribe VARIAS propiedades de estilo en UN solo mutate (un solo paso de Undo). valores = { clave: valor }; '' borra.
 *  En móvil va a styles.mobile. No toca nada más. Sin clave de agrupado: cada clic es su propio paso. */
export function setStyles(id, valores) {
  const modo = state.viewMode;
  mutate((page) => {
    const n = findNode(page, id);
    if (!n) return;
    const destino = modo === 'mobile' ? n.styles.mobile : n.styles.base;
    for (const [k, v] of Object.entries(valores)) {
      if (v === '' || v == null) delete destino[k]; else destino[k] = v;
      if (n.autoPos) delete n.autoPos[modo === 'mobile' ? 'mobile' : 'base'][k];
    }
  }, 'page');
}

/** Como setStyles, pero para un GESTO (arrastre de tiradores): `clave` debe empezar por "gesto:" y es la misma durante todo
 *  el arrastre, así que todo el gesto es UN solo paso de undo. `borrar` = claves a quitar en el mismo nivel (base o mobile). */
export function setEstilosGesto(id, valores, borrar, clave) {
  const modo = state.viewMode;
  mutate((page) => {
    const n = findNode(page, id);
    if (!n) return;
    const destino = modo === 'mobile' ? n.styles.mobile : n.styles.base;
    for (const k of borrar) delete destino[k];
    for (const [k, v] of Object.entries(valores)) destino[k] = v;
  }, 'page', clave);
}

/** Tamaño de un Icono: escribe width Y height (cuadrado) en UN solo mutate. En móvil va a styles.mobile.
 *  px vacío/0 = borra ambos (en móvil: vuelve al tamaño de escritorio). */
export function setIconSize(id, px) {
  const modo = state.viewMode;
  mutate((page) => {
    const n = findNode(page, id);
    if (!n) return;
    const destino = modo === 'mobile' ? n.styles.mobile : n.styles.base;
    if (!(px > 0)) { delete destino.width; delete destino.height; return; }
    destino.width = `${px}px`;
    destino.height = `${px}px`;
  }, 'page', `isz:${id}:${modo}`);
}

/** Cambia Posición (select Normal / Pegado) en UN solo mutate (un undo lo deshace todo).
 *  "sticky": si top y bottom están vacíos escribe top:'0' y, si zIndex está vacío, zIndex:'50' (mismo nivel base/mobile)
 *  y los anota en n.autoPos para poder quitarlos. Lo que el usuario ya tenía no se pisa.
 *  Al salir de sticky: borra position y solo los valores que puso esta función (si el usuario los cambió a mano, se quedan). */
export function setPosicion(id, value) {
  const modo = state.viewMode;
  mutate((page) => {
    const n = findNode(page, id);
    if (!n) return;
    const d = modo === 'mobile' ? n.styles.mobile : n.styles.base;
    n.autoPos = n.autoPos || { base: {}, mobile: {} };
    const auto = n.autoPos[modo === 'mobile' ? 'mobile' : 'base'];
    if (value === 'sticky') {
      d.position = 'sticky';
      if (!d.top && !d.bottom) { d.top = '0'; auto.top = '0'; }
      if (!d.zIndex) { d.zIndex = '50'; auto.zIndex = '50'; }
    } else {
      if (value === '' || value == null) delete d.position; else d.position = value;
      for (const k of Object.keys(auto)) {
        if (d[k] === auto[k]) delete d[k]; // solo si sigue siendo el valor automático
        delete auto[k];
      }
    }
  }, 'page', `pos:${id}:${modo}`);
}

/** Cambia un dato de content (text, href, src, level...). */
/** Marquesina: cambia uno o varios campos de content.marquesina (se valida con normalizarMarquesina; un paso de Undo por clic). */
export function setMarquesina(id, cambios) {
  mutate((page) => {
    const n = findNode(page, id);
    const actual = n?.content?.marquesina;
    if (!n || !actual) return;
    n.content.marquesina = normalizarMarquesina({ ...actual, ...cambios });
  }, 'page', `mq:${id}:${Object.keys(cambios).join(',')}`);
}

export function setContent(id, key, value, tipo = 'page') {
  mutate((page) => {
    const n = findNode(page, id);
    if (n) n.content[key] = value;
  }, tipo, `c:${id}:${key}`);
}

/** Cambia un dato de una animación (grupo = 'appear' | 'hover' | 'text').
 *  Poner el campo principal en '' apaga el grupo; ponerlo con valor lo crea con
 *  los valores por defecto. Emite 'page' (NO 'play'): el preview sigue en modo edición (ya no hay modo reproducir). */
export function setAnimation(id, grupo, key, value) {
  setAnimationVarios([id], grupo, key, value, `a:${id}:${grupo}:${key}`);
}

/** Lo mismo en varios nodos a la vez, en UN paso de deshacer: "Dónde: cada enlace" del inspector (core/contexto.js,
 *  hijosReparto) pone el efecto en todos los hijos de la lista con un solo cambio. */
export function setAnimationVarios(ids, grupo, key, value, clave = `a:${ids.join(',')}:${grupo}:${key}`) {
  mutate((page) => {
    for (const id of ids) {
      const n = findNode(page, id);
      if (!n) continue;
      const anim = n.animation ?? (n.animation = {});
      if (key === PRINCIPAL[grupo] && !value) {
        delete anim[grupo];
      } else {
        const nuevo = !anim[grupo];
        const g = anim[grupo] ?? (anim[grupo] = { ...DEFAULTS[grupo] });
        if (nuevo && grupo === 'hover' && key === 'effect' && (value === 'fill' || value === 'bgrow')) g.duration = 0.25; // Relleno y Fondo que crece: 0.25 s por defecto
        if (nuevo && grupo === 'carrusel') g.ver = verInicial(n.children.length); // que siempre quede algo por pasar
        if (nuevo && grupo === 'hover' && key === 'effect' && value === 'tint') g.duration = 0.15; // Tinte: rápido y discreto
        if (value === '' || value == null) delete g[key];
        else g[key] = value;
      }
      if (!Object.keys(anim).length) n.animation = null;
    }
  }, 'page', clave);
}

// ---- Copiar / pegar efectos ----
// El portapapeles de efectos vive solo en memoria del editor (no se guarda ni toca el del sistema).
let portaEfectos = null; // { anim, origenId }

/** Copia la animación del nodo. Devuelve cuántos grupos de efectos copió (0 = no tiene efectos, no copia nada). */
export function copiarEfectos(id) {
  const n = findNode(state.page, id);
  const anim = copiarAnimacion(n);
  if (!anim) return 0;
  portaEfectos = { anim, origenId: id };
  return Object.keys(anim).length;
}

export const hayEfectosCopiados = () => portaEfectos != null;

/** Ids de los hermanos del mismo tipo que `id` (incluido él mismo). */
export function hermanosMismoTipo(id) {
  const n = findNode(state.page, id);
  const padre = n && findParent(state.page, id);
  return padre ? padre.children.filter((h) => h.type === n.type).map((h) => h.id) : [];
}

/** Pone en un botón los efectos recomendados (hover, presionar y enfocar; un solo paso de Deshacer). */
export function ponerRecomendados(id) {
  mutate((page) => {
    const n = findNode(page, id);
    if (n?.type === 'button') n.animation = { ...(n.animation ?? {}), ...efectosRecomendados(n) };
  });
  emit('efectos');
}

/** Pega los efectos copiados en los nodos `ids` (se salta el nodo de origen). UN solo mutate = UN paso de undo.
 *  Devuelve { pegados, omitidos: [{ nombre, motivos }], sinPortapapeles }. Solo se escribe lo que es válido para cada destino. */
export function pegarEfectos(ids) {
  if (!portaEfectos) return { pegados: 0, omitidos: [], sinPortapapeles: true };
  const resultado = { pegados: 0, omitidos: [], sinPortapapeles: false };
  const plan = []; // [id, animación a escribir]
  for (const id of ids) {
    if (id === portaEfectos.origenId) continue;
    const n = findNode(state.page, id);
    if (!n || n.type === 'page') continue;
    const { anim, omitidos } = efectosParaNodo(portaEfectos.anim, n, findParent(state.page, id));
    if (omitidos.length) resultado.omitidos.push({ nombre: n.name || n.type, motivos: omitidos });
    if (anim) { plan.push([id, anim]); resultado.pegados++; }
  }
  if (!plan.length) return resultado;
  mutate((page) => {
    for (const [id, anim] of plan) {
      const n = findNode(page, id);
      if (!n) continue;
      // Reemplaza los grupos que traía el portapapeles y deja los demás del destino como estaban. Copia propia para cada nodo.
      n.animation = { ...(n.animation ?? {}), ...structuredClone(anim) };
    }
  }); // sin clave: paso propio de undo
  emit('efectos'); // el inspector se redibuja aunque el foco esté dentro del panel (botón Pegar)
  return resultado;
}

// ---- Variants (estados con nombre) ----
// Se guardan en node.animation.variants (lista; el orden importa: el de más abajo gana).

/** Cambia node.animation.variants con fn(lista); deja la animación en null si queda vacía. */
function editarVariants(id, fn, clave = null) {
  mutate((page) => {
    const n = findNode(page, id);
    if (!n) return;
    const anim = n.animation ?? (n.animation = {});
    const lista = anim.variants ?? (anim.variants = []);
    fn(lista);
    if (!lista.length) delete anim.variants;
    if (!Object.keys(anim).length) n.animation = null;
  }, 'page', clave);
}

/** Añade un estado nuevo (hover, con escala 1.05 de ejemplo) y devuelve su id. */
export function addVariant(id) {
  let nuevo = null;
  editarVariants(id, (lista) => { nuevo = crearEstado(lista); lista.push(nuevo); });
  return nuevo?.id;
}

export function removeVariant(id, estadoId) {
  editarVariants(id, (lista) => { const i = lista.findIndex((s) => s.id === estadoId); if (i >= 0) lista.splice(i, 1); });
  if (state.verEstado?.estado === estadoId) verEstado(null, null);
}

/** Sube (-1) o baja (+1) un estado en la lista (el de más abajo gana si coinciden). */
export function moveVariant(id, estadoId, delta) {
  editarVariants(id, (lista) => {
    const i = lista.findIndex((s) => s.id === estadoId), j = i + delta;
    if (i < 0 || j < 0 || j >= lista.length) return;
    [lista[i], lista[j]] = [lista[j], lista[i]];
  });
}

/** Cambia un dato del estado (name, trigger, duration, delay, ease, curva...). '' = borra (vuelve al valor por defecto). */
export function setVariant(id, estadoId, key, value) {
  editarVariants(id, (lista) => {
    const s = lista.find((x) => x.id === estadoId);
    if (!s) return;
    if ((value === '' || value == null) && key !== 'name') delete s[key];
    else s[key] = value;
  }, `v:${id}:${estadoId}:${key}`);
}

/** Cambia una propiedad que el estado modifica (opacity, x, scale, color...). '' = ya no la cambia. */
export function setVariantProp(id, estadoId, prop, value) {
  editarVariants(id, (lista) => {
    const s = lista.find((x) => x.id === estadoId);
    if (!s) return;
    s.props = s.props ?? {};
    if (value === '' || value == null) delete s.props[prop];
    else s.props[prop] = value;
  }, `vp:${id}:${estadoId}:${prop}`);
}

/** Cambia el nombre del nodo (solo se ve en el editor). */
export function setName(id, name) {
  mutate((page) => {
    const n = findNode(page, id);
    if (n) n.name = name;
  }, 'text', `n:${id}`);
}

export function removeNode(id) {
  mutate((page) => {
    const padre = findParent(page, id);
    if (padre) padre.children = padre.children.filter((n) => n.id !== id);
  });
}

/** Duplica un nodo justo después del original y lo selecciona. */
/**
 * Cambia la FORMA del bloque de la sección `seccionId` conservando lo escrito y los retoques (core/bloque.js). Un solo paso
 * de deshacer. `seleccionar`: 'seccion' (por defecto) o 'historia' (la caja de la historia nueva, si se editaba esa caja).
 */
export function cambiarFormaBloque(seccionId, forma, { seleccionar = 'seccion' } = {}) {
  let nueva = null;
  mutate((page) => {
    const i = page.children.findIndex((n) => n.id === seccionId);
    if (i < 0) return;
    nueva = cambiarForma(page.children[i], forma, estiloDe(page));
    page.children[i] = nueva;
  });
  if (!nueva) return;
  let destino = nueva.id;
  if (seleccionar === 'historia') walk(nueva, (n) => { if (destino === nueva.id && n.animation?.historia) destino = n.id; });
  select(destino);
}

/**
 * Elegir cómo se cuenta una historia ES elegir la forma de su bloque (m3nt41, 2026-12-04: al pasar de Foto fija a Se apilan,
 * los pasos se quedaban con forma de foto fija y el texto no se veía). Si el nodo está en una sección que es el bloque
 * Historia y el efecto tiene su forma, cambia la forma entera y devuelve true; si no (una historia puesta a mano en cajas
 * libres), devuelve false y el que llama cambia solo el efecto, como antes.
 */
export function cambiarHistoria(nodoId, efecto) {
  const forma = efecto ? formaDeHistoria(efecto) : null;
  if (!forma) return false;
  const page = state.page;
  const seccion = page.children.find((s) => s.id === nodoId || findNode(s, nodoId));
  if (!seccion || bloqueDe(seccion)?.id !== 'scene') return false;
  cambiarFormaBloque(seccion.id, forma, { seleccionar: seccion.id === nodoId ? 'seccion' : 'historia' });
  return true;
}

/** Duplica un nodo detrás de sí. `seleccionar: false` deja la selección donde está ("Este bloque" añade un paso sin salir de
 *  la sección); `nombre: false` no le pone "(copia)" (un paso más se llama como los otros). */
export function duplicateNode(id, { seleccionar = true, nombre = true } = {}) {
  let nuevoId = null;
  mutate((page) => {
    const padre = findParent(page, id);
    if (!padre) return;
    const i = padre.children.findIndex((n) => n.id === id);
    const copia = cloneWithNewIds(padre.children[i]);
    if (nombre) copia.name += ' (copia)';
    anclasUnicas(page, copia);
    padre.children.splice(i + 1, 0, copia);
    nuevoId = copia.id;
  });
  if (nuevoId && seleccionar) select(nuevoId);
}

/** Mueve una sección de la posición `desde` a la posición `hasta` (índices de page.children). */
export function moveSection(desde, hasta) {
  if (desde === hasta) return;
  mutate((page) => {
    const [sec] = page.children.splice(desde, 1);
    page.children.splice(hasta, 0, sec);
  });
}

// ---- Elementos: añadir / mover (Etapa 5) ----

/** ¿Se puede mover `id` dentro de `parentId`? (tipos compatibles y no meterlo en sí mismo) */
export function puedeMover(page, id, parentId) {
  const nodo = findNode(page, id);
  const destino = findNode(page, parentId);
  if (!nodo || !destino || nodo.type === 'page') return false;
  if (findNode(nodo, parentId)) return false; // el destino es el propio nodo o un descendiente
  return canContain(destino.type, nodo.type);
}

/** Inserta un nodo nuevo dentro de parentId en la posición index (por defecto al final) y lo selecciona. */
export function addNode(node, parentId, index, seleccionar = node.id) {
  const destino = findNode(state.page, parentId);
  if (!destino || !canContain(destino.type, node.type)) return false;
  mutate((page) => {
    const d = findNode(page, parentId);
    const i = index == null ? d.children.length : Math.max(0, Math.min(index, d.children.length));
    anclasUnicas(page, node); // p. ej. un segundo bloque Precios: su ancla pasa a precios-2
    d.children.splice(i, 0, node);
  });
  select(seleccionar);
  return true;
}

/** Mismas reglas para el panel, la guía y el clic. Consultar no crea nodos ni consume IDs. */
export function destinoInsercion({ page, selectedId }, tipo, alInicio = false, antesDe = null) {
  // Una posición explícita entre secciones tiene prioridad sobre el destino por defecto.
  if (antesDe) {
    const indice = page.children.findIndex(s => s.id === antesDe);
    if (indice > 0) return { padre: page, indice, modo: 'entre' };
  }
  if (tipo === 'section' && alInicio) return { padre: page, indice: 0, modo: 'inicio' };
  let actual = selectedId && findNode(page, selectedId);
  if (actual && actual !== page) {
    if (canContain(actual.type, tipo)) return { padre: actual, indice: actual.children.length, modo: 'dentro' };
    // Tras la hoja o, para una sección, tras la rama entera que la contiene.
    let padre = findParent(page, actual.id);
    while (padre && !canContain(padre.type, tipo)) {
      actual = padre;
      padre = findParent(page, actual.id);
    }
    if (padre) return { padre, indice: padre.children.indexOf(actual) + 1, modo: 'despues' };
  }
  if (tipo === 'section') return { padre: page, indice: page.children.length, modo: 'final' };
  const ultima = page.children.at(-1);
  if (ultima) return { padre: ultima, indice: ultima.children.length, modo: 'dentro' };
  return { padre: page, indice: 0, modo: 'nueva' };
}

export function addElement(node, antesDe = null) {
  const { padre, indice, modo } = destinoInsercion(state, node.type, node.content?.alInicio, antesDe);
  if (node.type === 'section' && node.content?.alInicio) delete node.content.alInicio;
  if (modo === 'nueva' || (modo === 'entre' && node.type !== 'section')) {
    // La sección automática y su primer elemento forman un único paso de Deshacer.
    const cinta = usaMarquesina(node);
    const seccion = createNode('section', {
      name: cinta ? 'Marquesina' : 'Sección',
      styles: cinta ? { padding: '0' } : { display: 'flex', flexDirection: 'column', gap: '16px', padding: '64px 32px' },
      mobile: cinta ? {} : { padding: '40px 20px' },
      children: [node],
    });
    return addNode(seccion, padre.id, indice, cinta ? seccion.id : node.id);
  }
  const ocupaSeccion = padre.type === 'section' && !padre.children.length && usaMarquesina(node);
  return addNode(node, padre.id, indice, ocupaSeccion ? padre.id : node.id);
}

/** Mueve un nodo a parentId en la posición index (índice contando con el nodo aún en su sitio). */
export function moveNode(id, parentId, index) {
  if (!puedeMover(state.page, id, parentId)) return;
  const padre = findParent(state.page, id);
  const destino = findNode(state.page, parentId);
  const actual = padre.children.findIndex((n) => n.id === id);
  let nuevo = Math.max(0, Math.min(index, destino.children.length));
  if (padre.id === destino.id && actual < nuevo) nuevo--; // al sacarlo, los de después suben 1
  if (padre.id === destino.id && actual === nuevo) return; // no cambia nada
  mutate((page) => {
    const nodo = findNode(page, id);
    const origen = findParent(page, id);
    origen.children.splice(origen.children.indexOf(nodo), 1);
    findNode(page, parentId).children.splice(nuevo, 0, nodo);
  });
}

/** Sube (-1) o baja (+1) un nodo dentro de su mismo padre. */
export function moveBy(id, delta) {
  const padre = findParent(state.page, id);
  if (!padre) return;
  const i = padre.children.findIndex((n) => n.id === id);
  const j = i + delta;
  if (j < 0 || j >= padre.children.length) return;
  mutate((page) => {
    const p = findParent(page, id);
    [p.children[i], p.children[j]] = [p.children[j], p.children[i]];
  });
}

// ---- Abrir / nueva ----

/** Reemplaza toda la página (abrir .json o "Nuevo"). Se puede deshacer. Devuelve cuántos valores peligrosos se descartaron. */
export function replacePage(obj) {
  const informe = {};
  const nueva = normalizePage(obj, informe); // lanza Error si el JSON no sirve
  mutate((page) => {
    page.id = nueva.id; page.name = nueva.name; page.styles = nueva.styles;
    page.content = nueva.content; page.animation = nueva.animation; page.children = nueva.children;
  });
  select(null);
  return informe.quitados; // valores peligrosos descartados (0 en un JSON normal)
}

/** Página en blanco en el idioma del editor: con el editor en inglés nace con su título en inglés y lang="en"
 *  (el HTML exportado y los textos que pone el propio export —menú móvil, carrusel…— salen en inglés). */
function paginaNueva() {
  const p = createPage();
  if (idioma !== BASE) { traducirMuestras(p); p.content.lang = idioma; }
  return p;
}
export const newPage = () => replacePage(paginaNueva());

/** Página con la que ARRANCA el editor (la landing de la demo web). Va antes de montar la interfaz: no entra en
 *  el undo y NO se guarda hasta que se cambie algo (así "nada guardado" sigue siendo cierto si solo miran). */
export function iniciarCon(obj) {
  state.page = normalizePage(structuredClone(obj));
}

/** Aplica lo que devolvió leerEntrada() (core/plan.js) en UN solo paso de Undo.
 *  modo 'reemplazar': plan → cambia las secciones (y el título y el estilo) y conserva los ajustes de la página;
 *                     página completa → igual que Abrir JSON. modo 'anadir': las secciones van al final con ids nuevos. */
export function aplicarEntrada(entrada, modo) {
  if (!entrada.secciones.length && !entrada.pagina) return;
  if (modo === 'anadir') {
    mutate((page) => { for (const s of entrada.secciones) page.children.push(cloneWithNewIds(s)); });
    return;
  }
  if (entrada.pagina) { replacePage(entrada.pagina); return; }
  mutate((page) => {
    page.children = entrada.secciones;
    if (entrada.titulo) page.content.title = entrada.titulo;
    if (entrada.estilo) page.content.estilo = entrada.estilo; // el estilo con que se vistieron las secciones del plan
  });
  select(null);
}
