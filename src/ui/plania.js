// INTERFAZ DEL CAMINO 1 DE LA IA (sin servidor): "Copiar guía para IA" y "Pegar plan o JSON".
// La lógica vive en core/plan.js y core/guiaia.js; aquí solo hay diálogo, aviso y portapapeles.

import { t as tr, idioma } from '../i18n/index.js';
import { guiaIA, URL_GUIA } from '../core/guiaia.js';
import { leerEntrada } from '../core/plan.js';
import { estiloDe } from '../blocks/tema.js';
import { aplicarEntrada, getState } from '../core/store.js';
import { SVG_AVISO } from './iconos.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Aviso breve abajo (se quita solo). */
export function toast(texto, error = false, ms = 2600, accion = null) {
  let t = document.getElementById('toast-ia');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast-ia';
    t.setAttribute('role', 'status');
    document.body.append(t);
  }
  t.textContent = texto;
  // con `accion` ({ texto, fn }): un botón al final del aviso (por ejemplo Deshacer); al pulsarlo se cierra
  if (accion) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = accion.texto;
    b.addEventListener('click', () => { t.hidden = true; accion.fn(); });
    t.append(' ', b);
  }
  t.classList.toggle('error', error);
  t.hidden = false;
  clearTimeout(t._h);
  t._h = setTimeout(() => { t.hidden = true; }, ms);
}

/** Copia un texto al portapapeles y avisa. Si el navegador no deja (sin permiso), cae a un textarea temporal. */
async function copiarTexto(texto, aviso, avisoError) {
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = texto; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(ta); ta.select();
    const ok = document.execCommand?.('copy');
    ta.remove();
    if (!ok) { toast(avisoError, true); return false; }
  }
  toast(aviso, false, 4000);
  return true;
}

/** Copia la guía entera (nivel 1: para IAs de chat que no abren enlaces). */
export const copiarGuia = () => copiarTexto(guiaIA(), tr('ia.copiada'), tr('ia.noCopiado'));

/** Copia una instrucción corta con el enlace a la guía del repo (nivel 2: IAs de chat que abren enlaces).
 *  La guía del enlace es la de GitHub (rama main): solo está al día después de subir los cambios. */
export const copiarInstruccion = () => copiarTexto(tr('ia.instruccion', { url: URL_GUIA[idioma] ?? URL_GUIA.es }), tr('ia.copiadaInstruccion'), tr('ia.noCopiadoInstruccion'));

let dialogo = null;

/** Abre el diálogo para pegar un plan o el JSON completo de una página. */
export function abrirDialogoPlan() {
  if (!dialogo) {
    dialogo = document.createElement('dialog');
    dialogo.id = 'dlg-plan';
    dialogo.setAttribute('aria-labelledby', 'dlg-plan-t');
    dialogo.innerHTML = `
      <form method="dialog" id="dlg-plan-f" novalidate>
        <h2 id="dlg-plan-t">${tr('ia.pegar')}</h2>
        <p class="modo">${tr('ia.dlgAyuda')}</p>
        <textarea id="dlg-plan-txt" rows="12" spellcheck="false" aria-label="${tr('ia.dlgCampo')}" placeholder='{ "plan": 2, "titulo": "…", "secciones": [ … ] }'></textarea>
        <div class="dlg-modo" role="radiogroup" aria-label="${tr('ia.dlgModo')}">
          <label><input type="radio" name="dlg-plan-modo" value="reemplazar" checked> ${tr('ia.reemplazar')}</label>
          <label><input type="radio" name="dlg-plan-modo" value="anadir"> ${tr('ia.anadir')}</label>
        </div>
        <div id="dlg-plan-msg" role="alert" hidden></div>
        <button type="button" id="dlg-plan-copiar" hidden>${tr('ia.copiarParaIA')}</button>
        <div class="dlg-botones">
          <button type="button" id="dlg-plan-cancel">${tr('comun.cancelar')}</button>
          <button type="submit" id="dlg-plan-ok" class="primario">${tr('comun.aplicar')}</button>
        </div>
      </form>`;
    document.body.append(dialogo);
    const txt = dialogo.querySelector('#dlg-plan-txt');
    const msg = dialogo.querySelector('#dlg-plan-msg');
    const copiar = dialogo.querySelector('#dlg-plan-copiar');
    // Los problemas, en texto plano y con una frase para la IA: se copian y se le devuelven para que corrija su JSON
    let problemas = [];
    const mostrarCopiar = (lista) => { problemas = lista; copiar.hidden = !lista.length; };
    copiar.addEventListener('click', async () => {
      const texto = `${tr('ia.paraIA')}\n\n${problemas.map((p) => `- ${p}`).join('\n')}`;
      try { await navigator.clipboard.writeText(texto); toast(tr('ia.copiadoParaIA')); } catch { toast(tr('ia.noCopiado'), true); }
    });
    dialogo.querySelector('#dlg-plan-cancel').addEventListener('click', () => dialogo.close());
    dialogo.querySelector('#dlg-plan-f').addEventListener('submit', (e) => {
      e.preventDefault();
      if (dialogo.dataset.hecho === '1') { dialogo.close(); return; } // ya aplicado con avisos: "Listo" solo cierra
      const modo = dialogo.querySelector('input[name="dlg-plan-modo"]:checked').value;
      // en "Añadir" las secciones que ya hay también cuentan como destino de los enlaces
      // las secciones se visten con el estilo de la página, salvo que el plan pida otro ("estilo")
      const r = leerEntrada(txt.value, modo === 'anadir' ? getState().page.children : [], estiloDe(getState().page));
      const lista = (arr) => `<ul>${arr.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
      if (r.errores.length || !r.secciones.length) {
        // No se cambia nada: se muestran los problemas
        const errs = r.errores.length ? r.errores : [tr('ia.sinSecciones')];
        msg.className = 'error'; msg.hidden = false;
        msg.innerHTML = `${SVG_AVISO}<strong>${tr('ia.nada')}</strong>${lista(errs)}`;
        mostrarCopiar([...errs, ...r.avisos]);
        return;
      }
      aplicarEntrada(r, modo);
      const n = r.secciones.length;
      if (r.avisos.length) {
        // Se aplicó, pero había cosas ignoradas: se muestran sin cerrar para que se lean
        msg.className = 'aviso'; msg.hidden = false;
        msg.innerHTML = `<strong>${tr(n === 1 ? 'ia.conAvisosUno' : 'ia.conAvisos', { n })}</strong>${lista(r.avisos)}`;
        dialogo.querySelector('#dlg-plan-ok').textContent = tr('comun.listo');
        dialogo.dataset.hecho = '1';
        mostrarCopiar(r.avisos);
        return;
      }
      dialogo.close();
      toast(tr(`ia.aplicado${modo === 'anadir' ? 'Fin' : 'Pagina'}${n === 1 ? 'Uno' : ''}`, { n }));
    });
    dialogo.addEventListener('close', () => { dialogo.remove(); dialogo = null; });
  }
  dialogo.showModal();
  dialogo.querySelector('#dlg-plan-txt').focus();
  return dialogo;
}
