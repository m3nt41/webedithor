// VALIDADOR QUE EXPLICA (cimiento de la IA: agentes, chat y "pegar página").
// normalizePage (core/tree.js) es la ÚNICA puerta de entrada de una página: lo que no vale lo DESCARTA EN SILENCIO (así una
// página rara nunca rompe el editor). Para quien la escribe (una IA, un agente, una persona) eso es un problema: no sabe qué
// se perdió. Este módulo NO reescribe las reglas: pasa la página por el mismo normalizePage y COMPARA lo que entra con lo
// que sale. Todo lo descartado se cuenta con su motivo y, si lo hay, con lo que sí vale. Si mañana cambia una regla, el
// validador se entera solo.
// Además avisa de lo que se aplica pero no tiene sentido, con las MISMAS notas del panel (campos kind:'nota' de cada
// animación): "un mazo necesita al menos dos cosas dentro", "falta ponerle categoría"…
//
// validarPagina(datos) -> { ok, errores: [...], avisos: [...] }; cada problema = { donde, ruta, mensaje }:
//   donde = camino JSON ("page.children[1].animation.tresd.effect"), ruta = legible ("Sección «Hero» › Título «Hola»").
// Lógica pura (sin DOM): la usan el editor (al pegar), la CLI (webedithor check) y los tests.

import { t } from '../i18n/index.js';
import { normalizePage, anchorValido } from './tree.js';
import { propiedadPermitida, PROPIEDADES_CSS } from './seguridad.js';
import { GRUPOS_ANIM } from '../animations/index.js';
import { ICONOS } from '../blocks/iconos-data.js';

const esObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const corto = (v) => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s.length > 60 ? `${s.slice(0, 57)}…` : s; };

/** Distancia de edición (para sugerir "¿querías decir…?"). */
function distancia(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0 : 1));
  }
  return d[a.length][b.length];
}
/** La opción más parecida (o null si ninguna se parece de verdad). */
export function parecido(palabra, opciones) {
  let mejor = null, min = Infinity;
  for (const o of opciones) { const x = distancia(String(palabra), o); if (x < min) { min = x; mejor = o; } }
  return mejor && min <= Math.max(2, Math.floor(String(palabra).length / 3)) ? mejor : null;
}
const sugerencia = (palabra, opciones) => { const p = parecido(palabra, opciones); return p ? ' ' + t('validar.quizas', { p }) : ''; };

const TIPOS_TEXTO = ['heading', 'text', 'button'];

/** Valida una página (o el .json completo con envoltorio { app, version, page }). Nunca lanza. */
export function validarPagina(datos) {
  const errores = [], avisos = [];
  const raiz = esObj(datos) && esObj(datos.page) ? datos.page : datos;
  const err = (donde, ruta, mensaje) => errores.push({ donde, ruta, mensaje });
  const av = (donde, ruta, mensaje) => avisos.push({ donde, ruta, mensaje });

  // 1) Estructura: si normalizePage lanza, la página no se puede abrir (es el único error que lo impide todo)
  let limpia;
  try { limpia = normalizePage(raiz); } catch (e) {
    err('page', t('validar.pagina'), e.message);
    return { ok: false, errores, avisos };
  }

  // ids repetidos y anclas repetidas (normalizePage no los cambia: hay que avisar)
  const ids = new Map(), anclas = new Map();
  const nombre = (n) => {
    const tipo = t(`validar.tipo.${n.type}`);
    // su nombre; si no tiene, su texto (o el nombre del icono); si tampoco, solo el tipo
    const txt = TIPOS_TEXTO.includes(n.type) ? String(n.content?.text ?? '').replace(/\s+/g, ' ').trim().slice(0, 30) : n.type === 'icon' ? String(n.content?.name ?? '') : '';
    const cual = typeof n.name === 'string' && n.name !== n.type ? n.name : txt;
    return cual ? `${tipo} «${cual}»` : tipo;
  };

  function nodo(raw, limpio, donde, ruta, padreLimpio) {
    const aqui = ruta ? `${ruta} › ${nombre(raw)}` : nombre(raw);
    // id
    if (typeof raw.id === 'string') {
      if (raw.id !== limpio.id) av(`${donde}.id`, aqui, t('validar.idRaro', { id: corto(raw.id) }));
      else if (ids.has(raw.id)) err(`${donde}.id`, aqui, t('validar.idRepetido', { id: raw.id, otra: ids.get(raw.id) }));
      else ids.set(raw.id, aqui);
    } else if (raw.id !== undefined) av(`${donde}.id`, aqui, t('validar.idRaro', { id: corto(raw.id) }));

    // estilos (escritorio y móvil)
    for (const vista of ['base', 'mobile']) {
      const r = raw.styles?.[vista];
      if (r === undefined) continue;
      if (!esObj(r)) { av(`${donde}.styles.${vista}`, aqui, t('validar.noObjeto')); continue; }
      for (const [k, v] of Object.entries(r)) {
        if (k in limpio.styles[vista]) continue;
        const d = `${donde}.styles.${vista}.${k}`;
        if (!propiedadPermitida(k)) av(d, aqui, t('validar.estiloDesconocido', { k }) + sugerencia(k, PROPIEDADES_CSS));
        else av(d, aqui, t('validar.estiloValor', { k, v: corto(v) }));
      }
    }

    // contenido
    const c = esObj(raw.content) ? raw.content : {};
    for (const k of Object.keys(c)) {
      if (k in limpio.content) continue;
      const clave = `validar.contenido.${k}`, txt = t(clave);
      av(`${donde}.content.${k}`, aqui, (txt === clave ? t('validar.contenido.otro', { k }) : txt) + ` (${corto(c[k])})`);
    }
    if (TIPOS_TEXTO.includes(raw.type) && typeof c.text !== 'string') av(`${donde}.content.text`, aqui, t('validar.sinTexto'));
    if (raw.type === 'image' && !limpio.content.src) av(`${donde}.content.src`, aqui, t('validar.sinFoto'));
    if (raw.type === 'icon' && !Object.hasOwn(ICONOS, limpio.content.name)) av(`${donde}.content.name`, aqui, t('validar.icono', { n: corto(c.name) }) + sugerencia(c.name, Object.keys(ICONOS)));
    if (c.anchor !== undefined && c.anchor !== '') {
      if (!anchorValido(c.anchor)) av(`${donde}.content.anchor`, aqui, t('validar.anclaRara', { a: corto(c.anchor) }));
      else if (anclas.has(c.anchor)) av(`${donde}.content.anchor`, aqui, t('validar.anclaRepetida', { a: c.anchor, otra: anclas.get(c.anchor) }));
      else anclas.set(c.anchor, aqui);
    }

    // animaciones
    animaciones(raw, limpio, donde, aqui, padreLimpio);

    (raw.children ?? []).forEach((h, i) => nodo(h, limpio.children[i], `${donde}.children[${i}]`, aqui, limpio));
  }

  function animaciones(raw, limpio, donde, aqui, padre) {
    const a = raw.animation;
    if (a === undefined || a === null) return;
    if (!esObj(a)) { av(`${donde}.animation`, aqui, t('validar.noObjeto')); return; }
    const deTipo = GRUPOS_ANIM.filter((g) => g.tipos.includes(raw.type)).map((g) => g.id);
    const limpiaA = limpio.animation ?? {};
    for (const [id, datos] of Object.entries(a)) {
      const d = `${donde}.animation.${id}`;
      const g = GRUPOS_ANIM.find((x) => x.id === id);
      if (!g) { av(d, aqui, t('validar.grupoDesconocido', { id, lista: deTipo.join(', ') }) + sugerencia(id, deTipo)); continue; }
      if (!g.tipos.includes(raw.type)) { av(d, aqui, t('validar.grupoTipo', { id, tipos: g.tipos.join(', ') })); continue; }
      if (g.propio) { // estados (variants): lista propia
        if (!Array.isArray(datos)) av(d, aqui, t('validar.estadosLista'));
        else if ((limpiaA[id]?.length ?? 0) < datos.length) av(d, aqui, t('validar.estadosQuitados', { n: datos.length - (limpiaA[id]?.length ?? 0) }));
        continue;
      }
      if (!esObj(datos)) { av(d, aqui, t('validar.noObjeto')); continue; }
      const principal = g.campos.find((f) => f.key === g.principal);
      if (!(id in limpiaA)) { // se descartó el grupo entero: su campo principal falta o no vale
        const ops = principal?.options?.map(([v]) => v).filter(Boolean);
        av(`${d}.${g.principal}`, aqui, t('validar.principal', { id, k: g.principal, v: corto(datos[g.principal] ?? '') }) + (ops ? ' ' + t('validar.opciones', { lista: ops.join(', ') }) + sugerencia(datos[g.principal], ops) : ''));
        continue;
      }
      // campos sueltos descartados
      for (const [k, v] of Object.entries(datos)) {
        if (k in limpiaA[id]) continue;
        const f = g.campos.find((x) => x.key === k);
        if (!f) { av(`${d}.${k}`, aqui, t('validar.campoDesconocido', { id, k, lista: g.campos.filter((x) => x.key).map((x) => x.key).join(', ') })); continue; }
        if (f.kind === 'select') { const ops = f.options.map(([o]) => o).filter(Boolean); av(`${d}.${k}`, aqui, t('validar.opcionMala', { k, v: corto(v), lista: ops.join(', ') }) + sugerencia(v, ops)); }
        else if (f.kind === 'num') av(`${d}.${k}`, aqui, t('validar.numero', { k, v: corto(v), min: f.min ?? '-∞', max: f.max ?? '∞' }));
        else av(`${d}.${k}`, aqui, t('validar.valorMalo', { k, v: corto(v) }));
      }
      // opciones que existen pero no valen para ESTE tipo de nodo (p. ej. 3D "fija" en una tarjeta con texto)
      const sel = limpiaA[id];
      if (principal?.opcionesNodo && sel[g.principal] && !principal.opcionesNodo(limpio).some(([v]) => v === sel[g.principal])) {
        av(`${d}.${g.principal}`, aqui, t('validar.noParaTipo', { v: sel[g.principal], tipo: t(`validar.tipo.${raw.type}`), lista: principal.opcionesNodo(limpio).map(([v]) => v).filter(Boolean).join(', ') }));
      }
      // las mismas notas que enseña el panel (menos las que solo explican algo: info). Con los valores por defecto puestos:
      // en el editor el grupo nace con ellos; en un JSON escrito a mano pueden faltar (p. ej. el carrusel sin "ver")
      const conDefecto = { ...g.defaults, ...sel };
      for (const f of g.campos) if (f.kind === 'nota' && !f.info && (!f.cuando || f.cuando(conDefecto, conDefecto[g.principal], limpio))) av(d, aqui, f.texto);
      if (g.soloEnEscena && !padre?.animation?.scene?.steps) av(d, aqui, t('escena.sinEscena'));
      if (g.soloEnFiltro && !padre?.animation?.filtro?.effect) av(d, aqui, t('filtroitem.sinFiltro'));
    }
  }

  nodo(raiz, limpia, 'page', '', null);
  return { ok: errores.length === 0, errores, avisos };
}

/** Texto plano de un resultado, listo para copiar y devolvérselo a una IA (o para la consola). */
export function informeTexto({ errores, avisos }) {
  if (!errores.length && !avisos.length) return t('validar.todoBien');
  const linea = (p) => `- ${p.ruta}\n  ${p.mensaje}\n  (${p.donde})`;
  return [
    errores.length ? `${t('validar.errores', { n: errores.length })}\n${errores.map(linea).join('\n')}` : '',
    avisos.length ? `${t('validar.avisos', { n: avisos.length })}\n${avisos.map(linea).join('\n')}` : '',
  ].filter(Boolean).join('\n\n');
}
