import { t as tr } from '../i18n/index.js';
import { getState, mutate } from '../core/store.js';
import { aplicarEstilosPagina, hexColor, paletaDePagina } from '../core/estilos-pagina.js';
import { exportHTML } from '../export/exporter.js';
import { FUENTES } from './fields.js';
import { toast } from './plania.js';
import { conPuente } from './vistaprevia.js';

function opcionesFuente() {
  return `<option value="">${tr('estilosPagina.conservar')}</option>`
    + FUENTES.slice(1).map(([valor, nombre]) => `<option value="${valor.replaceAll('"', '&quot;')}">${nombre}</option>`).join('');
}

export function abrirEstilosPagina() {
  if (document.querySelector('#estilos-pagina')) return;
  const original = getState().page;
  const dialogo = document.createElement('dialog');
  dialogo.id = 'estilos-pagina';
  dialogo.setAttribute('aria-labelledby', 'ep-titulo');
  const paleta = paletaDePagina(original);
  const controles = paleta.map(([color]) => `
    <div class="ep-color">
      <span style="--ep-original:${color}" class="ep-original"><i aria-hidden="true"></i><code>${color.toUpperCase()}</code></span>
      <input type="color" value="${color}" aria-label="${tr('estilosPagina.elegirColor', { color })}">
      <input type="text" value="${color.toUpperCase()}" data-color="${color}" pattern="#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})" maxlength="7" required aria-label="${tr('estilosPagina.nuevoColor', { color })}">
    </div>`).join('');
  const fuente = opcionesFuente();
  dialogo.innerHTML = `
    <form class="ep-form">
      <header class="ep-cab">
        <h2 id="ep-titulo">${tr('estilosPagina.titulo')}</h2>
        <div class="ep-vistas" role="group" aria-label="${tr('previa.modo')}">
          <button type="button" data-vista="desktop" aria-pressed="true">${tr('comun.escritorio')}</button>
          <button type="button" data-vista="mobile" aria-pressed="false">${tr('comun.movil')}</button>
        </div>
        <button type="button" class="ep-original-btn" aria-pressed="false">${tr('estilosPagina.original')}</button>
      </header>
      <div class="ep-cuerpo">
        <div class="ep-panel">
          <fieldset>
            <legend>${tr('estilosPagina.fuentes')}</legend>
            <label>${tr('estilosPagina.titulos')} <select name="titulos">${fuente}</select></label>
            <label>${tr('estilosPagina.texto')} <select name="texto">${fuente}</select></label>
          </fieldset>
          <fieldset>
            <legend>${tr('estilosPagina.colores')}</legend>
            <p>${tr(paleta.length ? 'estilosPagina.notaColores' : 'estilosPagina.sinColores')}</p>
            ${controles}
          </fieldset>
        </div>
        <div class="ep-escenario"><div class="ep-visor"><iframe title="${tr('previa.marco')}" sandbox="allow-scripts"></iframe></div></div>
      </div>
      <footer class="ep-pie">
        <button type="reset" class="ep-restaurar" disabled>${tr('estilosPagina.restaurar')}</button>
        <button type="button" class="ep-cancelar">${tr('comun.cancelar')}</button>
        <button type="submit" class="ep-aplicar" disabled>${tr('estilosPagina.aplicar')}</button>
      </footer>
    </form>`;
  document.body.append(dialogo);
  const form = dialogo.querySelector('form');
  const marco = dialogo.querySelector('iframe');
  const visor = dialogo.querySelector('.ep-visor');
  const escenario = dialogo.querySelector('.ep-escenario');
  const aplicar = dialogo.querySelector('.ep-aplicar');
  const restaurar = dialogo.querySelector('.ep-restaurar');
  const btnOriginal = dialogo.querySelector('.ep-original-btn');
  const vistas = dialogo.querySelectorAll('[data-vista]');
  let vista = getState().viewMode;
  let previo = '';
  let peticion = 0;

  function ajustar() {
    const ancho = vista === 'mobile' ? 390 : 1120;
    const escala = Math.min(1, escenario.clientWidth / ancho);
    if (!escala) return;
    visor.style.width = `${ancho * escala}px`;
    marco.style.width = `${ancho}px`;
    marco.style.height = `${Math.ceil(escenario.clientHeight / escala)}px`;
    marco.style.transform = `scale(${escala})`;
  }

  function ediciones() {
    const colores = [...form.querySelectorAll('[data-color]')].map((campo) => [campo.dataset.color, campo.value]);
    const { titulos, texto } = form.elements;
    return { colores, fuentes: { titulos: titulos.value, texto: texto.value } };
  }

  function actualizar() {
    cancelAnimationFrame(peticion);
    peticion = requestAnimationFrame(() => {
      const { colores, fuentes } = ediciones();
      const copia = structuredClone(original);
      const cambios = aplicarEstilosPagina(copia, colores, fuentes);
      const invalido = Boolean(form.querySelector(':invalid'));
      aplicar.disabled = !cambios || invalido;
      restaurar.disabled = !fuentes.titulos && !fuentes.texto && colores.every(([origen, valor]) => hexColor(valor) === origen);
      btnOriginal.disabled = !cambios;
      if (!cambios) btnOriginal.setAttribute('aria-pressed', 'false');
      const pagina = cambios && btnOriginal.getAttribute('aria-pressed') === 'false' ? copia : original;
      const html = conPuente(exportHTML(pagina), { soloAnclas: true });
      if (html !== previo) marco.srcdoc = previo = html;
    });
  }

  function cambiarVista(modo) {
    vista = modo;
    for (const boton of vistas) boton.setAttribute('aria-pressed', String(boton.dataset.vista === vista));
    ajustar();
  }
  function alMensaje(e) {
    if (e.source === marco.contentWindow && e.data?.vp === 'esc') dialogo.close();
  }
  const observador = new ResizeObserver(ajustar);
  for (const boton of vistas) boton.addEventListener('click', () => cambiarVista(boton.dataset.vista));
  btnOriginal.addEventListener('click', () => {
    btnOriginal.setAttribute('aria-pressed', String(btnOriginal.getAttribute('aria-pressed') !== 'true'));
    actualizar();
  });
  form.addEventListener('input', (e) => {
    const campo = e.target;
    if (campo.type === 'color') campo.nextElementSibling.value = campo.value.toUpperCase();
    if (campo.matches('[data-color]')) {
      const color = hexColor(campo.value);
      if (color) campo.previousElementSibling.value = color;
    }
    if (campo.type !== 'color') actualizar();
  });
  form.addEventListener('change', actualizar);
  form.addEventListener('reset', actualizar);
  dialogo.querySelector('.ep-cancelar').addEventListener('click', () => dialogo.close());
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (aplicar.disabled) return;
    if (getState().page !== original || getState().conflicto != null) {
      dialogo.close();
      toast(tr('estilosPagina.paginaCambio'), true);
      return;
    }
    const { colores, fuentes } = ediciones();
    mutate((pagina) => aplicarEstilosPagina(pagina, colores, fuentes));
    dialogo.close();
    toast(tr('estilosPagina.aplicados'));
  });
  dialogo.addEventListener('close', () => {
    cancelAnimationFrame(peticion);
    observador.disconnect();
    window.removeEventListener('message', alMensaje);
    dialogo.remove();
  }, { once: true });
  window.addEventListener('message', alMensaje);
  dialogo.showModal();
  observador.observe(escenario);
  cambiarVista(vista);
  actualizar();
}
