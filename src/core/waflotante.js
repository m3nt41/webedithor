// BOTÓN FLOTANTE DE WHATSAPP (ajuste de la página): un círculo verde abajo a la derecha que abre el chat.
// Como en la landing de prueba: la acción siempre a mano en el teléfono. Lógica pura (sin DOM); la usan tree.js
// (validar lo que entra), exporter.js (escribirlo) y el inspector (Ajustes de la página).
//
// Campos (en page.content, opcionales):
//   waFlotante       número con código de país, solo dígitos (8 a 15): "50600000000". Sin él, no hay botón.
//   waFlotanteDonde  "movil" (solo en pantallas de teléfono; por defecto) | "siempre"
//
// Regla de oro: sin waFlotante el HTML exportado es idéntico al de antes. No lleva JS (es un enlace).
// Solo se ve en el export y la Vista previa (el lienzo del editor está quieto y no tiene "pantalla" fija).

export const DONDE_WA = ['movil', 'siempre'];

/** Número limpio (solo dígitos) o null si no vale. Acepta "+506 0000-0000" y lo deja en "50600000000". */
export function numeroWa(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  const d = String(v).replace(/[\s+\-().]/g, '');
  return /^\d{8,15}$/.test(d) ? d : null;
}

/** Limpia los dos campos en el content de la página (los quita si no valen). */
export function limpiarWaFlotante(c) {
  if ('waFlotante' in c) { const n = numeroWa(c.waFlotante); if (n) c.waFlotante = n; else delete c.waFlotante; }
  if ('waFlotanteDonde' in c && (!c.waFlotante || !DONDE_WA.includes(c.waFlotanteDonde) || c.waFlotanteDonde === 'movil')) delete c.waFlotanteDonde;
}

/** ¿La página lleva el botón? */
export const usaWaFlotante = (page) => Boolean(numeroWa(page?.content?.waFlotante));

// Icono de WhatsApp (trazo simple, blanco)
const SVG = '<svg width="28" height="28" viewBox="0 0 24 24" fill="#fff" aria-hidden="true" focusable="false"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.8-1.1-4.6-4-4.8-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.1 1.2z"/></svg>';

/** HTML del botón ('' si la página no lo usa). aria-label según el idioma de la página. */
export function htmlWaFlotante(page) {
  const n = numeroWa(page?.content?.waFlotante);
  if (!n) return '';
  const en = String(page.content.lang ?? '').toLowerCase().startsWith('en');
  return `<a class="wa-flota" href="https://wa.me/${n}" target="_blank" rel="noopener" aria-label="${en ? 'Chat on WhatsApp' : 'Escríbenos por WhatsApp'}">${SVG}</a>\n`;
}

/** CSS del botón ('' si no lo usa). Verde de WhatsApp (se reconoce al instante), sombra suave, y en "movil" solo en teléfono (≤768 px, el mismo corte que el móvil del export). */
export function cssWaFlotante(page) {
  if (!usaWaFlotante(page)) return '';
  const base = '.wa-flota{position:fixed;right:16px;bottom:16px;z-index:60;width:56px;height:56px;border-radius:50%;background:#25d366;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 24px rgba(0,0,0,.25);transition:transform .2s ease}.wa-flota:hover{transform:translateY(-2px)}.wa-flota:focus-visible{outline:3px solid #111;outline-offset:3px}@media (prefers-reduced-motion:reduce){.wa-flota{transition:none}}';
  return page.content.waFlotanteDonde === 'siempre' ? base : `${base}@media (min-width:769px){.wa-flota{display:none}}`;
}
