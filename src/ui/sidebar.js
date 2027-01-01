// SIDEBAR (izquierda): dos pestañas.
//   Añadir = elementos sueltos (título, imagen…) + secciones ya hechas (bloques, con miniatura de cada variante).
//   Capas  = árbol de la página. Clic = seleccionar (y el lienzo va hasta ahí), ▸/▾ = plegar, duplicar y borrar en la fila (Ctrl+Z lo recupera).
//            Los distintivos dicen qué tiene cada capa sin abrirla: chincheta = fija al hacer scroll, claqueta = escena, chispa = animada.
// Arrastrar una fila: suéltala en el borde de arriba/abajo de otra (= antes/después)
// o en el centro de un contenedor/sección (= dentro). Funciona entre contenedores.

import { t as tr } from '../i18n/index.js';
import { nombreVisible } from '../i18n/nombres.js';
import { traducirMuestras } from '../i18n/muestras.js';
import { getState, subscribe, select, addElement, removeNode, duplicateNode, moveNode, puedeMover } from '../core/store.js';
import { findNode, findParent, walk } from '../core/tree.js';
import { abrirMenuInsercion } from './menu-insercion.js';
import { iniciarGuiaInsercion } from './guia-insercion.js';
import { BLOCKS, createBlock } from '../blocks/index.js';
import { ELEMENTS } from '../blocks/elements.js';
import { conEstilo, estiloDe } from '../blocks/tema.js';
import { iconoSvg } from '../core/icono.js';
import { renderNode, effectiveStyles } from '../render/renderer.js';
import { usaMarquesina } from '../core/marquesina.js';
import { MAX_MIAS } from '../core/plantillas.js';
import { SVG_MAS, SVG_CAPAS, SVG_TIPO, SVG_FIJO, SVG_ESCENA, SVG_CHISPA, SVG_DUPLICAR, SVG_BASURA } from './iconos.js';
import { irAGrupo } from './inspector.js';
import { misPlantillas, alCambiarMias, insertarMiSeccion, quitarMiSeccion } from './galeria.js';

// Estado de la vista (solo mientras la página esté abierta; no va a localStorage con la landing)
let pestanaActiva = 'capas';

const PESTANAS = [
  { id: 'anadir', texto: tr('lateral.anadir'), svg: SVG_MAS },
  { id: 'capas', texto: tr('lateral.capas'), svg: SVG_CAPAS },
];
const NODOS_PARA_PLEGAR = 40; // una página más grande que esto arranca con las secciones plegadas: se ve entera de un vistazo

export function initSidebar(host) {
  host.innerHTML = `
    <div class="sb-contenido">
      <div class="sb-barra"><div class="sb-tabs" role="tablist" aria-label="${tr('lateral.paneles')}"></div></div>
      <p class="sb-hint" id="hint-elemento" role="status"></p>
      <div class="sb-panel" role="tabpanel" id="panel-anadir" aria-labelledby="tab-anadir" hidden>
        <div id="mis-secciones">
          <h2><button type="button" aria-controls="lista-mias">${tr('lateral.misSecciones')} <small></small></button></h2>
          <div id="lista-mias"></div>
        </div>
        <h2>${tr('lateral.elementos')}</h2>
        <div class="bloques paleta" id="botones-elementos"></div>
        <h2>${tr('lateral.bloques')}</h2>
        <div id="botones-bloques"></div>
      </div>
      <div class="sb-panel" role="tabpanel" id="panel-capas" aria-labelledby="tab-capas">
        <div class="capas-cab"><span>${tr('lateral.capasAyuda')}</span><button type="button" id="btn-plegar-todo"></button></div>
        <ul class="lista arbol" id="arbol"></ul>
      </div>
    </div>
  `;
  const arbol = host.querySelector('#arbol');
  const botonesEl = host.querySelector('#botones-elementos');
  const botonesBl = host.querySelector('#botones-bloques');
  const hint = host.querySelector('#hint-elemento');
  const guia = iniciarGuiaInsercion(hint, (boton, id, titulo, cerrar) =>
    abrirMenuInsercion(boton, id, titulo, cerrar, { miniatura, crearElemento, estilo: estiloPagina() }));

  // ---- Pestañas ----
  const listaTabs = host.querySelector('.sb-tabs');
  const tabs = PESTANAS.map((p) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sb-tab';
    b.id = `tab-${p.id}`;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', `panel-${p.id}`);
    b.innerHTML = `${p.svg}<span>${p.texto}</span>`;
    b.addEventListener('click', () => activar(p.id));
    b.addEventListener('keydown', (e) => {
      const i = PESTANAS.findIndex((x) => x.id === pestanaActiva);
      const j = e.key === 'ArrowRight' ? (i + 1) % PESTANAS.length
        : e.key === 'ArrowLeft' ? (i + PESTANAS.length - 1) % PESTANAS.length
        : e.key === 'Home' ? 0 : e.key === 'End' ? PESTANAS.length - 1 : -1;
      if (j < 0) return;
      e.preventDefault();
      activar(PESTANAS[j].id);
      tabs[j].focus();
    });
    listaTabs.appendChild(b);
    return b;
  });
  function activar(id) {
    pestanaActiva = id;
    hint.hidden = id !== 'anadir';
    guia.ocultar();
    PESTANAS.forEach((p, i) => {
      const on = p.id === id;
      tabs[i].setAttribute('aria-selected', String(on));
      tabs[i].tabIndex = on ? 0 : -1;
      host.querySelector(`#panel-${p.id}`).hidden = !on;
    });
    if (id === 'capas') verActiva();
    else mostrarMias();
  }

  // Estilo de la página (Ajustes de la página): con él se crean los bloques, los elementos y sus miniaturas
  const estiloPagina = () => estiloDe(getState().page);

  const crearElemento = e => traducirMuestras(conEstilo(estiloPagina(), () => e.crear()));

  // ---- Elementos sueltos ----
  ELEMENTS.forEach((e) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.innerHTML = `${SVG_TIPO[e.id] ?? SVG_TIPO[e.type]}<span>${e.label}</span>`;
    guia.registrar(btn, e.type);
    btn.addEventListener('click', () => addElement(crearElemento(e)));
    botonesEl.appendChild(btn);
  });

  // ---- Bloques: acordeón de UN solo bloque abierto a la vez ----
  // Antes era <details>: su evento "toggle" llega un fotograma tarde, así que al abrir B el A seguía
  // abierto un instante (el panel crecía) y luego se cerraba de golpe = salto. Ahora cada bloque es un
  // botón + un cuerpo que se anima con grid-template-rows 0fr -> 1fr (CSS); abrir B y cerrar A es un
  // solo cambio síncrono, y se anima a la vez.
  const bloques = [];
  const panelBl = host.querySelector('#panel-anadir'); // el que hace scroll
  const sinAnim = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let anclaRaf = 0;

  function fijar(bl, abierto) {
    bl.el.classList.toggle('abierto', abierto);
    bl.btn.setAttribute('aria-expanded', String(abierto));
    bl.cuerpo.inert = !abierto; // cerrado: no se puede tabular dentro (inert también oculta a lectores)
    bl.cuerpo.setAttribute('aria-hidden', String(!abierto));
  }

  function alternar(bl) {
    const abrir = !bl.el.classList.contains('abierto');
    if (abrir) bl.miniaturas();
    const top0 = bl.btn.getBoundingClientRect().top;
    bloques.forEach((o) => fijar(o, o === bl && abrir));
    // Mantener el título pulsado donde estaba mientras el otro se cierra/abre
    cancelAnimationFrame(anclaRaf);
    const ancla = () => { panelBl.scrollTop += bl.btn.getBoundingClientRect().top - top0; };
    if (sinAnim()) { ancla(); if (abrir) bl.el.scrollIntoView({ block: 'nearest' }); return; }
    const t0 = performance.now();
    const paso = (t) => {
      ancla();
      if (t - t0 < 220) anclaRaf = requestAnimationFrame(paso);
      else if (abrir) bl.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); // si quedó cortado abajo
    };
    anclaRaf = requestAnimationFrame(paso);
  }

  // Miniatura: la variante real dibujada a 1100 px y encogida. Va en un shadow DOM (ni los estilos del editor entran, ni los suyos salen)
  // y solo se dibuja la primera vez que se abre su bloque.
  const ANCHO_MINI = 1100, ALTO_MINI = 130;
  function miniatura(nodo, compacta = false) {
    const caja = document.createElement('span');
    caja.className = 'mini-caja';
    caja.setAttribute('aria-hidden', 'true');
    caja.inert = true;
    const raiz = caja.attachShadow({ mode: 'open' });
    raiz.innerHTML = `<style>:host{display:block;overflow:hidden;pointer-events:none}.m{width:${ANCHO_MINI}px;transform-origin:0 0;background:#fff;color:#111;font:16px system-ui,sans-serif;line-height:normal;text-align:left}img{max-width:100%;display:block}</style><div class="m"></div>`;
    const m = raiz.querySelector('.m');
    m.appendChild(renderNode(nodo, 'desktop'));
    requestAnimationFrame(() => {
      if (!caja.isConnected) return;
      const k = caja.clientWidth / ANCHO_MINI;
      m.style.transform = `scale(${k})`;
      if (compacta) {
        const fondo = getComputedStyle(m.firstElementChild).backgroundColor;
        if (fondo !== 'rgba(0, 0, 0, 0)') caja.style.backgroundColor = fondo;
        m.style.translate = '0 ' + Math.max(0, (caja.clientHeight - m.offsetHeight * k) / 2) + 'px';
        return;
      }
      caja.style.height = `${Math.max(34, Math.min(ALTO_MINI, m.offsetHeight * k))}px`;
    });
    return caja;
  }

  BLOCKS.forEach((b) => {
    const el = document.createElement('div');
    el.className = 'bloque';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bloque-titulo';
    btn.textContent = b.label;
    const cuerpo = document.createElement('div');
    cuerpo.className = 'bloque-cuerpo';
    const vars = document.createElement('div');
    vars.className = 'variantes';
    const pendientes = [];
    // retirada: variante vieja que ya no se ofrece (las escenas viejas, 2026-12-04); lo guardado con ella sigue funcionando
    Object.entries(b.variants).filter(([, v]) => !v.retirada).forEach(([clave, v]) => {
      const vb = document.createElement('button');
      vb.type = 'button';
      const nombre = document.createElement('span');
      nombre.textContent = `+ ${v.label}`;
      vb.append(nombre);
      // la miniatura se (re)dibuja con el estilo de la página: si cambia, se tira la vieja
      pendientes.push(() => { vb.querySelector('.mini-caja')?.remove(); vb.prepend(miniatura(createBlock(b.id, clave, estiloPagina()))); });
      guia.registrar(vb, 'section', b.alInicio);
      vb.addEventListener('click', () => addElement(createBlock(b.id, clave, estiloPagina())));
      vars.appendChild(vb);
    });
    cuerpo.appendChild(vars);
    el.append(btn, cuerpo);
    // miniaturas(): dibuja las de este bloque si faltan o si se hicieron con otro estilo
    const bl = { el, btn, cuerpo, hechas: null, miniaturas() {
      if (bl.hechas === estiloPagina()) return;
      bl.hechas = estiloPagina();
      pendientes.forEach((f) => f());
    } };
    btn.addEventListener('click', () => alternar(bl));
    fijar(bl, false);
    bloques.push(bl);
    botonesBl.appendChild(el);
  });

  // ---- Mis secciones: las que el usuario guardó (cabecera del inspector de una sección → marcador). Arriba del todo:
  // es su acceso rápido a lo que ya hizo. Se insertan como un bloque. Lo guardado vive en ui/galeria.js (localStorage).
  const cajaMias = host.querySelector('#mis-secciones');
  const desplegarMias = cajaMias.querySelector('h2 button');
  const listaMias = cajaMias.querySelector('#lista-mias');
  const claveMias = 'editor-landings:mis-secciones-plegadas';
  try { listaMias.hidden = localStorage.getItem(claveMias) === '1'; } catch { /* sin almacenamiento */ }
  desplegarMias.addEventListener('click', () => {
    listaMias.hidden = !listaMias.hidden;
    try { localStorage.setItem(claveMias, listaMias.hidden ? '1' : '0'); } catch { /* solo esta sesión */ }
    mostrarMias();
  });
  function pintarMias() {
    cajaMias.querySelector('small').textContent = `${misPlantillas().secciones.length}/${MAX_MIAS}`;
    listaMias.replaceChildren();
    mostrarMias();
  }
  function mostrarMias() {
    desplegarMias.setAttribute('aria-expanded', String(!listaMias.hidden));
    // Las miniaturas necesitan el ancho real del panel. Se crean al abrirlo por primera vez.
    if (listaMias.hidden || panelBl.hidden || listaMias.childElementCount) return;
    const lista = misPlantillas().secciones;
    listaMias.innerHTML = lista.length ? '<div class="mis-secciones"></div>' : `<p class="sb-hint mias-vacia">${tr('lateral.misSeccionesVacia')}</p>`;
    const caja = listaMias.querySelector('.mis-secciones');
    for (const s of lista) {
      const fila = document.createElement('div');
      fila.className = 'mia';
      const usar = document.createElement('button');
      usar.type = 'button';
      usar.className = 'mia-usar';
      usar.dataset.mia = s.id;
      usar.title = tr('lateral.anadirMia', { nombre: s.nombre });
      const nombre = document.createElement('span');
      nombre.textContent = s.nombre;
      usar.append(miniatura(s.nodo), nombre);
      guia.registrar(usar, 'section');
      usar.addEventListener('click', () => insertarMiSeccion(s.id));
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'mia-quitar';
      x.title = tr('lateral.quitarMia', { nombre: s.nombre });
      x.setAttribute('aria-label', x.title);
      x.innerHTML = SVG_BASURA;
      x.addEventListener('click', () => quitarMiSeccion(s.id));
      fila.append(usar, x);
      caja.append(fila);
    }
  }
  pintarMias();
  alCambiarMias(pintarMias);

  // ---- Árbol de capas ----
  const plegados = new Set(); // ids de nodos plegados (solo vista, no se guarda)
  let arrastrado = null; // id del nodo que se arrastra
  let reveladoId = null; // última selección cuyos ancestros se desplegaron

  function limpiarMarcas() {
    arbol.querySelectorAll('.drop-antes, .drop-despues, .drop-dentro, .arrastrando').forEach((li) => li.classList.remove('drop-antes', 'drop-despues', 'drop-dentro', 'arrastrando'));
  }

  /** Según dónde cae el ratón sobre la fila, decide el destino válido (o null). */
  function destinoDe(page, fila, e) {
    const nodo = findNode(page, fila.dataset.id);
    const r = fila.getBoundingClientRect();
    const y = (e.clientY - r.top) / r.height;
    const zona = y < 0.3 ? 'antes' : y > 0.7 ? 'despues' : 'dentro';
    const padre = findParent(page, nodo.id);
    const i = padre.children.indexOf(nodo);
    const opciones = {
      antes: { parentId: padre.id, index: i, marca: 'drop-antes' },
      despues: { parentId: padre.id, index: i + 1, marca: 'drop-despues' },
      dentro: { parentId: nodo.id, index: nodo.children.length, marca: 'drop-dentro' },
    };
    // Si la zona preferida no es válida, se prueba "dentro" (p. ej. soltar un título sobre una sección)
    for (const z of [zona, 'dentro']) {
      const o = opciones[z];
      if (puedeMover(page, arrastrado, o.parentId)) return o;
    }
    return null;
  }

  /** Distintivos de la fila: [svg, título, grupo del inspector al que lleva]. */
  function distintivos(nodo, viewMode, page) {
    const d = [];
    const a = nodo.animation ?? {};
    if (effectiveStyles(nodo, viewMode).position === 'sticky') d.push([SVG_FIJO, tr('capa.fija'), 'pegado']);
    if (a.scene?.steps) d.push([SVG_ESCENA, tr('capa.escena'), 'scene']);
    if (a.scenestep?.effect && findParent(page, nodo.id)?.animation?.scene?.steps) d.push([SVG_ESCENA, tr('capa.paso'), 'scenestep']);
    const otras = Object.keys(a).filter((k) => k !== 'scene' && k !== 'scenestep');
    if (otras.length || usaMarquesina(nodo)) d.push([SVG_CHISPA, tr('capa.animada'), otras[0] ?? 'marquesina']);
    return d;
  }

  function fila(nodo, nivel, selectedId, viewMode) {
    const li = document.createElement('li');
    li.className = nodo.id === selectedId ? 'activa' : '';
    li.dataset.id = nodo.id;
    li.draggable = true;
    li.style.paddingLeft = `${4 + nivel * 13}px`;

    const plegar = document.createElement('button');
    plegar.type = 'button';
    plegar.className = 'plegar';
    plegar.dataset.capaControl = 'plegar';
    plegar.textContent = nodo.children.length ? (plegados.has(nodo.id) ? '▸' : '▾') : '';
    plegar.setAttribute('aria-label', tr('capa.plegar', { nombre: nombreVisible(nodo.name) }));
    plegar.setAttribute('aria-expanded', String(!plegados.has(nodo.id)));
    if (!nodo.children.length) plegar.disabled = true;
    plegar.addEventListener('click', (e) => {
      e.stopPropagation();
      if (plegados.has(nodo.id)) plegados.delete(nodo.id); else plegados.add(nodo.id);
      dibujar();
    });

    const icono = document.createElement('i');
    icono.innerHTML = nodo.type === 'icon' ? iconoSvg(nodo.content.name, 14) : SVG_TIPO[usaMarquesina(nodo) ? 'marquesina' : nodo.type]; // en un Icono se ve el elegido
    const nombre = document.createElement('span');
    nombre.textContent = nombreVisible(nodo.name);
    nombre.title = nombreVisible(nodo.name);
    const elegir = document.createElement('button');
    elegir.type = 'button';
    elegir.className = 'capa-nombre';
    elegir.dataset.capaControl = 'elegir';
    if (nodo.id === selectedId) elegir.setAttribute('aria-current', 'true');
    icono.setAttribute('aria-hidden', 'true');
    elegir.append(icono, nombre);

    const marcas = document.createElement('em');
    marcas.className = 'marcas';
    for (const [svg, titulo, grupo] of distintivos(nodo, viewMode, getState().page)) {
      const m = document.createElement('button');
      m.type = 'button';
      m.className = 'marca-capa';
      m.dataset.capaControl = `marca:${grupo}`;
      m.innerHTML = svg;
      m.title = titulo;
      m.setAttribute('aria-label', `${titulo}: ${nombreVisible(nodo.name)}`);
      m.addEventListener('click', (e) => { e.stopPropagation(); select(nodo.id); irAGrupo(grupo); });
      marcas.appendChild(m);
    }

    const dup = document.createElement('button');
    dup.type = 'button';
    dup.innerHTML = SVG_DUPLICAR;
    dup.className = 'accion';
    dup.dataset.capaControl = 'duplicar';
    dup.title = tr('comun.duplicar');
    dup.setAttribute('aria-label', `${tr('comun.duplicar')}: ${nombreVisible(nodo.name)}`);
    dup.addEventListener('click', (e) => { e.stopPropagation(); duplicateNode(nodo.id); });

    const borrar = document.createElement('button');
    borrar.type = 'button';
    borrar.innerHTML = SVG_BASURA;
    borrar.title = tr('comun.borrar');
    borrar.setAttribute('aria-label', `${tr('comun.borrar')}: ${nombreVisible(nodo.name)}`);
    borrar.className = 'accion borrar';
    borrar.dataset.capaControl = 'borrar';
    borrar.addEventListener('click', (e) => { e.stopPropagation(); removeNode(nodo.id); });

    li.append(plegar, elegir, dup, borrar, marcas); // los distintivos van al final: no se mueven cuando aparecen duplicar y borrar
    for (let n = 0; n < nivel; n++) { // una línea por cada nivel de profundidad
      const guia = document.createElement('b');
      guia.className = 'guia';
      guia.style.left = `${11 + n * 13}px`;
      li.appendChild(guia);
    }
    li.addEventListener('click', () => select(nodo.id));

    // ---- Arrastrar y soltar ----
    li.addEventListener('dragstart', (e) => {
      arrastrado = nodo.id;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', nodo.id); // Firefox exige setData
      li.classList.add('arrastrando');
    });
    li.addEventListener('dragover', (e) => {
      if (!arrastrado) return;
      const d = destinoDe(getState().page, li, e);
      limpiarMarcas();
      if (!d) return; // sin preventDefault: el cursor muestra "no permitido"
      e.preventDefault();
      li.classList.add(d.marca);
    });
    li.addEventListener('drop', (e) => {
      if (!arrastrado) return;
      const d = destinoDe(getState().page, li, e);
      const id = arrastrado;
      arrastrado = null;
      limpiarMarcas();
      if (!d) return;
      e.preventDefault();
      plegados.delete(d.parentId); // que se vea lo recién soltado
      moveNode(id, d.parentId, d.index);
    });
    li.addEventListener('dragend', () => { arrastrado = null; limpiarMarcas(); });
    return li;
  }

  /** La fila seleccionada siempre a la vista (al elegir algo en el lienzo, Capas lo sigue). */
  function verActiva() { arbol.querySelector('li.activa')?.scrollIntoView({ block: 'nearest' }); }

  // Plegar / desplegar todas las secciones
  const btnPlegar = host.querySelector('#btn-plegar-todo');
  const conHijos = () => { const ids = []; getState().page.children.forEach((s) => walk(s, (n) => { if (n.children.length) ids.push(n.id); })); return ids; };
  const todoPlegado = () => getState().page.children.filter((s) => s.children.length).every((s) => plegados.has(s.id));
  btnPlegar.addEventListener('click', () => {
    const plegar = !todoPlegado();
    conHijos().forEach((id) => (plegar ? plegados.add(id) : plegados.delete(id)));
    dibujar();
  });

  function dibujar() {
    const { page, selectedId, viewMode } = getState();
    const control = document.activeElement?.closest('[data-capa-control]');
    const filaConFoco = control && arbol.contains(control) ? control.closest('li') : null;
    const indiceConFoco = filaConFoco ? [...arbol.children].indexOf(filaConFoco) : -1;
    // Al CAMBIAR la selección se despliegan sus ancestros para que se vea.
    // Si la selección es la misma (p. ej. al plegar a mano), se respeta lo plegado.
    const cambio = selectedId !== reveladoId;
    if (selectedId && cambio) {
      for (let p = findParent(page, selectedId); p; p = findParent(page, p.id)) plegados.delete(p.id);
    }
    reveladoId = selectedId;

    arbol.replaceChildren();
    host.querySelector('.capas-cab').hidden = !page.children.length;
    btnPlegar.textContent = tr(todoPlegado() ? 'capa.desplegarTodo' : 'capa.plegarTodo');
    if (!page.children.length) {
      arbol.innerHTML = `<li class="vacio">${tr('lateral.sinSecciones')}</li>`;
      if (filaConFoco) host.querySelector('#tab-capas').focus({ preventScroll: true });
      return;
    }
    const recorrer = (nodos, nivel) => nodos.forEach((n) => {
      arbol.appendChild(fila(n, nivel, selectedId, viewMode));
      if (n.children.length && !plegados.has(n.id)) recorrer(n.children, nivel + 1);
    });
    recorrer(page.children, 0);
    if (cambio) verActiva();
    if (filaConFoco) {
      const misma = arbol.querySelector(`li[data-id="${CSS.escape(filaConFoco.dataset.id)}"]`);
      const selector = `[data-capa-control="${CSS.escape(control.dataset.capaControl)}"]:not(:disabled)`;
      const vecina = arbol.children[Math.min(indiceConFoco, arbol.children.length - 1)];
      const destino = misma?.querySelector(selector) ?? (misma ?? vecina)?.querySelector('.capa-nombre');
      destino?.focus({ preventScroll: true });
    }
  }

  // Arranque: página vacía -> Añadir (lo único que se puede hacer); página grande -> secciones plegadas
  let total = 0;
  walk(getState().page, () => { total++; });
  if (total > NODOS_PARA_PLEGAR) getState().page.children.forEach((s) => walk(s, (n) => { if (n.children.length) plegados.add(n.id); }));
  activar(getState().page.children.length ? 'capas' : 'anadir');

  subscribe(() => {
    dibujar(); guia.actualizar();
    // si cambió el estilo de la página, el bloque abierto rehace sus miniaturas (los cerrados, al abrirse)
    bloques.forEach((bl) => { if (bl.el.classList.contains('abierto')) bl.miniaturas(); });
  });
  dibujar();
}
