// REGISTRO DE BLOQUES
// Para añadir un bloque: crea su archivo en esta carpeta e impórtalo aquí.
// Cada bloque: { id, label, variants: { clave: { label, crear } } }.

import hero from './hero.js';
import services from './services.js';
import gallery from './gallery.js';
import testimonials from './testimonials.js';
import pricing from './pricing.js';
import contact from './contact.js';
import footer from './footer.js';
import navbar from './navbar.js';
import scene from './scene.js';
import marquesina from './marquesina.js';
import faq from './faq.js';
import tabs from './tabs.js';
import aviso from './aviso.js';
import manifiesto from './manifiesto.js';
import carta from './carta.js';
import producto from './producto.js';
import locales from './locales.js';
import { conEstilo, estiloActivo } from './tema.js';
import { idioma } from '../i18n/index.js';
import { traducirMuestras, traducirAncla } from '../i18n/muestras.js';

export const BLOCKS = [aviso, navbar, hero, manifiesto, services, carta, producto, gallery, testimonials, pricing, tabs, faq, locales, scene, marquesina, contact, footer];

/** Crea un bloque nuevo. variant opcional (por defecto la primera).
 *  estilo opcional ('editorial', 'calido'… ver ESTILOS en tema.js): sin él, el estilo activo (Editorial).
 *  lengua: los textos de muestra nacen en el idioma del editor (i18n/muestras.js); fuera del navegador, español. */
export function createBlock(blockId, variant, estilo = estiloActivo(), lengua = idioma) {
  const bloque = BLOCKS.find((b) => b.id === blockId);
  if (!bloque) throw new Error(`Bloque desconocido: ${blockId}`);
  const forma = Object.hasOwn(bloque.variants, variant ?? '') ? variant : Object.keys(bloque.variants)[0];
  const v = bloque.variants[forma];
  const nodo = traducirMuestras(conEstilo(estilo, () => v.crear()), lengua);
  // De qué bloque y forma sale, y con qué estilo (ronda del modelo, F0, m3nt41 2026-12-04): con esto se puede cambiar de
  // forma conservando lo escrito (core/bloque.js). No va al HTML exportado.
  nodo.content.bloque = { id: blockId, forma, estilo };
  // Ancla por defecto del bloque (para que los enlaces #contacto, #precios... funcionen)
  if (bloque.ancla) nodo.content.anchor = traducirAncla(bloque.ancla, lengua);
  // Marca para que addElement lo ponga arriba de todo (el navbar)
  if (bloque.alInicio) nodo.content.alInicio = true;
  return nodo;
}
