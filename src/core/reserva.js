// RESERVA RÁPIDA POR WHATSAPP (como la barra de reserva de Ace Hotel): día, hora, personas… y un botón que abre
// WhatsApp con el mensaje ya escrito. Etapa C de versatilidad (m3nt41 la aprobó con su JS mínimo, 2026-12-03).
//
// Es un `container` con content.reserva = { numero, mensaje }. Sus HIJOS son nodos normales (se editan en el lienzo
// y la IA los rellena como cualquier lista):
//   container "Campo" (uno por desplegable)  →  texto 1 = la etiqueta ("Día"), texto 2 = las opciones separadas por comas
//   button                                    →  el botón de enviar
// Solo el EXPORT lo convierte en un formulario de verdad (el lienzo está quieto y enseña las opciones como texto):
//   <form class="nX" action="https://wa.me/NUM" target="_blank" data-rsv="NUM" data-msg="Hola, quiero reservar">
//     <label class="nY"><span class="nZ">Día</span><select class="nW" name="Día"><option>Hoy</option>…</select></label>
//     <button type="submit" class="nV">Reservar por WhatsApp</button>
//   </form>
// Con JS (SCRIPT_RESERVA, ~400 bytes, solo si la página lo usa): "Hola, quiero reservar: Día: Hoy, Hora: 8:00…".
// Sin JS: el formulario abre el chat de WhatsApp igual (sin el mensaje escrito).

import { numeroWa } from './waflotante.js';
import { walk } from './tree.js';

export const RSV_DEFECTO = { numero: '50600000000', mensaje: 'Hola, quiero reservar:' };
export const RSV_MENSAJE_MAX = 120;

const limpio = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** Valida content.reserva: el objeto completo y limpio, o undefined si no es un objeto (= no es una reserva). */
export function normalizarReserva(v) {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return undefined;
  return {
    numero: numeroWa(v.numero) ?? RSV_DEFECTO.numero,
    mensaje: limpio(v.mensaje, RSV_MENSAJE_MAX) || RSV_DEFECTO.mensaje,
  };
}

/** content.reserva del nodo (ya limpio) o null. */
export const usaReserva = (node) => (node?.type === 'container' && node.content?.reserva ? normalizarReserva(node.content.reserva) : null);

/** ¿La página tiene alguna reserva? (decide si viaja el script) */
export function paginaUsaReserva(page) {
  let si = false;
  walk(page, (n) => { if (!si && usaReserva(n)) si = true; });
  return si;
}

/** Opciones de un campo: "Hoy, Mañana, Sábado" → ['Hoy', 'Mañana', 'Sábado'] (máx. 24). */
export const opcionesDe = (texto) => String(texto ?? '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 24);

/** Papel de cada nodo dentro de una reserva, para el exportador: Map id → { rol, nombre? }.
 *  rol: 'form' | 'campo' | 'etiqueta' | 'opciones' | 'enviar'. Lo que no encaja se exporta normal. */
export function rolesReserva(page) {
  const roles = new Map();
  walk(page, (n) => {
    const r = usaReserva(n);
    if (!r) return;
    roles.set(n.id, { rol: 'form', reserva: r });
    for (const h of n.children) {
      if (h.type === 'button') roles.set(h.id, { rol: 'enviar' });
      if (h.type !== 'container') continue;
      const textos = h.children.filter((x) => x.type === 'text' || x.type === 'heading');
      if (textos.length < 2) continue; // un campo necesita etiqueta y opciones
      roles.set(h.id, { rol: 'campo' });
      roles.set(textos[0].id, { rol: 'etiqueta' });
      roles.set(textos[1].id, { rol: 'opciones', nombre: textos[0].content.text });
    }
  });
  return roles;
}

/** CSS fijo de las reservas (solo si la página tiene alguna): los controles heredan la letra y el color del diseño
 *  (salvo lo que ponga la clase de cada nodo). */
// :where() = especificidad 0: la clase de cada nodo (color, tamaño y grosor del botón o del texto) siempre gana.
export const CSS_RESERVA = ':where(form[data-rsv]) :where(select,button){font:inherit;color:inherit}:where(form[data-rsv]) :where(select){background:transparent;border:0;padding:2px 0 0;cursor:pointer;max-width:100%}:where(form[data-rsv]) :where(button,label){cursor:pointer}';

/** Script del export (solo si la página tiene una reserva): arma el mensaje y abre WhatsApp. */
export const SCRIPT_RESERVA = `document.querySelectorAll('form[data-rsv]').forEach(function(f){f.addEventListener('submit',function(e){e.preventDefault();var n=(f.getAttribute('data-rsv')||'').replace(/\\D/g,'');var p=[].map.call(f.querySelectorAll('select'),function(s){return s.name+': '+s.value});var t=(f.getAttribute('data-msg')||'')+' '+p.join(', ');window.open('https://wa.me/'+n+'?text='+encodeURIComponent(t.trim()),'_blank','noopener')})});`;
