// GALERÍA CON FILTRO (Etapa 8, layout animations, tanda 4a): botones arriba de un contenedor ("Todos", "Web", "Logos"…);
// al pulsar uno, lo que no es de esa categoría se va y lo demás viaja suave a ocupar el hueco (motor: viaje.js).
// Datos: el contenedor lleva node.animation.filtro = { effect: 'fundido' | 'sube', vel, rebote, todos }
//        cada hijo lleva node.animation.filtroitem = { cats: 'Web, Logos' } (separadas por comas)
//
// Los botones son radios de verdad (<input type=radio> + <label>): el teclado, los lectores de pantalla y el filtro
// funcionan SIN JS (CSS con :has). El script (solo si hay alguna galería con filtro) le pone .fl-js a la caja, toma el
// filtrado él mismo con la clase .fl-no y lo hace suave. Las categorías van como c1, c2… (no como texto) en el HTML: así
// da igual el idioma, las tildes o los signos que lleve el nombre.
// En el lienzo la barra se ve quieta (spans, sin radios) y todo lo de dentro se ve, para poder editarlo.

import { t } from '../i18n/index.js';
import { usaMarquesina } from '../core/marquesina.js';
import { usaCarrusel } from './carrusel.js';
import { usaMazo } from './mazo.js';
import { viaje } from './viaje.js';

// Nada se escala (regla de m3nt41: el texto escalado se redibuja feo en Firefox y Chrome): se funden, o se funden y suben un poco
const EFECTOS = [['fundido', t('filtro.fundido')], ['sube', t('filtro.sube')]];
const VELOCIDADES = [['rapido', t('filtro.rapido')], ['medio', t('arrastre.medio')], ['lento', t('filtro.lento')]];
const REBOTES = [['suave', t('filtro.sinRebote')], ['medio', t('filtro.poco')], ['mucho', t('arrastre.mucho')]];
const de = (v, lista, def) => (lista.some(([k]) => k === v) ? v : def);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** ¿Es una galería con filtro? (marquesina, carrusel, mazo y superpuestos ya colocan ellos a sus hijos) */
export const usaFiltro = (node) => node?.type === 'container' && Boolean(node.animation?.filtro?.effect)
  && !usaMarquesina(node) && !usaCarrusel(node) && !usaMazo(node) && node.styles?.base?.apilar !== 'si';
export const paginaUsaFiltro = (page) => { let u = false; (function rec(n) { if (usaFiltro(n)) u = true; n.children.forEach(rec); })(page); return u; };

/** Las categorías que escribió m3nt41 en un hijo, limpias ('Web, , logos ' → ['Web', 'logos']). */
const catsDe = (hijo) => String(hijo.animation?.filtroitem?.cats ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const igual = (s) => s.toLocaleLowerCase();

/** Categorías de la galería en el orden en que aparecen: [{ clave: 'c1', texto: 'Web' }…] ("web" y "Web" son la misma). */
export function categorias(node) {
  const out = [];
  node.children.forEach((h) => catsDe(h).forEach((txt) => {
    if (!out.some((c) => igual(c.texto) === igual(txt))) out.push({ clave: `c${out.length + 1}`, texto: txt });
  }));
  return out;
}

/** Atributo de la caja en el export (solo valores de las listas). */
export function atributoFiltro(node) {
  if (!usaFiltro(node)) return '';
  const f = node.animation.filtro;
  return ` data-fl="${[de(f.effect, EFECTOS, 'fundido'), de(f.vel, VELOCIDADES, 'medio'), de(f.rebote, REBOTES, 'suave')].join('|')}"`;
}

/** Atributo de un hijo: sus categorías como claves (data-fc="c1 c3"). Un hijo sin categoría solo sale en "Todos". */
export function atributoCategoria(node, padre) {
  if (!usaFiltro(padre)) return '';
  const lista = categorias(padre), mias = catsDe(node).map(igual);
  return ` data-fc="${lista.filter((c) => mias.includes(igual(c.texto))).map((c) => c.clave).join(' ')}"`;
}

const TEXTOS = { es: ['Todos', 'Filtrar'], en: ['All', 'Filter'] };
const textos = (lang) => TEXTOS[String(lang ?? 'es').slice(0, 2)] ?? TEXTOS.es;

/** La barra de botones (UN solo generador para el lienzo y el export). En el lienzo: spans quietos, sin radios. */
export function barraFiltro(node, { nombre = '', lang = 'es', lienzo = false } = {}) {
  const [todos, filtrar] = textos(lang);
  const cats = [{ clave: '', texto: String(node.animation.filtro.todos ?? '').trim() || todos }, ...categorias(node)];
  if (lienzo) return `<div class="fl-b" aria-hidden="true">${cats.map((c, i) => `<span class="fl-o${i ? '' : ' on'}">${esc(c.texto)}</span>`).join('')}</div>`;
  return `<div class="fl-b" role="radiogroup" aria-label="${filtrar}">${cats.map((c, i) => `<label><input type="radio" name="${nombre}" value="${c.clave}"${i ? '' : ' checked'}><span class="fl-o">${esc(c.texto)}</span></label>`).join('')}</div>`;
}

/** CSS común (una vez por página; también lo usa el lienzo para la barra). Colores con currentColor: valen en claro y oscuro. */
export const CSS_FILTRO = [
  '.fl-b{grid-column:1/-1;flex:0 0 100%;width:100%;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-bottom:12px}',
  '.fl-b label{display:block;cursor:pointer}',
  '.fl-b input{position:absolute;opacity:0;width:1px;height:1px;margin:0;pointer-events:none}',
  '.fl-o{display:block;padding:8px 18px;border-radius:999px;border:2px solid color-mix(in srgb,currentColor 25%,transparent);font-size:15px;line-height:1.2;transition:background-color .2s,border-color .2s}',
  '.fl-b label:hover .fl-o{border-color:color-mix(in srgb,currentColor 55%,transparent)}',
  '.fl-b input:checked+.fl-o,.fl-o.on{border-color:currentColor;background:color-mix(in srgb,currentColor 14%,transparent);font-weight:600}',
  '.fl-b input:focus-visible+.fl-o{outline:3px solid currentColor;outline-offset:3px}',
  '.fl-no{display:none!important}',
].join('\n');

export default {
  id: 'filtro',
  titulo: t('filtro.titulo'),
  principal: 'effect',
  defaults: { effect: 'fundido', vel: 'medio', rebote: 'suave' },
  campos: [
    { key: 'effect', label: t('filtro.efecto'), kind: 'select', options: [['', t('anim.ninguno')], ...EFECTOS] },
    { kind: 'nota', cuando: (g, e, nodo) => Boolean(usaMarquesina(nodo) || usaCarrusel(nodo) || usaMazo(nodo) || nodo?.styles?.base?.apilar === 'si'), texto: t('filtro.choca') },
    { kind: 'nota', cuando: (g, e, nodo) => usaFiltro(nodo) && categorias(nodo).length === 0, texto: t('filtro.sinCats') },
    { key: 'vel', label: t('filtro.vel'), kind: 'select', options: VELOCIDADES },
    { key: 'rebote', label: t('arrastre.rebote'), kind: 'select', options: REBOTES },
    { key: 'todos', label: t('filtro.todos'), kind: 'text', placeholder: t('filtro.todosDef') },
  ],

  /** Sin JS filtra el CSS: "si el radio de c2 está marcado, oculta a los que no son c2". Con JS (.fl-js) lo hace el script. */
  css(f, sel, node) {
    if (!usaFiltro(node)) return '';
    return categorias(node).map((c) => `${sel}:not(.fl-js):has(>.fl-b input[value="${c.clave}"]:checked)>:not(.fl-b):not([data-fc~="${c.clave}"]){display:none}`).join('\n');
  },
};

/** El grupo de cada hijo: sus categorías. Solo se ofrece dentro de una galería con filtro (ver `soloEnFiltro`). */
export const filtroItem = {
  id: 'filtroitem',
  titulo: t('filtroitem.titulo'),
  principal: 'cats',
  defaults: {},
  campos: [
    { key: 'cats', label: t('filtroitem.cats'), kind: 'text', placeholder: t('filtroitem.ej') },
  ],
};

// Esta función se copia (toString) al .html exportado: NO puede usar nada de fuera (el motor le llega como argumento).
export function filtro(viaje) {
  const MS = { rapido: 300, medio: 450, lento: 650 };
  const CURVA = { suave: 'cubic-bezier(.22,1,.36,1)', medio: 'cubic-bezier(.3,1.25,.5,1)', mucho: 'cubic-bezier(.3,1.6,.45,1)' };
  document.querySelectorAll('[data-fl]').forEach((caja) => {
    const [entra, vel, rebote] = caja.dataset.fl.split('|');
    /** Deja visibles solo los de la categoría marcada (vacía = Todos). */
    const aplica = () => {
      const v = (caja.querySelector(':scope>.fl-b input:checked') || {}).value || '';
      [...caja.children].forEach((el) => {
        if (!el.classList.contains('fl-b')) el.classList.toggle('fl-no', Boolean(v) && !(el.dataset.fc || '').split(' ').includes(v));
      });
    };
    caja.classList.add('fl-js');
    aplica(); // de golpe: el navegador puede recordar el botón marcado al volver atrás
    caja.addEventListener('change', (e) => {
      if (e.target.parentNode.parentNode.parentNode !== caja) return; // un filtro de otra galería metida dentro
      viaje(caja, aplica, { ms: MS[vel] || 450, curva: CURVA[rebote], entra, salvo: '.fl-b' });
    });
  });
}

/** Texto del <script> del export (solo viaja si hay alguna galería con filtro). */
export const SCRIPT_FILTRO = `(${filtro.toString()})(${viaje.toString()});`;
