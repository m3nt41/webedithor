// Indicación de Añadir. Solo se mide el DOM ya dibujado, en píxeles de pantalla.
import { destinoInsercion, getState } from '../core/store.js';
import { t } from '../i18n/index.js';
import { nombreVisible } from '../i18n/nombres.js';
import { escalaDe } from '../render/escala.js';

function vecinos({ padre, indice }) {
  return { anterior: nombreVisible(padre.children[indice - 1].name), siguiente: nombreVisible(padre.children[indice].name) };
}

function descripcion({ modo, padre, indice }) {
  if (modo === 'entre') return t('lateral.entre', vecinos({ padre, indice }));
  if (modo === 'inicio') return t('lateral.alInicio');
  if (modo === 'final') return t('lateral.alFinal');
  if (modo === 'nueva') return t('lateral.nuevaSeccion');
  if (modo === 'despues') return t('lateral.despuesDe', { nombre: nombreVisible(padre.children[indice - 1].name) });
  return t('lateral.dentroDe', { nombre: nombreVisible(padre.name) });
}

// La línea marca el límite entre dos hijos, no el tamaño que tendrá el nuevo.
// Si al insertar se pueden redistribuir las filas, señalar solo la caja.
function medir(stage, { padre, indice }) {
  const buscar = n => stage.querySelector(`[data-id="${CSS.escape(n.id)}"]`);
  const caja = buscar(padre);
  if (!caja) return null;
  const r = (padre.type === 'page' && !padre.children.length ? stage : caja).getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const contorno = { tipo: 'caja', x: r.left, y: r.top, w: r.width, h: r.height };
  const css = getComputedStyle(caja);
  const flex = css.display.includes('flex');
  if (!padre.children.length || css.display.includes('grid') || (flex && css.flexWrap !== 'nowrap')) return contorno;

  const anterior = padre.children[indice - 1], siguiente = padre.children[indice];
  const a = anterior && buscar(anterior)?.getBoundingClientRect();
  const b = siguiente && buscar(siguiente)?.getBoundingClientRect();
  if ((anterior && !a?.width) || (siguiente && !b?.width)) return contorno;
  const fila = flex && css.flexDirection.startsWith('row');
  const inverso = (flex && css.flexDirection.endsWith('reverse')) !== (fila && css.direction === 'rtl');
  const [primero, ultimo] = inverso ? [b, a] : [a, b];
  const inicio = fila ? 'left' : 'top', fin = fila ? 'right' : 'bottom';
  const desde = primero ? primero[fin] : r[inicio];
  const hasta = ultimo ? ultimo[inicio] : r[fin];
  if (hasta < desde - 1) return contorno;
  const pos = primero && ultimo ? (desde + hasta) / 2
    : primero ? desde + Math.min(8, (hasta - desde) / 2) : hasta;
  // Una inserción dentro de la sección respeta su relleno. Entre secciones ocupa la página.
  const k = escalaDe(stage);
  const margen = lado => (parseFloat(css['padding' + lado]) + parseFloat(css['border' + lado + 'Width'])) * k;
  if (fila) {
    const y = r.top + margen('Top'), h = r.bottom - margen('Bottom') - y;
    return h > 0 ? { tipo: 'vertical', x: pos - 1, y, w: 2, h } : contorno;
  }
  const x = r.left + margen('Left'), w = r.right - margen('Right') - x;
  return w > 0 ? { tipo: 'horizontal', x, y: pos - 1, w, h: 2 } : contorno;
}

export function iniciarGuiaInsercion(hint, abrirMenu) {
  const host = document.querySelector('#preview');
  const capa = document.createElement('div');
  capa.className = 'guia-insercion';
  capa.hidden = true;
  const marca = document.createElement('div');
  marca.setAttribute('aria-hidden', 'true');
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.hidden = true;
  boton.setAttribute('aria-haspopup', 'dialog');
  boton.className = 'insertar-entre';
  capa.append(marca, boton);
  host.append(capa);
  let activo = null, destino, raf = 0;
  // El hueco se identifica por la sección que lo sigue. Solo dura hasta la siguiente edición.
  let borde = null, cerrarMenu = null, espera;

  function dibujar() {
    raf = 0;
    const stage = host.querySelector('.stage');
    if (!destino || !stage) return;
    const m = medir(stage, destino);
    capa.hidden = !m;
    if (!m) return;
    const h = host.getBoundingClientRect();
    // Fuera del árbol editable y recortada al área útil, incluso al 100 %.
    capa.style.cssText = `left:${h.left}px;top:${h.top}px;width:${host.clientWidth}px;height:${host.clientHeight}px`;
    marca.className = m.tipo;
    marca.style.cssText = `left:${m.x - h.left}px;top:${m.y - h.top}px;width:${m.w}px;height:${m.h}px`;
    boton.hidden = destino.modo !== 'entre';
    if (!boton.hidden) {
      // A la izquierda del tramo visible para dejar libre el tirador central de altura.
      boton.style.left = Math.max(0, m.x - h.left) + 34 + 'px';
      boton.style.top = m.y - h.top + 1 + 'px';
      boton.classList.toggle('elegido', !!cerrarMenu);
      boton.title = cerrarMenu ? t('lateral.cancelarEntre') : t('lateral.insertarEntre', vecinos(destino));
      boton.setAttribute('aria-label', boton.title);
    }
  }
  function programar() {
    if (destino && !raf) raf = requestAnimationFrame(dibujar);
  }
  function actualizar() {
    const estado = getState();
    if (cerrarMenu) return cerrarMenu();
    const actual = destinoInsercion(estado, activo?.tipo ?? 'text', activo?.inicio);
    destino = activo ? actual : null;
    if (!destino) capa.hidden = true;
    programar();
    if (hint.hidden) return;
    const texto = descripcion(actual);
    if (hint.textContent !== texto) hint.textContent = hint.title = texto;
    hint.classList.toggle('indicando', !!destino);
  }
  function ocultar() {
    activo = null;
    clearTimeout(espera);
    borde = null;
    actualizar();
  }

  // Medir solo la sección bajo el puntero. Cruzar un límite de paso no muestra el botón.
  function retirarBorde() {
    if (borde && !cerrarMenu) ocultar();
  }
  host.addEventListener('pointermove', e => {
    if (cerrarMenu || boton.contains(e.target)) return;
    if (e.buttons || e.pointerType === 'touch' || document.activeElement?.isContentEditable) return retirarBorde();
    // Se puede cruzar el tirador de altura camino al + sin perder la guía.
    if (borde && !capa.hidden && Math.abs(e.clientY - marca.getBoundingClientRect().top) <= 20) return;
    const seccion = e.target.closest('.stage [data-type="page"] > [data-type="section"]');
    if (!seccion) return retirarBorde();
    const r = seccion.getBoundingClientRect();
    const siguiente = Math.abs(e.clientY - r.top) <= 10 ? seccion
      : Math.abs(e.clientY - r.bottom) <= 10 ? seccion.nextElementSibling : null;
    if (!siguiente?.previousElementSibling) return retirarBorde();
    if (borde === siguiente) return;
    retirarBorde();
    borde = siguiente;
    espera = setTimeout(() => {
      if (!siguiente.isConnected) return retirarBorde();
      destino = destinoInsercion(getState(), 'section', false, siguiente.dataset.id);
      programar();
    }, 120);
  });
  host.addEventListener('pointerleave', retirarBorde);
  host.addEventListener('scroll', retirarBorde, true);
  boton.addEventListener('click', () => {
    if (cerrarMenu) return cerrarMenu();
    if (!borde || !destino) return;
    cerrarMenu = abrirMenu(boton, borde.dataset.id, descripcion(destino), () => {
      cerrarMenu = null;
      ocultar();
    });
    dibujar();
  });
  function registrar(btn, tipo, inicio = false) {
    btn.setAttribute('aria-describedby', hint.id);
    const mostrar = () => {
      if (cerrarMenu) return;
      activo = { btn, tipo, inicio };
      actualizar();
    };
    const salir = () => { if (activo?.btn === btn) ocultar(); };
    btn.addEventListener('pointerenter', mostrar);
    btn.addEventListener('pointerleave', salir);
    btn.addEventListener('focus', mostrar);
    btn.addEventListener('blur', salir);
    btn.addEventListener('click', e => { if (e.detail) salir(); });
  }
  host.addEventListener('scroll', programar, true);
  host.addEventListener('escala', programar, true);
  window.addEventListener('resize', programar);
  window.addEventListener('blur', ocultar);
  return { registrar, actualizar, ocultar };
}
