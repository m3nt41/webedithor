// /features (English) and /funciones (Spanish) share one set of exported demos.
// Names and options come from the editor. Update funciones-en.mjs, funciones-fichas.mjs
// and the bilingual workflows in funciones-editor.mjs when adding capabilities.
// Ejecutar: npm run gen:funciones   (tras añadir o cambiar animaciones, bloques, variantes o extras)
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { normalizePage } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { GRUPOS_ANIM } from '../src/animations/index.js';
import { BLOCKS } from '../src/blocks/index.js';
import { opcionesDe, muestraAnim, muestraBloque, muestraExtra, GRUPOS_CON_MUESTRA, COMPARTE, EXTRAS_IDS } from './funciones-demos.mjs';
import * as es from './funciones-fichas.mjs';
import * as en from './funciones-en.mjs';
import { COMPONENTS, component, componentRuntime } from './funciones-components.mjs';
import { INLINE, example, rules, optionsForCards, textSample, runtime } from './funciones-inline.mjs';
import { translateDemo } from './funciones-instructions.mjs';
import { GUIA } from './funciones-editor.mjs';
import { IDIOMAS } from '../src/i18n/index.js';

// Node loads editor registries in Spanish. Reuse the editor's labels and disambiguate by context.
const etiquetas = new Map();
for (const [key, text] of Object.entries(IDIOMAS.es)) {
  if (!etiquetas.has(text)) etiquetas.set(text, new Set());
  etiquetas.get(text).add(IDIOMAS.en[key]);
}
function english(text, context) {
  const options = etiquetas.get(text);
  if (options?.size === 1) return [...options][0];
  const key = {
    'Intensidad': context === 'tresd' ? 'tresd.fuerza' : 'anim.intensidad',
    'Relleno': 'anim.relleno', 'Mínimo': 'bloque.minimo',
    'Foto fija y pasos': context === 'historia' ? 'historia.fija' : 'bloque.foto_fija',
  }[text];
  if (!IDIOMAS.en[key]) throw Error('Missing English catalog label: ' + text);
  return IDIOMAS.en[key];
}

const SALIDA = 'public';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// campos que son ajustes finos de la curva: se resumen como «Curva»
const FINOS = new Set(['bx1', 'by1', 'bx2', 'by2', 'stiffness', 'damping', 'mass']);

/** Construye el catálogo entero en memoria: Map ruta → contenido (index.html y demos/*.html). No escribe nada. */
export function construirCatalogo() {
const archivos = new Map();
function render(lang) {
const ingles = lang === 'en';
function guardarMuestra(nombre, crear, id) {
  const path = 'funciones/demos/' + nombre;
  const page = crear(id);
  const localized = ingles && translateDemo(page, nombre, english);
  const ruta = path + (localized ? '-en' : '') + '.html';
  if (!archivos.has(ruta)) archivos.set(ruta, exportHTML(normalizePage(page)));
  return '/' + ruta;
}
const t = (a, b) => ingles ? a : b;
const label = ingles ? english : (text) => text;
const { ANIM, BLOQUES } = t(en, es);
// altura del marco de cada muestra (las de scroll llevan su propio scroll dentro)
const ALTO = { tresd: 540, parallax: 560, scrolllink: 560, historia: 640, scene: 560, variants: 500 };
const icon = path => `<svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${path}"/></svg>`;
const arrow = icon('M5 19 19 5M7 5h12v12');
const issues = 'https://github.com/m3nt41/webedithor/issues';
function suggestion(id, title) {
  const params = new URLSearchParams({
    template: 'feature_request.yml',
    kind: id ? 'Improve an existing feature' : 'New feature',
  });
  if (id) params.set('feature', `${title} · https://webedithor.m3nt41.com/${t('features','funciones')}#${id}`);
  const name = id ? t('Suggest an improvement', 'Proponer una mejora') : t('Suggest a feature', 'Proponer una función');
  return `<a class="proposal" href="${issues}/new?${esc(params.toString())}" target="_blank" rel="noopener">${name}${arrow}</a>`;
}
const replay = icon('M3 11a9 9 0 1 1 2 7M3 4v7h7');
function card(group, effect, title, description, note) {
  const { name, options, link, attrs } = example(group, effect);
  const isButton = ['hover', 'press', 'focus', 'variants'].includes(group);
  const gesture = group === 'variants' ? effect : group;
  const button = {
    press: t('Hold down', 'Mantén pulsado'), focus: t('Focus me', 'Enfócame'),
    click: t('Toggle', 'Alternar'), load: t('Welcome', 'Bienvenido'),
  }[gesture] ?? t('Explore','Explorar');
  const subject = group === 'text' ? textSample(effect, ingles) : isButton
    ? `<button type="button" class="fx ${name} ${link ? 'sample-link' : 'sample-button'}"${attrs}>${button}${arrow}</button>`
    : `<div class="fx ${name}" aria-hidden="true"${attrs}>${group === 'stagger' ? '<i></i>'.repeat(4) : '<i></i>'}</div>`;
  const play = ['appear','stagger','text'].includes(group) || effect === 'entra' || gesture === 'load';
  const action = !play ? '' : `<button type="button" data-play aria-label="${t('Replay','Repetir')} · ${esc(title)}">${replay}${t('Replay','Repetir')}</button>`;
  return `<article class="ficha interactive">
    <div class="stage">${subject}</div>
    <div class="caption"><h3>${esc(title)}</h3>${action}</div>
${description ? `<p>${esc(description)}</p>` : ''}${note ? `<p class="ojo">${esc(note)}</p>` : ''}
    <details><summary>JSON</summary><pre>${esc(JSON.stringify({ animation: { [group]: options } }, null, 2))}</pre></details>
  </article>`;
}
function display(key, src, alto, title) {
  if (COMPONENTS.has(key)) return component(key === 'marquesina' && src.includes('bloque-') ? 'marquesina-block' : key, archivos.get(src.slice(1)));
  if (!['scene','historia','parallax','scrolllink','tresd','variants','scrollSuave','fijo','waFlotante'].includes(key)) {
    return `<div class="flow"><template><iframe src="${src}" title="${esc(title)}" scrolling="no"></iframe></template></div>`;
  }
  return marco(src, alto, title);
}
const marco = (src, alto, titulo) => `<figure class="muestra">
  <figcaption><strong>${t('Live preview','Vista previa')}</strong>
    <button hidden data-repetir>${replay}${t('Replay','Repetir')}</button>
    <a href="${src}" target="_blank" rel="noopener">${t('Open demo','Abrir aparte')}${arrow}</a>
  </figcaption>
  <template><iframe src="${src}" loading="lazy" title="${esc(titulo)}" style="height:${alto}px"></iframe></template>
</figure>`;

// ---------- animaciones ----------
const secciones = [];
const indice = { anim: [], scroll: [], bloques: [], extras: [] };
const scroll = new Set(['historia', 'parallax', 'scrolllink', 'scene', 'scenestep']);
let nOpciones = 0;
for (const g of GRUPOS_ANIM) {
  const ops = opcionesDe(g);
  nOpciones += ops.length;
  const id = `anim-${g.id}`;
  (scroll.has(g.id) ? indice.scroll : indice.anim).push([id, label(g.titulo, g.id)]);
  const inline = INLINE.has(g.id);
  const mixed = g.id === 'tresd' || g.id === 'variants';
  const muestra = inline && !mixed ? '' : GRUPOS_CON_MUESTRA.includes(g.id) ? display(g.id, guardarMuestra(g.id, muestraAnim, g.id), ALTO[g.id] ?? 560, label(g.titulo, g.id))
    : COMPARTE[g.id] ? `<p class="nota">${t('See the demo in', 'Ver muestra en')} <a href="#anim-${COMPARTE[g.id]}">${esc(label(GRUPOS_ANIM.find((x) => x.id === COMPARTE[g.id]).titulo))}</a>.</p>` : '';
  const ajustes = [...new Set(g.campos.filter((c) => c.key && c.label && c.key !== g.principal && !FINOS.has(c.key)).map((c) => label(c.label, g.id)))];
  const options = optionsForCards(g, ops, ingles);
  const fichas = options.map(([v, l]) => {
    const f = ANIM[`${g.id}:${v}`] ?? {};
    if (g.id === 'variants') return card(g.id, v, l, '', '');
    if (inline) return card(g.id, v, label(l, g.id), ingles ? f : f.cuando, f.ojo);
    return `<article class="ficha"><h3>${esc(label(l, g.id))}</h3><code>${esc(`"${g.id}": { "${g.principal}": "${v}" }`)}</code>
      <p>${esc(ingles ? f : f.cuando)}</p>${f.ojo ? `<p class="ojo">${esc(f.ojo)}</p>` : ''}</article>`;
  }).join('');
  const tipos = g.tipos.join(', ');
  const json = g.id === 'variants' ? `"animation": { "variants": [ { "name": "${t('Hover','Encima')}", "trigger": "hover", "props": { "y": -6 } } ] }`
    : g.id === 'filtroitem' ? `"animation": { "filtroitem": { "cats": "${t('Weddings, Portraits','Bodas, Retratos')}" } }`
      : `"animation": { "${g.id}": { "${g.principal}": "${ops[0]?.[0] ?? ''}" } }`;
  secciones.push(`<section class="grupo" id="${id}">
  <header><div class="feature-bar"><p class="sup">${scroll.has(g.id) ? t('Scroll effects','Desplazamiento') : t('Animations','Animaciones')} / <code>${g.id}</code></p>${suggestion(id, label(g.titulo, g.id))}</div><h2>${esc(label(g.titulo, g.id))}</h2><p class="intro">${esc(ANIM[g.id] ?? '')}</p>
  <details><summary>${inline ? t('Settings','Ajustes') : t('Settings and JSON','Ajustes y JSON')}</summary><p class="meta">${t('Applies to', 'Se aplica a')} · ${esc(tipos)}${ajustes.length ? ` · ${t('Settings', 'Ajustes')} · ${esc(ajustes.join(', '))}` : ''}</p>${inline ? '' : `<pre>${esc(json)}</pre>`}</details></header>
${mixed ? '' : muestra}${g.id === 'hover' ? `<p class="meta">${t('Hover, tap or use Tab to try each effect.', 'Pasa el ratón, toca el botón o usa Tab para probar cada efecto.')}</p>` : ''}
${fichas ? `  <h3 class="subtitle">${t("Options","Opciones")} (${options.length})</h3><div class="fichas">${fichas}</div>` : ''}
${mixed ? `<h3 class="subtitle">${t('On scroll','Al desplazarse')}</h3><p class="meta">${g.id === 'tresd' ? esc(ingles ? ANIM['tresd:scroll'] : ANIM['tresd:scroll'].cuando) : t('Scroll to change the photo’s appearance.', 'Desplázate para cambiar la apariencia de la foto.')}</p>${muestra}` : ''}
</section>`);
}

function variantPicker(names, stride = 1) {
  return `<label class="picker">${t('Variant','Variante')}
    <select data-stride="${stride}">${names.map(name => `<option>${esc(name)}</option>`).join('')}</select></label>`;
}

// ---------- extras ----------
for (const k of EXTRAS_IDS) {
  const [titulo, que, cuando] = en.EXTRAS[k];
  const x = ingles ? { titulo, que, cuando, json: es.EXTRAS[k].json.replace('en el padre', 'parent').replace('Tostado en San José', 'Roasted in San José').replace('Hola, quiero reservar', 'Hi, I would like to book') } : es.EXTRAS[k];
  const id = `extra-${k}`;
  indice.extras.push([id, x.titulo]);
  const picker = k === 'estilos' ? variantPicker(['Editorial', t('Warm','Cálido'), 'Software',
    t('Construction','Construcción'), t('Veterinary clinic','Veterinaria')], 2) : '';
  const alto = { iconos: 760, marquesina: 620, estilos: 760, fondo: 640, reserva: 640, letras: 640, celda: 520, botones: 520 }[k] ?? 460;
  secciones.push(`<section class="grupo" id="${id}">
  <header><div class="feature-bar"><p class="sup">${t('Page design','Diseño de página')} / <code>${k}</code></p>${suggestion(id, x.titulo)}</div><h2>${esc(x.titulo)}</h2><p class="intro">${esc(x.que)}</p><p class="meta">${esc(x.cuando)}</p><details><summary>JSON</summary><pre>${esc(x.json)}</pre></details>${picker}</header>
  ${display(k, guardarMuestra(`extra-${k}`, muestraExtra, k), alto, x.titulo)}
</section>`);
}

// ---------- bloques ----------
let nVariantes = 0;
for (const b of BLOCKS) {
  const vs = Object.keys(b.variants);
  nVariantes += vs.length;
  const id = `bloque-${b.id}`;
  indice.bloques.push([id, label(b.label, b.id)]);
  const selectable = !['scene','marquesina'].includes(b.id) && vs.length > 1;
  const picker = selectable ? variantPicker(vs.map(v => label(b.variants[v].label, b.id))) : '';
  const fichas = vs.map((v) => `<article class="ficha"><h3>${esc(label(b.variants[v].label, b.id))}</h3><code>${esc(`createBlock('${b.id}', '${v}')`)}</code><p>${esc(BLOQUES[`${b.id}:${v}`] ?? '')}</p></article>`).join('');
  secciones.push(`<section class="grupo" id="${id}">
  <header><div class="feature-bar"><p class="sup">${t('Blocks','Bloques')} / <code>${b.id}</code>${b.excluidoIA ? t(' · add manually', ' · añadir a mano') : ''}</p>${suggestion(id, label(b.label, b.id))}</div><h2>${esc(label(b.label, b.id))}</h2><p class="intro">${esc(BLOQUES[b.id] ?? '')}</p>${picker}</header>
  ${display(b.id, guardarMuestra(`bloque-${b.id}`, muestraBloque, b.id), 720, label(b.label, b.id))}
  <h3 class="subtitle">${t('Variants','Variantes')}</h3><div class="fichas">${fichas}</div>
</section>`);
}

const nav = (titulo, items) => `<details class="category" open><summary>${titulo}<span>${items.length}</span></summary>
  ${items.map(([id, name]) => `<a href="#${id}">${esc(name)}</a>`).join('\n')}</details>`;
const guide = t('Editor tools','Herramientas del editor');
const search = t('Search features','Buscar funciones');
const html = `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>WebEdiThor · ${t('Features and live examples', 'Funciones y ejemplos interactivos')}</title>
<meta name="description" content="${t('Explore WebEdiThor animations, blocks and editing tools with live examples and JSON snippets.', 'Explora animaciones, bloques y herramientas de WebEdiThor con ejemplos interactivos y fragmentos JSON.')}">
<link rel="canonical" href="https://webedithor.m3nt41.com${t('/features','/funciones')}">
<link rel="alternate" hreflang="en" href="https://webedithor.m3nt41.com/features">
<link rel="alternate" hreflang="es" href="https://webedithor.m3nt41.com/funciones">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/features/catalog.css">
<style>${rules(GRUPOS_ANIM, opcionesDe)}</style>
<noscript><style>.stage .fx,.stage .fx i{animation:none!important}[data-play]{display:none}</style></noscript>
<script defer src="/features/catalog.js"></script>
</head><body>
<header class="top"><div>
  <a class="brand" href="${t('/en/','/')}"><img src="/favicon.svg" alt="" width="30" height="30">WebEdiThor</a>
  <h1>${t('Features','Funciones')}</h1>
  <a class="lang" href="${t('/funciones', '/features')}" lang="${t('es','en')}">${t('Español', 'English')}</a>
  <a class="editor" href="/editor">${t('Open editor','Abrir editor')}${arrow}</a>
</div></header>
<div class="layout">
<aside>
<button hidden class="toggle" aria-expanded="false" aria-controls="directory">${icon('M3 6h18M3 12h18M3 18h18')}${t('Browse features','Explorar funciones')}</button>
<div id="directory">
  <label hidden class="search">${icon('M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0')}<input type="search" placeholder="${search}" aria-label="${search}"><kbd>/</kbd></label>
  <nav aria-label="${t('Features','Funciones')}">
    ${nav(t('Animations','Animaciones'), indice.anim)}
    ${nav(t('Scroll effects','Desplazamiento'), indice.scroll)}
    ${nav(t('Blocks','Bloques'), indice.bloques)}
    ${nav(t('Page design','Diseño de página'), indice.extras)}
    ${nav(guide, Object.entries(GUIA).map(([id,entry]) => ['editor-'+id,entry[lang][0]]))}
    <p role="status" hidden>${t('No matches. Try a shorter term.', 'Sin resultados. Prueba con menos palabras.')}</p>
  </nav>
  <div class="requests">
    ${suggestion()}
    <a class="proposal" href="${issues}?q=is%3Aissue%20label%3Aenhancement" target="_blank" rel="noopener">${t('Browse requests','Ver propuestas')}${arrow}</a>
  </div>
</div>
</aside>
<main>
${secciones.join('\n')}
<section class="grupo" id="probar">
  <p class="sup">WebEdiThor</p><h2>${guide}</h2>
  ${Object.entries(GUIA).map(([id,entry]) => {
    const [title,body] = entry[lang];
    return `<article class="guide" id="editor-${id}"><h3>${esc(title)}</h3><p>${esc(body)}</p>${suggestion('editor-' + id, title)}</article>`;
  }).join('\n')}
</section>
<div class="pager" hidden><a></a><a></a></div>
</main>
</div>
${runtime}${componentRuntime(lang)}
</body></html>
`;

archivos.set(t('features/index.html','funciones/index.html'), html);
return `${GRUPOS_ANIM.length} grupos (${nOpciones} opciones), ${BLOCKS.length} bloques (${nVariantes} variantes), ${EXTRAS_IDS.length} extras`;
}
// Preserve legacy direct demo links even for groups that now render inline.
for (const id of INLINE) if (id !== 'tresd' && id !== 'variants') archivos.set('funciones/demos/' + id + '.html', exportHTML(normalizePage(muestraAnim(id))));
const resumen = render('en');
render('es');
return { archivos, resumen };
}

// escribir (la carpeta de muestras se rehace entera: una muestra que ya no existe no se queda colgada)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { archivos, resumen } = construirCatalogo();
  rmSync(`${SALIDA}/funciones/demos`, { recursive: true, force: true });
  mkdirSync(`${SALIDA}/funciones/demos`, { recursive: true });
  mkdirSync(`${SALIDA}/features`, { recursive: true });
  for (const [ruta, contenido] of archivos) writeFileSync(`${SALIDA}/${ruta}`, contenido);
  const kb = [...archivos.values()].reduce((t, h) => t + h.length, 0) / 1024;
  console.log(`Catálogo: ${resumen} → ${SALIDA}/ (${archivos.size - 2} muestras, ${Math.round(kb)} KB)`);
}
