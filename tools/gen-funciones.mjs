// CATÁLOGO DE FUNCIONES DE WEBEDITHOR → public/funciones/ (en la web: webedithor.m3nt41.com/funciones).
// Una página con TODO lo que hace el editor, cada cosa con su muestra viva (exportada por el exportador de verdad), qué
// hace, cuándo pega y cómo se escribe en el JSON. Los nombres y las opciones salen del código (GRUPOS_ANIM, BLOCKS), así
// que una opción nueva aparece sola; los textos de criterio están en tools/funciones-fichas.mjs y tests/funciones.mjs
// avisa si a algo le falta su ficha o si esta carpeta se quedó vieja.
// Ejecutar: npm run gen:funciones   (tras añadir o cambiar animaciones, bloques, variantes o extras)
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { normalizePage } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { GRUPOS_ANIM } from '../src/animations/index.js';
import { BLOCKS } from '../src/blocks/index.js';
import { ICONOS } from '../src/blocks/iconos-data.js';
import { opcionesDe, muestraAnim, muestraBloque, muestraExtra, GRUPOS_CON_MUESTRA, COMPARTE, EXTRAS_IDS } from './funciones-demos.mjs';
import { ANIM, BLOQUES, EXTRAS } from './funciones-fichas.mjs';

const SALIDA = 'public/funciones';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// campos que son ajustes finos de la curva: se resumen como «Curva»
const FINOS = new Set(['bx1', 'by1', 'bx2', 'by2', 'stiffness', 'damping', 'mass']);

/** Construye el catálogo entero en memoria: Map ruta → contenido (index.html y demos/*.html). No escribe nada. */
export function construirCatalogo() {
const archivos = new Map();
function guardarMuestra(nombre, pagina) {
  const limpia = normalizePage(pagina);
  archivos.set(`demos/${nombre}.html`, exportHTML(limpia));
  return `demos/${nombre}.html`;
}

// altura del marco de cada muestra (las de scroll llevan su propio scroll dentro)
const ALTO = { appear: 640, stagger: 760, text: 520, hover: 660, press: 260, focus: 260, drag: 520, carrusel: 760, mazo: 620, filtro: 900, acordeon: 440, pestanas: 560, tresd: 760, parallax: 560, scrolllink: 560, historia: 640, scene: 560, variants: 620 };
const marco = (src, alto, titulo) => `<figure class="muestra">
  <div class="muestra-barra"><span>Muestra viva · sale tal cual del editor</span><span><button type="button" data-repetir>↻ Repetir</button> <a href="${src}" target="_blank" rel="noopener">Abrir aparte ↗</a></span></div>
  <iframe src="${src}" loading="lazy" title="${esc(titulo)}" style="height:${alto}px"></iframe>
</figure>`;

// ---------- animaciones ----------
const secciones = [];
const indice = { anim: [], bloques: [], extras: [] };
let nOpciones = 0;
for (const g of GRUPOS_ANIM) {
  const ops = opcionesDe(g);
  nOpciones += ops.length;
  const id = `anim-${g.id}`;
  indice.anim.push([id, g.titulo]);
  const muestra = GRUPOS_CON_MUESTRA.includes(g.id) ? marco(guardarMuestra(g.id, muestraAnim(g.id)), ALTO[g.id] ?? 560, g.titulo)
    : COMPARTE[g.id] ? `<p class="nota">Su muestra está en <a href="#anim-${COMPARTE[g.id]}">${esc(GRUPOS_ANIM.find((x) => x.id === COMPARTE[g.id]).titulo)}</a>.</p>` : '';
  const ajustes = [...new Set(g.campos.filter((c) => c.key && c.key !== g.principal && !FINOS.has(c.key)).map((c) => c.label))];
  const fichas = ops.map(([v, l]) => {
    const f = ANIM[`${g.id}:${v}`] ?? {};
    return `<article class="ficha"><h4>${esc(l)}</h4><code>${esc(`"${g.id}": { "${g.principal}": "${v}" }`)}</code>
      <p>${esc(f.cuando ?? '')}</p>${f.ojo ? `<p class="ojo">${esc(f.ojo)}</p>` : ''}</article>`;
  }).join('');
  const tipos = g.tipos.join(', ');
  const json = g.id === 'variants' ? '"animation": { "variants": [ { "name": "Encima", "trigger": "hover", "props": { "y": -6 } } ] }'
    : g.id === 'filtroitem' ? '"animation": { "filtroitem": { "cats": "Bodas, Retratos" } }'
      : `"animation": { "${g.id}": { "${g.principal}": "${ops[0]?.[0] ?? ''}" } }`;
  secciones.push(`<section class="grupo" id="${id}">
  <header><p class="sup">Animación · <code>${g.id}</code></p><h2>${esc(g.titulo)}</h2><p class="intro">${esc(ANIM[g.id] ?? '')}</p>
  <p class="meta">En: ${esc(tipos)}${ajustes.length ? ` · Se ajusta: ${esc(ajustes.join(', '))}` : ''}</p><pre>${esc(json)}</pre></header>
  ${muestra}
  ${fichas ? `<div class="fichas">${fichas}</div>` : ''}
</section>`);
}

// ---------- extras ----------
for (const k of EXTRAS_IDS) {
  const x = EXTRAS[k];
  const id = `extra-${k}`;
  indice.extras.push([id, x.titulo]);
  const alto = { iconos: 760, marquesina: 620, estilos: 760, fondo: 640, reserva: 640, letras: 640, celda: 520, botones: 520 }[k] ?? 460;
  secciones.push(`<section class="grupo" id="${id}">
  <header><p class="sup">Extra</p><h2>${esc(x.titulo)}</h2><p class="intro">${esc(x.que)}</p><p class="meta">Cuándo: ${esc(x.cuando)}</p><pre>${esc(x.json)}</pre></header>
  ${marco(guardarMuestra(`extra-${k}`, muestraExtra(k)), alto, x.titulo)}
</section>`);
}

// ---------- bloques ----------
let nVariantes = 0;
for (const b of BLOCKS) {
  const vs = Object.keys(b.variants);
  nVariantes += vs.length;
  const id = `bloque-${b.id}`;
  indice.bloques.push([id, b.label]);
  const fichas = vs.map((v) => `<article class="ficha"><h4>${esc(b.variants[v].label ?? v)}</h4><code>${esc(`createBlock('${b.id}', '${v}')`)}</code><p>${esc(BLOQUES[`${b.id}:${v}`] ?? '')}</p></article>`).join('');
  secciones.push(`<section class="grupo" id="${id}">
  <header><p class="sup">Bloque · <code>${b.id}</code>${b.excluidoIA ? ' · no entra en la IA' : ''}</p><h2>${esc(b.label)}</h2><p class="intro">${esc(BLOQUES[b.id] ?? '')}</p><p class="meta">${vs.length} variantes, una debajo de otra en la muestra.</p></header>
  ${marco(guardarMuestra(`bloque-${b.id}`, muestraBloque(b.id)), 720, b.label)}
  <div class="fichas">${fichas}</div>
</section>`);
}

const nav = (titulo, items) => `<p class="nav-t">${titulo}</p><ul>${items.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ul>`;
const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Todo lo que hace WebEdiThor · funciones, animaciones y bloques</title>
<meta name="description" content="Cada animación, bloque y función del editor de landings WebEdiThor, con su muestra viva, cuándo usarla y cómo se escribe.">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
:root{--bg:#fafafa;--fg:#111;--sec:#5c5c5c;--linea:#e2e2e2;--tarjeta:#f1f1f1;--acento:#2b5bd7;--titulo:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:inherit}code,pre{font:13px/1.5 ui-monospace,Consolas,monospace}
.cab{padding:72px max(24px,calc((100% - 1280px)/2)) 40px;border-bottom:1px solid var(--linea)}
.cab h1{font:700 clamp(36px,4.6vw,58px)/1.08 var(--titulo);letter-spacing:-.03em;margin:0 0 16px;max-width:900px}
.cab p{max-width:760px;color:var(--sec);font-size:18px;margin:0 0 10px}
.cifras{display:flex;flex-wrap:wrap;gap:28px;margin-top:28px}.cifras b{display:block;font:700 32px/1 var(--titulo);letter-spacing:-.02em;color:var(--fg)}.cifras span{color:var(--sec);font-size:14px}
.cuerpo{display:grid;grid-template-columns:240px minmax(0,1fr);gap:48px;padding:0 max(24px,calc((100% - 1280px)/2))}
nav{position:sticky;top:0;align-self:start;max-height:100vh;overflow:auto;padding:32px 0;scrollbar-width:thin}
nav ul{list-style:none;margin:0 0 20px;padding:0}nav li a{display:block;padding:3px 0;color:var(--sec);text-decoration:none;font-size:14px}nav li a:hover{color:var(--fg)}
.nav-t{margin:0 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--acento)}
.grupo{padding:56px 0;border-bottom:1px solid var(--linea);scroll-margin-top:12px}
.sup{margin:0 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--acento)}
.grupo h2{font:700 34px/1.15 var(--titulo);letter-spacing:-.025em;margin:0 0 12px}.intro{max-width:760px;margin:0 0 8px;font-size:17px}
.meta{color:var(--sec);font-size:14px;margin:0 0 12px;max-width:900px}
pre{margin:0 0 20px;padding:12px 14px;background:#16181d;color:#e6e8ee;border-radius:6px;overflow:auto;white-space:pre-wrap}
.muestra{margin:0 0 20px;border:1px solid var(--linea);background:#fff;border-radius:8px;overflow:hidden}
.muestra-barra{display:flex;justify-content:space-between;gap:12px;padding:8px 12px;border-bottom:1px solid var(--linea);font-size:13px;color:var(--sec)}
.muestra-barra button{font:inherit;color:var(--fg);background:none;border:0;cursor:pointer;padding:0 8px 0 0}.muestra-barra a{text-decoration:none;color:var(--fg)}
.muestra iframe{display:block;width:100%;border:0}
.fichas{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.ficha{padding:16px 18px;background:#fff;border:1px solid var(--linea);border-radius:8px}.ficha h4{margin:0 0 6px;font:600 17px/1.3 var(--titulo)}
.ficha code{display:block;color:var(--sec);font-size:12px;margin-bottom:8px;word-break:break-word}.ficha p{margin:0;font-size:14px}.ficha .ojo{margin-top:8px;color:#8a5a12}
.nota{color:var(--sec)}
.guia{padding:32px 0;border-bottom:1px solid var(--linea)}.guia h2{font:700 26px/1.2 var(--titulo);margin:0 0 16px}.guia h3{font:700 17px/1.3 var(--titulo);margin:14px 0 4px}.guia p{margin:0;max-width:760px}
.pie{padding:40px max(24px,calc((100% - 1280px)/2));color:var(--sec);font-size:14px}
@media (max-width:860px){.cuerpo{grid-template-columns:1fr}nav{position:static;max-height:none;padding:24px 0 0}nav ul{display:flex;flex-wrap:wrap;gap:4px 14px}}
</style></head><body>
<header class="cab">
  <p class="sup">WebEdiThor · editor visual de landings</p>
  <h1>Todo lo que hace el editor, con su muestra viva</h1>
  <p>Cada animación con todas sus opciones, cada bloque con todas sus variantes y cada extra. Las muestras son páginas exportadas por el propio editor, sin retoques: lo que ves es lo que sale.</p>
  <p>Para cada cosa: cuándo pega, con qué cuidado y cómo se escribe en el JSON de la página. Cada muestra va vestida como un negocio distinto (clínica, constructora, gimnasio…): el aspecto es solo ropa, lo que se enseña es la función.</p>
  <div class="cifras"><div><b>${GRUPOS_ANIM.length}</b><span>grupos de animación</span></div><div><b>${nOpciones}</b><span>opciones de animación</span></div><div><b>${BLOCKS.length}</b><span>bloques</span></div><div><b>${nVariantes}</b><span>variantes de bloque</span></div><div><b>${EXTRAS_IDS.length}</b><span>extras</span></div><div><b>${Object.keys(ICONOS).length}</b><span>iconos</span></div></div>
</header>
<div class="cuerpo">
<nav aria-label="Índice"><ul><li><a href="#probar">Probar en el editor</a></li></ul>${nav('Animaciones', indice.anim)}${nav('Extras', indice.extras)}${nav('Bloques', indice.bloques)}</nav>
<main>
<section class="guia" id="probar">
  <h2>Probar en el editor</h2>
  <h3>Editar y exportar</h3>
  <p>Usa Tab para recorrer Capas y Enter para seleccionar un elemento. Abre Vista previa y elige Móvil para probar a 390 px. Guarda el JSON si quieres volver a editar y exporta el HTML para abrir la página aparte.</p>
  <h3>Generar varias páginas con una hoja</h3>
  <p>Abre una página que sirva de plantilla y ve a Archivo → Páginas en masa → Subir hoja. Conecta los encabezados con el contenido de la plantilla y revisa las vistas previas de varias filas. Descarga el ZIP y abre los HTML. La demo exporta como máximo las primeras tres páginas.</p>
  <h3>Comprobar el movimiento</h3>
  <p>Usa Repetir para volver a ver una entrada. Para <a href="#anim-historia">historias</a>, parallax y escenas, desplázate dentro de la muestra o ábrela aparte. Si activas «Reducir movimiento» en el sistema, vuelve a abrir la vista previa o recarga el HTML para comprobar cómo se lee la página.</p>
</section>
${secciones.join('\n')}
</main>
</div>
<footer class="pie">Generado del código de WebEdiThor: si el editor gana una opción, aparece aquí. <a href="/editor">Abrir el editor</a> · <a href="/">Inicio</a></footer>
<script>document.querySelectorAll('[data-repetir]').forEach(function(b){b.addEventListener('click',function(){var f=b.closest('.muestra').querySelector('iframe');f.src=f.src})})</script>
</body></html>
`;

archivos.set('index.html', html);
const resumen = `${GRUPOS_ANIM.length} grupos (${nOpciones} opciones), ${BLOCKS.length} bloques (${nVariantes} variantes), ${EXTRAS_IDS.length} extras`;
return { archivos, resumen };
}

// escribir (la carpeta de muestras se rehace entera: una muestra que ya no existe no se queda colgada)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { archivos, resumen } = construirCatalogo();
  rmSync(`${SALIDA}/demos`, { recursive: true, force: true });
  mkdirSync(`${SALIDA}/demos`, { recursive: true });
  for (const [ruta, contenido] of archivos) writeFileSync(`${SALIDA}/${ruta}`, contenido);
  const kb = [...archivos.values()].reduce((t, h) => t + h.length, 0) / 1024;
  console.log(`Catálogo: ${resumen} → ${SALIDA}/ (${archivos.size - 1} muestras, ${Math.round(kb)} KB)`);
}
