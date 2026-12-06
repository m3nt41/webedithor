// GUÍA PARA IA, generada del código (nunca se escribe a mano: así no queda desactualizada).
// Enseña el PLAN 2 (fase C, 2026-12-03): recorre BLOCKS, crea cada variante y escribe su molde (core/molde.js):
// los valores en orden y, donde hay una lista (tarjetas, fotos, enlaces, preguntas…), cómo es UN elemento.
// Lleva la etiqueta de tono (claro/oscuro/acento), si admite foto de fondo y si admite "efecto" o "categorias".
// La usan el botón "Copiar guía para IA" y tools/gen-guia-ia.mjs (docs/guia-ia.md). Lógica pura, sin DOM.
// Los ejemplos viven en guiaia-ejemplos.js. El plan 1 se sigue leyendo al pegar, pero ya no se enseña.

import { t } from '../i18n/index.js';
import { BLOCKS, createBlock } from '../blocks/index.js';
import { MODOS } from '../blocks/tema.js';
import { huecosDe } from './plan.js';
import { moldeDe, moldeItem, MAX_ITEMS } from './molde.js';
import { admiteEfecto, traeFiltro } from './plan2.js';
import { ejemplosPlan } from './guiaia-ejemplos.js';
import { traducirAncla } from '../i18n/muestras.js';

/** La guía publicada (texto plano: las IAs la leen mejor). La genera tools/gen-guia-ia.mjs en docs/, en los dos idiomas,
 *  y tools/renombrar-build.mjs la copia a dist/, así que la sirve el propio dominio de la demo (no depende de que el
 *  repo sea público). El botón "Copiar instrucción con enlace" apunta a la del idioma del editor. */
const RAW = 'https://webedithor.m3nt41.com/';
export const URL_GUIA = { es: `${RAW}guia-ia.md`, en: `${RAW}guia-ia.en.md` };

/** Longitud máxima sugerida: algo más que el ejemplo, con mínimos razonables por tipo. */
export function limite(nodo) {
  const len = String(nodo.content.text ?? '').length;
  if (nodo.type === 'button') return Math.max(24, Math.min(30, len + 10));
  if (nodo.type === 'heading') return Math.max(nodo.content.level === 1 ? 70 : 45, Math.ceil(len * 1.4 / 5) * 5);
  return Math.max(30, Math.ceil(len * 1.5 / 10) * 10);
}

/** Tono de fondo de una variante, calculado de su nodo raíz: claro | oscuro | acento (fondo que no es de un modo claro/oscuro del tema). */
export function tonoDe(nodo) {
  const bg = nodo.styles?.base?.background;
  const modo = Object.entries(MODOS).find(([, m]) => m.bg === bg);
  if (!modo) return 'acento';
  return modo[0].startsWith('claro') ? 'claro' : 'oscuro';
}

/** Destino por defecto de un botón, muy abreviado: #ancla o el dominio (p. ej. wa.me). El más común, #contacto, se omite (lo dice la notación). */
function destino(href) {
  const h = String(href ?? '');
  if (h.startsWith('#')) return h;
  try { return new URL(h).host; } catch { return h.slice(0, 12); }
}

const sinNumero = (s) => String(s ?? '').replace(/\s*\d+$/, '');

/** Un hueco en formato corto: «Título (H2 ≤45) «Lo que hacemos»» (la notación se explica una vez en las reglas). */
function hueco(h) {
  const nombre = sinNumero(h.name);
  if (h.type === 'image') return `${nombre} (${t('guia.imagen')})`;
  // el ejemplo, recortado: con el límite (≤N) al lado basta el principio para dar el tono (la guía tiene tope de longitud)
  const ej0 = String(h.content.text ?? '').replace(/\s+/g, ' ');
  const ej = ej0.length > 30 ? `${ej0.slice(0, 28).trimEnd()}…` : ej0;
  if (h.type === 'button') return `${nombre} (${t('guia.boton')} ≤${limite(h)}) «${ej}»${h.content.href === '#' + traducirAncla('contacto') ? '' : ` →${destino(h.content.href)}`}`;
  const tipo = h.type === 'heading' ? `H${h.content.level} ` : '';
  return `${nombre} (${tipo}≤${limite(h)}) «${ej}»`;
}

/** Cómo es UN elemento de una lista: un hueco solo, o [a, b, LISTA…] si tiene varios. */
function elemento(item) {
  const m = moldeItem(item);
  const partes = m.map(casilla);
  return m.length === 1 && m[0].tipo === 'hueco' ? partes[0] : `[${partes.join(', ')}]`;
}

/** Una casilla del molde: un hueco o una LISTA de «Nombre» (con el aspecto de su primer elemento). */
function casilla(c) {
  if (c.tipo === 'hueco') return hueco(c.nodo);
  return `${t('guia.lista', { nombre: sinNumero(c.items[0].name), n: c.items.length })}: ${elemento(c.items[0])}`;
}

/** Una línea por casilla de la sección, numeradas desde 1 (el orden de "valores"). */
const lineasMolde = (nodo) => moldeDe(nodo).map((c, i) => `  ${i + 1} ${casilla(c)}`);

/** Lista de bloques y variantes con su molde (también la usan los tests). */
export function catalogoHuecos() {
  return BLOCKS.filter((b) => !b.excluidoIA).map((b) => ({
    bloque: b.id, etiqueta: b.label, ancla: b.ancla ? traducirAncla(b.ancla) : null, // en el idioma de la guía
    variantes: Object.entries(b.variants).filter(([, v]) => !v.excluidoIA).map(([clave, v]) => {
      const nodo = createBlock(b.id, clave);
      return {
        clave, etiqueta: v.label, tono: tonoDe(nodo), fondo: !!nodo.styles?.base?.fondoImagen,
        efecto: admiteEfecto(nodo), categorias: traeFiltro(nodo),
        huecos: huecosDe(nodo).map((h, i) => ({ num: i + 1, nombre: h.name, tipo: h.type, defecto: h.content.text ?? h.content.alt ?? '' })),
        casillas: moldeDe(nodo).length,
        lineas: lineasMolde(nodo),
      };
    }),
  }));
}

// El tono es un dato (lo usan los tests); aquí solo se traduce al escribirlo en la guía
const TONOS = { claro: () => t('guia.claro'), oscuro: () => t('guia.oscuro'), acento: () => t('guia.acento') };

// Las líneas fijas de la guía, en orden ('' = línea en blanco). Los textos están en i18n (guia.lNN y guia.eN).
const CABECERA = ['l01', '', 'l02', '', 'l03', '', 'l04', '', 'l05', '', 'l06', 'l07', 'l08', 'l09', 'l10', 'l11', 'l12', 'l13', '',
  'e0', '', 'e1', 'e2', 'e3', 'e4', 'e5', '',
  'l14', '', 'l15', 'l16', 'l17', 'l18', 'l19', 'l20', 'l21', 'l22', 'l23', 'l24', '', 'l25', ''];

/** Una línea del molde sin sus textos de ejemplo ni destinos: dos variantes con las mismas casillas dan lo mismo. */
export const sinEjemplos = (l) => l.replace(/«[^»]*»/g, '«»').replace(/ →\S+/g, '').replace(/≤\d+/g, '≤');

/** Variantes de un bloque agrupadas: las que tienen las MISMAS casillas y marcas (solo cambia el fondo o los textos de
 *  ejemplo o los límites) van juntas en una entrada, con los ejemplos y límites de la primera. Así la guía cabe en su tope. */
function grupos(variantes) {
  const out = [];
  for (const v of variantes) {
    const clave = JSON.stringify([v.lineas.map(sinEjemplos), v.fondo, v.efecto, v.categorias]);
    const g = out.find((x) => x.clave === clave);
    if (g) g.vs.push(v); else out.push({ clave, vs: [v] });
  }
  return out.map((g) => g.vs);
}

export function guiaIA() {
  const out = CABECERA.map((k) => (k ? t(`guia.${k}`, { max: MAX_ITEMS }) : ''));
  for (const b of catalogoHuecos()) {
    out.push(`### ${b.bloque} — ${b.etiqueta}${b.ancla ? ` (${t('guia.ancla')} #${b.ancla})` : ''}`);
    for (const vs of grupos(b.variantes)) {
      const v = vs[0];
      const marcas = [];
      if (v.fondo) marcas.push(t('guia.admiteFondo'));
      if (v.efecto) marcas.push(t('guia.efecto'));
      if (v.categorias) marcas.push(t('guia.categorias'));
      if (!v.lineas.length) marcas.push(t('guia.sinTextos'));
      // "claro" (fondo claro): si la etiqueta solo repite el tono, no se escribe (ahorra sitio)
      const nombre = (x) => { const tono = TONOS[x.tono](); const et = x.etiqueta.toLowerCase() === tono.toLowerCase() ? '' : `${x.etiqueta}, `; return `"${x.clave}" (${et}${t('guia.fondo')} ${tono})`; };
      const cab = vs.length === 1 ? `${t('guia.variante')} ${nombre(v)}` : `${t('guia.variantes')} ${vs.map(nombre).join(' · ')}`;
      out.push(`- ${cab}${marcas.length ? ` · ${marcas.join(' · ')}` : ''}`);
      out.push(...v.lineas);
    }
    out.push('');
  }
  out.push(t('guia.l26'));
  out.push('');
  for (const e of ejemplosPlan()) { out.push(JSON.stringify(e)); out.push(''); }
  out.push(t('guia.l27'));
  return out.join('\n') + '\n';
}
