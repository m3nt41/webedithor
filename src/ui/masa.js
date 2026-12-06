// DIÁLOGO "PÁGINAS EN MASA" (menú Archivo): la página actual es la plantilla, se sube o pega una hoja CSV y se descarga
// un ZIP con una página .html por fila. Toda la lógica vive en core/masa.js; aquí solo hay diálogo y descarga.

import { t as tr } from '../i18n/index.js';
import { getState } from '../core/store.js';
import { camposDe, leerCSV, revisar, hojaEjemplo, nombresDeArchivo, generarPaginas, crearZip, MAX_FILAS } from '../core/masa.js';
import { descargar } from '../export/exporter.js';
import { toast } from './plania.js';
import { SVG_AVISO } from './iconos.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const chips = (lista) => lista.map((c) => `<code>{{${esc(c)}}}</code>`).join(' ');

/** Texto de un archivo subido. Excel guarda el "CSV" normal en la codificación de Windows (no UTF-8): si no es UTF-8
 *  válido se lee como windows-1252, para que "Café" no salga como "CafÃ©". */
async function leerArchivo(archivo) {
  const bytes = await archivo.arrayBuffer();
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('windows-1252').decode(bytes); }
}

let dialogo = null;

export function abrirDialogoMasa() {
  dialogo?.remove(); // siempre uno nuevo: la plantilla es la página de AHORA (pudo cambiar desde la última vez)
  const page = getState().page;
  const campos = camposDe(page);
  dialogo = document.createElement('dialog');
  dialogo.id = 'dlg-masa';
  dialogo.setAttribute('aria-labelledby', 'dlg-masa-t');
  dialogo.innerHTML = `
    <form method="dialog" id="dlg-masa-f" novalidate>
      <h2 id="dlg-masa-t">${tr('masa.titulo')}</h2>
      <ol class="masa-pasos">
        <li>${tr('masa.paso1', { ejemplo: '<code>{{nombre}}</code>, <code>{{ciudad}}</code>, <code>{{foto}}</code>' })}</li>
        <li>${tr('masa.paso2', { wa: '<code>whatsapp</code>' })}</li>
        <li>${tr('masa.paso3')}</li>
      </ol>
      <p class="masa-campos">${campos.length ? tr('masa.campos', { lista: chips(campos) }) : tr('masa.sinCampos')}</p>
      <div class="masa-acciones">
        <button type="button" id="dlg-masa-subir">${tr('masa.subir')}</button>
        <button type="button" id="dlg-masa-ejemplo">${tr('masa.ejemplo')}</button>
      </div>
      <textarea id="dlg-masa-txt" rows="7" spellcheck="false" aria-label="${tr('masa.campoHoja')}" placeholder="${esc(tr('masa.placeholder'))}"></textarea>
      <div id="dlg-masa-msg" role="status" hidden></div>
      <div class="dlg-botones">
        <button type="button" id="dlg-masa-cancel">${tr('comun.cancelar')}</button>
        <button type="submit" id="dlg-masa-ok" class="primario" disabled>${tr('masa.descargar', { n: 0 })}</button>
      </div>
      <input type="file" id="dlg-masa-archivo" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values" hidden>
    </form>`;
  document.body.append(dialogo);
  const $ = (s) => dialogo.querySelector(s);
  const txt = $('#dlg-masa-txt'), msg = $('#dlg-masa-msg'), ok = $('#dlg-masa-ok');
  let hoja = null;

  // Cada cambio en la hoja: leerla, comparar con la plantilla y contar lo que saldrá (todavía no se genera nada)
  function revisarHoja() {
    hoja = leerCSV(txt.value);
    const r = revisar(page, hoja);
    const sinNada = !r.campos.length && !hoja.columnas.includes('whatsapp');
    const lineas = [];
    if (!txt.value.trim()) { msg.hidden = true; ok.disabled = true; ok.textContent = tr('masa.descargar', { n: 0 }); return; }
    if (!r.filas) lineas.push(['error', tr('masa.sinFilas')]);
    if (sinNada) lineas.push(['error', tr('masa.nadaQueCambiar')]);
    if (r.faltan.length) lineas.push(['aviso', tr('masa.faltan', { lista: chips(r.faltan) })]);
    if (r.sobran.length) lineas.push(['aviso', tr('masa.sobran', { lista: r.sobran.map((c) => `<code>${esc(c)}</code>`).join(' ') })]);
    if (r.vacias) lineas.push(['aviso', tr(r.vacias === 1 ? 'masa.vaciaUna' : 'masa.vacias', { n: r.vacias })]);
    if (r.waMalos) lineas.push(['aviso', tr(r.waMalos === 1 ? 'masa.waMaloUno' : 'masa.waMalos', { n: r.waMalos })]);
    if (r.recortadas) lineas.push(['aviso', tr('masa.recortadas', { max: MAX_FILAS, n: r.recortadas })]);
    const nombres = nombresDeArchivo(hoja);
    const muestra = nombres.slice(0, 4).map((n) => `<code>${esc(n)}</code>`).join(' ') + (nombres.length > 4 ? ' …' : '');
    const error = lineas.some(([k]) => k === 'error');
    msg.className = error ? 'error' : lineas.length ? 'aviso' : 'bien';
    msg.innerHTML = (error ? SVG_AVISO : '') + (r.filas && !sinNada ? `<strong>${tr(r.filas === 1 ? 'masa.saleUna' : 'masa.salen', { n: r.filas })}</strong> ${muestra}` : '')
      + (lineas.length ? `<ul>${lineas.map(([, l]) => `<li>${l}</li>`).join('')}</ul>` : '');
    msg.hidden = false;
    ok.disabled = error;
    ok.textContent = tr('masa.descargar', { n: error ? 0 : r.filas });
  }

  txt.addEventListener('input', revisarHoja);
  $('#dlg-masa-subir').addEventListener('click', () => $('#dlg-masa-archivo').click());
  $('#dlg-masa-archivo').addEventListener('change', async (e) => {
    const archivo = e.target.files[0];
    e.target.value = '';
    if (!archivo) return;
    txt.value = await leerArchivo(archivo);
    revisarHoja();
  });
  $('#dlg-masa-ejemplo').addEventListener('click', () => descargar(tr('masa.archivoEjemplo'), '﻿' + hojaEjemplo(page), 'text/csv'));
  $('#dlg-masa-cancel').addEventListener('click', () => dialogo.close());
  $('#dlg-masa-f').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!hoja || ok.disabled) return;
    ok.disabled = true;
    ok.textContent = tr('masa.generando');
    await new Promise((r) => setTimeout(r, 30)); // que se pinte "Generando…" antes del trabajo pesado
    try {
      const paginas = generarPaginas(page, hoja);
      const zip = await crearZip(paginas);
      const url = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }));
      const a = document.createElement('a');
      a.href = url; a.download = tr('masa.archivoZip');
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      dialogo.close();
      toast(tr(paginas.length === 1 ? 'masa.listaUna' : 'masa.listas', { n: paginas.length }), false, 4000);
    } catch (err) {
      msg.className = 'error'; msg.hidden = false;
      msg.innerHTML = `${SVG_AVISO}${esc(tr('masa.errorGenerar', { error: err.message }))}`;
      ok.disabled = false;
      ok.textContent = tr('masa.descargar', { n: nombresDeArchivo(hoja).length });
    }
  });
  dialogo.addEventListener('close', () => { dialogo.remove(); dialogo = null; });
  dialogo.showModal();
  txt.focus();
  return dialogo;
}
