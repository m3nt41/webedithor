// VISTA PREVIA: capa a pantalla completa con un iframe que muestra EXACTAMENTE el HTML exportado.
// - Se regenera cada vez que se abre (exportHTML(getState().page) -> srcdoc).
// - No toca el estado del editor.
// - ↻ Reiniciar: regenera el srcdoc (recarga el iframe desde el inicio, scroll arriba) para ver de nuevo las animaciones; conserva Escritorio/Móvil.
// - Móvil: el iframe mide 390px de ancho (así los @media y 100svh responden de verdad).
// - El ojo (activo) sustituye a la X: cae EXACTAMENTE sobre el ojo de la barra del editor (se mide con getBoundingClientRect) para abrir y cerrar sin mover el ratón.
// - Esc cierra, también cuando el foco está dentro del iframe.
// - SEGURIDAD: el iframe lleva sandbox="allow-scripts" SIN allow-same-origin. Según MDN, sin ese permiso el contenido se trata como
//   de un origen especial que siempre falla la política de mismo origen: un script de la página (p. ej. de un .json ajeno) NO puede
//   leer el DOM del editor ni su localStorage. Con allow-scripts + allow-same-origin el documento podría quitarse el sandbox, por eso
//   nunca van juntos. Consecuencia: el editor ya no puede tocar el documento del iframe (contentDocument es null), así que Esc y las
//   anclas # las atiende un script puente que SOLO se añade al srcdoc de la vista previa (no al export) y avisa con postMessage.

import { t } from '../i18n/index.js';
import { getState } from '../core/store.js';
import { exportHTML } from '../export/exporter.js';
import { SVG_REINICIAR, SVG_OJO } from './iconos.js';

let capa = null;
let alMensaje = null;
const fondoInerte = new Set();
let vigilarFondo = null;

// La capa vive directamente en body. Se desactiva el resto del editor sin tocar el iframe
// ni perder los estados inert que ya pertenecían a otros componentes.
function aislarFondo() {
  for (const el of document.body.children) {
    if (el === capa || !(el instanceof HTMLElement) || el.inert || el.matches('script, style, template')) continue;
    el.inert = true;
    fondoInerte.add(el);
  }
}

function restaurarFondo() {
  vigilarFondo?.disconnect();
  vigilarFondo = null;
  for (const el of fondoInerte) el.inert = false;
  fondoInerte.clear();
}

// Script puente SOLO para la vista previa (el HTML exportado no lo lleva). Corre dentro del iframe sandbox (origen opaco):
// Esc -> avisa al editor; clic en un enlace # -> desplaza al elemento (un srcdoc resuelve "#x" contra la URL del editor y
// cargaría el editor dentro del iframe). Todo lo que hace es local al iframe; el único canal hacia fuera es postMessage.
const PUENTE = `<script>
addEventListener('keydown',function(e){if(e.key==='Escape')parent.postMessage({vp:'esc'},'*')});
addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();
var id='';try{id=decodeURIComponent(a.getAttribute('href').slice(1))}catch(x){}
var d=id?document.getElementById(id):null;if(d){
var panels=[],p=d;while(p){if(p.getAttribute('role')==='tabpanel')panels.unshift(p);p=p.parentElement}
panels.forEach(function(panel){var tab=document.getElementById(panel.getAttribute('aria-labelledby'));if(tab&&tab.getAttribute('aria-selected')!=='true')tab.click()});
d.scrollIntoView()}else if(!id)scrollTo(0,0)});
<\/script>`;
const SOLO_ANCLAS = `<script>
addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[href]');if(a&&a.getAttribute('href').charAt(0)!=='#')e.preventDefault()},true);
addEventListener('submit',function(e){e.preventDefault();e.stopImmediatePropagation()},true);
<\/script>`;
export const conPuente = (html, { soloAnclas = false } = {}) => {
  const i = html.lastIndexOf('</body>');
  return i < 0 ? html : html.slice(0, i) + PUENTE + (soloAnclas ? SOLO_ANCLAS : '') + html.slice(i);
};

export function vistaPreviaAbierta() { return !!capa; }

export function abrirVistaPrevia() {
  if (capa) return;
  capa = document.createElement('div');
  capa.id = 'vista-previa';
  capa.setAttribute('role', 'dialog');
  capa.setAttribute('aria-modal', 'true');
  capa.setAttribute('aria-label', t('comun.vistaPrevia'));
  capa.innerHTML = `
    <div class="vp-barra" role="toolbar" aria-label="${t('comun.vistaPrevia')}">
      <span class="vp-izq">
        <span class="grupo" role="group" aria-label="${t('previa.modo')}">
          <button type="button" id="vp-desktop" class="vista activo" title="${t('comun.escritorio')}" aria-label="${t('comun.escritorio')}" aria-pressed="true">${t('comun.escritorio')}</button>
          <button type="button" id="vp-mobile" class="vista" title="${t('comun.movil')}" aria-label="${t('comun.movil')}" aria-pressed="false">${t('comun.movil')}</button>
        </span>
        <span class="divisor" aria-hidden="true"></span>
      </span>
      <button type="button" id="vp-ojo" class="con-texto activo" title="${t('previa.salir')}" aria-label="${t('previa.salir')}" aria-pressed="true">${SVG_OJO}<span class="txt">${t('previa.volver')}</span></button>
      <span class="vp-der">
        <span class="divisor" aria-hidden="true"></span>
        <button type="button" id="vp-reiniciar" class="con-texto" title="${t('previa.reiniciar')}" aria-label="${t('previa.reiniciar')}">${SVG_REINICIAR}<span class="txt">${t('previa.reiniciar')}</span></button>
      </span>
    </div>
    <div class="vp-escenario"><iframe id="vp-frame" title="${t('previa.marco')}" sandbox="allow-scripts"></iframe></div>
  `;
  document.body.appendChild(capa);
  aislarFondo();
  // También cubre controles que el editor añada directamente a body mientras la capa está abierta.
  vigilarFondo = new MutationObserver(aislarFondo);
  vigilarFondo.observe(document.body, { childList: true });
  const frame = capa.querySelector('#vp-frame');

  frame.addEventListener('load', () => mostrar()); // ya cargó: se hace visible (tras el siguiente frame, para que haya pintado)
  // El script puente del iframe avisa por postMessage (solo se atiende lo que viene de ESTE iframe).
  alMensaje = (e) => { if (e.source === frame.contentWindow && e.data && e.data.vp === 'esc') cerrarVistaPrevia(); };
  window.addEventListener('message', alMensaje);
  // Regenerar el srcdoc recarga el iframe entero (scroll en 0, animaciones de entrada y de scroll desde cero).
  // Mientras carga, el iframe queda con opacity 0 (sin fondo blanco a la vista); se muestra en 'load' o, si no llega, a los 1.5 s.
  let temporizador = 0;
  const mostrar = () => {
    clearTimeout(temporizador);
    requestAnimationFrame(() => frame.classList.add('listo'));
    temporizador = setTimeout(() => frame.classList.add('listo'), 60); // por si rAF no corre (pestaña oculta)
  };
  const cargar = () => {
    clearTimeout(temporizador);
    frame.classList.remove('listo');
    frame.srcdoc = conPuente(exportHTML(getState().page));
    temporizador = setTimeout(() => frame.classList.add('listo'), 1500); // tope de seguridad si 'load' nunca llega
  };
  cargar();

  const modo = (movil) => {
    capa.classList.toggle('movil', movil);
    for (const [id, on] of [['#vp-desktop', !movil], ['#vp-mobile', movil]]) {
      const b = capa.querySelector(id);
      b.classList.toggle('activo', on);
      b.setAttribute('aria-pressed', String(on));
    }
  };
  modo(getState().viewMode === 'mobile');
  capa.querySelector('#vp-desktop').addEventListener('click', () => modo(false));
  capa.querySelector('#vp-mobile').addEventListener('click', () => modo(true));
  capa.querySelector('#vp-reiniciar').addEventListener('click', cargar); // el modo (clase .movil de la capa) no se toca
  capa.querySelector('#vp-ojo').addEventListener('click', cerrarVistaPrevia);

  // El ojo del overlay se coloca sobre el del editor (mismas coordenadas y tamaño); se re-mide al redimensionar.
  colocar();
  window.addEventListener('resize', colocar);
  capa.querySelector('#vp-ojo').focus();
}

function colocar() {
  const ojoEditor = document.querySelector('#btn-vista-previa');
  if (!capa || !ojoEditor) return;
  const r = ojoEditor.getBoundingClientRect();
  const barra = ojoEditor.closest('#toolbar')?.getBoundingClientRect();
  const st = capa.style;
  st.setProperty('--ojo-x', r.left + 'px');
  st.setProperty('--ojo-d', innerWidth - r.right + 'px'); // sitio libre a su derecha
  st.setProperty('--ojo-y', r.top + 'px');
  st.setProperty('--ojo-w', r.width + 'px');
  st.setProperty('--ojo-h', r.height + 'px');
  st.setProperty('--barra-h', (barra ? barra.bottom : r.bottom + 8) + 'px'); // misma altura que la barra del editor
}

export function cerrarVistaPrevia() {
  if (!capa) return;
  window.removeEventListener('resize', colocar);
  if (alMensaje) window.removeEventListener('message', alMensaje);
  alMensaje = null;
  restaurarFondo();
  capa.remove();
  capa = null;
  document.querySelector('#btn-vista-previa')?.focus(); // el foco vuelve al ojo del editor
}

// Esc en el documento del editor (captura: 
// y mientras la capa está abierta se bloquean los atajos del editor (Ctrl+Z/Y) para no deshacer por debajo.
document.addEventListener('keydown', (e) => {
  if (!capa) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrarVistaPrevia(); }
  else if (e.ctrlKey || e.metaKey) e.stopPropagation();
}, true);
