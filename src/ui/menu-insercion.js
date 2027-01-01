// Menú del hueco entre secciones. La guía mantiene el punto de inserción mientras se navega.
import { t } from '../i18n/index.js';
import { BLOCKS, createBlock } from '../blocks/index.js';
import { ELEMENTS } from '../blocks/elements.js';
import { addElement } from '../core/store.js';
import { misPlantillas, insertarMiSeccion } from './galeria.js';
import { SVG_TIPO, SVG_CAPAS, SVG_MARCADOR } from './iconos.js';

export function abrirMenuInsercion(ancla, antesDe, entre, alCerrar, { miniatura, crearElemento, estilo }) {
  const menu = document.createElement('div');
  menu.className = 'menu-insercion';
  menu.setAttribute('role', 'dialog');
  menu.setAttribute('aria-label', entre);
  const cabecera = document.createElement('div'), lista = document.createElement('div');
  cabecera.className = 'mas-top';
  lista.className = 'mas-lista';
  menu.append(cabecera, lista);
  document.body.append(menu);
  const eventos = new AbortController();
  const { signal } = eventos;
  const preview = document.querySelector('#preview');
  let anterior = null;

  // Anclar una sola vez. Al entrar en listas largas se desplaza su contenido y la cabecera se queda quieta.
  const a = ancla.getBoundingClientRect(), r = preview.getBoundingClientRect();
  const top = Math.max(r.top + 10, Math.min(a.top - 6, r.bottom - 282));
  menu.style.top = top + 'px';
  menu.style.maxHeight = Math.min(435, r.bottom - top - 12) + 'px';
  menu.style.left = Math.max(r.left + 6, Math.min(a.right + 8, r.right - menu.offsetWidth - 10)) + 'px';

  function cerrar() {
    if (signal.aborted) return;
    eventos.abort();
    menu.remove();
    alCerrar();
  }
  function flecha(volver = false) {
    const span = document.createElement('span');
    span.innerHTML = '<svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 3l5 5-5 5"/></svg>';
    if (volver) span.style.transform = 'rotate(180deg)';
    return span;
  }
  function nivel(titulo, volver, filas, indice = 0) {
    anterior = volver;
    const tituloEl = document.createElement(volver ? 'button' : 'span');
    if (volver) {
      tituloEl.append(flecha(true));
      tituloEl.onclick = volver;
      tituloEl.setAttribute('aria-label', t('previa.volver'));
    }
    const texto = document.createElement('span');
    texto.textContent = titulo;
    texto.title = titulo;
    tituloEl.append(texto);
    cabecera.replaceChildren(tituloEl);
    lista.replaceChildren();
    for (const { nombre, icono, abrir, insertar, cantidad, muestra } of filas) {
      const btn = document.createElement('button');
      btn.type = 'button';
      if (icono) {
        const svg = document.createElement('span');
        svg.innerHTML = icono;
        btn.append(svg);
      }
      if (muestra) {
        btn.className = 'mas-tarjeta';
        btn.append(miniatura(muestra, true));
      }
      const etiqueta = document.createElement('span');
      etiqueta.className = 'mas-nombre';
      etiqueta.textContent = nombre;
      btn.append(etiqueta);
      if (cantidad != null) {
        const n = document.createElement('small');
        n.textContent = cantidad;
        btn.append(n);
        btn.disabled = !cantidad;
      }
      if (abrir) {
        btn.append(flecha());
        btn.dataset.submenu = '';
        btn.onclick = abrir;
      } else btn.onclick = () => { cerrar(); insertar(); };
      lista.append(btn);
    }
    lista.scrollTop = 0;
    lista.children[indice]?.focus();
  }

  const elemento = e => ({
    nombre: e.label, icono: SVG_TIPO[e.id] ?? SVG_TIPO[e.type],
    insertar: () => addElement(crearElemento(e), antesDe),
  });
  const variantes = b => Object.entries(b.variants).filter(([, v]) => !v.retirada);
  const elementos = t('lateral.elementos'), hechas = t('lateral.bloques'), propias = t('lateral.misSecciones');
  function inicio(indice = 0) {
    nivel(entre, null, [
      elemento(ELEMENTS.find(e => e.type === 'section')),
      { nombre: elementos, icono: SVG_TIPO.container, abrir: () =>
        nivel(elementos, () => inicio(1), ELEMENTS.filter(e => e.type !== 'section').map(elemento)) },
      { nombre: hechas, icono: SVG_CAPAS, abrir: () => bloques() },
      { nombre: propias, icono: SVG_MARCADOR, cantidad: misPlantillas().secciones.length, abrir: () =>
        nivel(propias, () => inicio(3), misPlantillas().secciones.map(s => ({
          nombre: s.nombre, muestra: s.nodo, insertar: () => insertarMiSeccion(s.id, antesDe),
        }))) },
    ], indice);
  }
  function bloques(indice = 0) {
    nivel(hechas, () => inicio(2), BLOCKS.map((b, i) => ({
      nombre: b.label, cantidad: variantes(b).length,
      abrir: () => nivel(b.label, () => bloques(i), variantes(b).map(([clave, v]) => {
        const nodo = createBlock(b.id, clave, estilo);
        return { nombre: v.label, muestra: nodo, insertar: () => addElement(nodo, antesDe) };
      })),
    })), indice);
  }

  const fuera = e => { if (!menu.contains(e.target) && !ancla.contains(e.target)) cerrar(); };
  document.addEventListener('pointerdown', fuera, { signal, capture: true });
  document.addEventListener('focusin', fuera, { signal });
  window.addEventListener('blur', cerrar, { signal });
  window.addEventListener('resize', cerrar, { signal });
  preview.addEventListener('scroll', cerrar, { signal });
  menu.addEventListener('keydown', e => {
    e.stopPropagation();
    const botones = [...lista.querySelectorAll('button:enabled')], i = botones.indexOf(e.target);
    const siguiente = { ArrowDown: (i + 1) % botones.length, ArrowUp: i <= 0 ? botones.length - 1 : i - 1, Home: 0, End: botones.length - 1 }[e.key];
    if (e.key === 'Escape') cerrar();
    else if (e.key === 'ArrowLeft' || e.key === 'Backspace') anterior?.();
    else if (e.key === 'ArrowRight' && e.target.hasAttribute('data-submenu')) e.target.click();
    else if (siguiente != null) botones[siguiente].focus();
    else return;
    e.preventDefault();
  });
  inicio();
  return cerrar;
}
