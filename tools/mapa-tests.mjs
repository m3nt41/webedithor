// MAPA "archivo cambiado -> tests que le corresponden" para `npm run test:cambios` (tools/test-cambios.mjs).
// Los nombres de test son los de SUITE en tools/lib-tests.mjs (selenium, ronda7, controles, inspector, vistaprevia,
// persistencia, fondo, sidebar, iconos, tema, plan-ia, plan-ia-ui, menu-movil, menu-scroll, marquesina, marquesina-ui, editor-file, firefox).
//
// CÓMO AÑADIR UNA ENTRADA: una línea en MAPA con la ruta (con barras `/`, desde la raíz del proyecto) y la lista de tests.
//   - 'src/ui/fields.js': ['mover', 'cruceta', 'tareas-basicas', ...]   -> ese archivo exacto.
//   - 'src/blocks/': [...]        -> una carpeta entera (la ruta termina en `/`).
//   - Gana la coincidencia MÁS ESPECÍFICA (archivo > carpeta; carpeta más larga > carpeta más corta).
//   - TODOS = "esto es compartido, corre la suite completa". NINGUNO = no hace falta correr nada.
// Un archivo de src/ que no esté aquí hace correr la suite completa (y el script lo dice). Mejor añadirlo.
export const TODOS = 'TODOS';
export const NINGUNO = [];

export const MAPA = {
  // ---- Compartido: casi todo depende de esto -> suite completa ----
  'src/core/seguridad.js': TODOS,
  'src/core/tree.js': TODOS,
  'src/core/store.js': TODOS,
  'src/render/renderer.js': TODOS,
  'src/export/exporter.js': TODOS,
  'src/main.js': TODOS,
  'src/styles/app.css': TODOS,
  'src/ui/preview.js': TODOS,

  // ---- Sombra en reposo ----
  'src/core/sombra.js': ['sombra-reposo', 'xss-import', 'hover'],
  'src/core/seo.js': ['seo-pagina', 'xss-import', 'export-igual-vista'],
  // etapa C de versatilidad: botón flotante de WhatsApp, texto en círculo y reserva rápida
  'src/core/waflotante.js': ['etapa-c', 'xss-import', 'validar'],
  'src/core/curva.js': ['etapa-c', 'xss-import', 'fondo', 'validar'],
  'src/core/reserva.js': ['etapa-c', 'xss-import', 'validar', 'plan-ia'],
  'tests/etapa-c.mjs': ['etapa-c'],

  // ---- Traducción de la interfaz ----
  'src/i18n/': ['i18n', 'i18n-ui', 'inspector', 'inspector-inventario', 'plan-ia-ui'],
  'tools/png.mjs': ['sombra-reposo'],

  // ---- Menú hamburguesa del navbar ----
  'src/core/menumovil.js': ['menu-movil', 'menu-scroll'],
  'src/blocks/navbar.js': ['menu-movil', 'menu-scroll', 'tema', 'plan-ia', 'plan-ia-ui'],

  // ---- Marquesina (ticker) ----
  'src/core/marquesina.js': ['marquesina', 'marquesina-ui'],
  'src/blocks/faq.js': ['acordeon', 'tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import'],
  'src/blocks/tabs.js': ['pestanas', 'tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import'],
  // bloques de la etapa B de versatilidad (2026-12-03): sin motor propio, se prueban como los demás bloques
  'src/blocks/aviso.js': ['tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import', 'sidebar'],
  'src/blocks/manifiesto.js': ['tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import', 'sidebar'],
  'src/blocks/carta.js': ['tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import', 'sidebar'],
  'src/blocks/producto.js': ['tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import', 'sidebar'],
  'src/blocks/locales.js': ['tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import', 'sidebar'],
  'src/blocks/marquesina.js': ['marquesina', 'marquesina-ui', 'tema', 'plan-ia', 'plan-ia-ui'],

  // ---- Inspector y controles visuales ----
  'src/ui/controles.js': ['controles', 'inspector'],
  'src/ui/fields.js': ['lienzo-quieto', 'controles', 'inspector', 'inspector-niveles', 'inspector-inventario', 'inspector-acordeon', 'inspector-page-plano', 'inspector-page-espaciado'],
  'src/ui/inspector.js': ['contexto', 'reparto', 'este-bloque', 'bloque', 'historias', 'mover', 'cruceta', 'arreglos-auditoria', 'tareas-basicas', 'escena-paso', 'imagen-elemento', 'seo-pagina', 'controles', 'inspector', 'inspector-niveles', 'inspector-inventario', 'inspector-acordeon', 'inspector-page-plano', 'inspector-page-espaciado', 'marquesina-ui', 'rebote-inspector', 'sliders-arrastre', 'undo-sliders', 'copiar-efectos', 'modo-esencial'],
  'src/ui/tiradores.js': ['tiradores', 'tiradores-interruptor', 'rebote-inspector'],
  'src/ui/tiradores-pref.js': ['tiradores-interruptor'],
  // Modo Esencial / Completo: qué se ofrece en el inspector y en Archivo
  // Contexto del inspector (P1, 2026-12-04): qué grupos se ofrecen según lo que ES la pieza
  'src/core/contexto.js': ['contexto', 'reparto', 'este-bloque', 'inspector-inventario', 'modo-esencial', 'inspector', 'tareas-basicas', 'menu-movil', 'historias'],
  'tests/contexto.mjs': ['contexto'],
  'tests/reparto.mjs': ['reparto'],
  'tests/este-bloque.mjs': ['este-bloque'],
  'tests/bloque.mjs': ['bloque'],
  'src/core/bloque.js': ['bloque', 'historias', 'este-bloque', 'plan-ia', 'validar'],
  'src/ui/recetas.js': ['recetas', 'modo-esencial', 'inspector'],
  'src/core/modo.js': ['recetas', 'modo-esencial', 'inspector', 'inspector-inventario', 'sombra-reposo', 'celda', 'tareas-basicas'],
  'tests/modo-esencial.mjs': ['modo-esencial'],
  'src/ui/efectos.js': ['copiar-efectos'],
  'src/animations/text.js': ['cascada-tope', 'texto-final-letras', 'texto-capas', 'export-igual-vista', 'selenium', 'ronda7', 'vistaprevia', 'validar'],
  'src/animations/copiar.js': ['copiar-efectos', 'hover-crece', 'hover-texto-fijo', 'validar'],
  'src/animations/capa.js': ['hover-texto-fijo', 'hover-crece', 'hover', 'xss-import', 'export-igual-vista', 'sombra-reposo', 'validar'],
  'src/animations/recomendados.js': ['recomendados', 'validar'],
  'src/animations/estados.js': ['recomendados', 'lienzo-quieto', 'hover-texto-fijo', 'hover-crece', 'hover', 'hover-texto', 'hover-borde', 'hover-nuevos', 'sombra-reposo', 'export-igual-vista', 'selenium', 'ronda7', 'validar'],
  'src/core/celda.js': ['celda'],
  'src/ui/celda.js': ['celda', 'inspector-inventario'],
  'src/core/apilar.js': ['apilar', 'xss-import', 'export-igual-vista'],
  'src/ui/mover.js': ['apilar', 'mover', 'inspector', 'inspector-inventario'],
  'src/ui/cruceta.js': ['mover', 'cruceta', 'inspector', 'inspector-niveles', 'tiradores'],
  'src/ui/espaciado.js': ['mover', 'tiradores', 'cruceta'],
  'src/ui/imagen.js': ['fondo', 'imagen-elemento'],
  'src/ui/iconos.js': ['inspector', 'vistaprevia', 'sidebar', 'iconos'],
  'src/ui/toolbar.js': ['masa-ui', 'arreglos-auditoria', 'tareas-basicas', 'sidebar', 'demo-inicial', 'vistaprevia', 'persistencia', 'editor-file', 'tiradores-interruptor', 'undo-sliders', 'modo-esencial'],
  'src/ui/sidebar.js': ['arreglos-auditoria', 'tareas-basicas', 'sidebar', 'editor-file', 'fuga-estilos'],
  'src/ui/vistaprevia.js': ['vistaprevia', 'xss-import'],

  // ---- IA: guía y plan ----
  'src/core/plan.js': ['plan-ia', 'plan-ia-ui', 'validar', 'historias'],
  'src/core/validar.js': ['validar', 'plan-ia', 'plan-ia-ui'],
  'src/core/referencia.js': ['validar'],
  'tools/gen-referencia.mjs': ['validar'],
  'tools/gen-ejemplo-respira.mjs': ['validar'],
  'src/core/guiaia.js': ['plan-ia', 'plan-ia-ui', 'historias'],
  'src/core/molde.js': ['plan-ia', 'plan-ia-ui', 'validar'], // listas del plan 2 (fase C)
  'src/core/plan2.js': ['plan-ia', 'plan-ia-ui', 'validar', 'historias'],
  'src/core/guiaia-ejemplos.js': ['plan-ia', 'plan-ia-ui'],
  'src/ui/plania.js': ['plan-ia-ui'],
  // páginas en masa (plantilla + hoja CSV → ZIP)
  'src/core/masa.js': ['masa', 'masa-ui'],
  'src/ui/masa.js': ['masa-ui', 'i18n'],
  // ---- Plantillas: galería (Página nueva / Plantillas…), Mis plantillas y Mis secciones ----
  'src/core/plantillas.js': ['plantillas', 'plantillas-ui'],
  'src/ui/galeria.js': ['plantillas-ui', 'demo-inicial', 'i18n'],
  'src/plantillas/': ['plantillas', 'plantillas-ui'],       // las de fábrica (.json) y su paquete (plantillas-data.js, GENERADO)
  'tools/gen-plantillas.mjs': ['plantillas'],
  'tests/plantillas.mjs': ['plantillas'],
  'tests/plantillas-ui.mjs': ['plantillas-ui'],

  // ---- Iconos ----
  'src/core/icono.js': ['iconos', 'ronda7'],
  'src/blocks/iconos-data.js': ['iconos', 'tema'],
  'src/blocks/elements.js': ['elementos-sueltos', 'i18n-ui', 'tareas-basicas', 'iconos', 'tema', 'plan-ia'],

  // ---- Bloques y tema ----
  // tema.js lo usan todos los bloques: además de `tema` se rozan los tests que miran valores de bloques (inspector, fondo).
  'src/blocks/tema.js': ['tema', 'controles', 'inspector', 'fondo', 'plan-ia', 'validar'],
  // letras propias (Instrument Serif): el export las incrusta solo si se usan (tema), y el editor las instala al arrancar
  'src/fuentes/': ['tema', 'editor-file'],
  'src/blocks/': ['tema', 'plan-ia', 'plan-ia-ui', 'ronda7'], // cualquier otro bloque (hero, services, gallery, index.js, util.js...)

  // ---- Animaciones (CSS exportado, validación y su panel) ----
  'src/animations/hover.js': ['recomendados', 'lienzo-quieto', 'hover-texto-fijo', 'hover-crece', 'export-igual-vista', 'sombra-reposo', 'hover', 'hover-texto', 'hover-borde', 'hover-nuevos', 'selenium', 'ronda7', 'validar'],
  'src/animations/focus.js': ['lienzo-quieto', 'sombra-reposo', 'hover', 'hover-texto', 'hover-borde', 'hover-nuevos', 'selenium', 'ronda7', 'validar'],
  'src/animations/parallax.js': ['parallax-nativo', 'parallax-recorte', 'selenium', 'ronda7', 'validar'],
  'src/animations/scrollmotor.js': ['parallax-nativo', 'selenium', 'ronda7', 'validar'],
  'src/animations/index.js': ['arrastrar', 'lienzo-quieto', 'hover-texto-fijo', 'parallax-nativo', 'hover', 'selenium', 'ronda7', 'fuga-estilos', 'validar'],
  'src/animations/base.js': ['entrada-lado', 'cascada-tope', 'inspector-inventario', 'modo-esencial', 'hover-texto-fijo', 'hover-crece', 'texto-capas', 'sombra-reposo', 'hover', 'hover-texto', 'hover-borde', 'hover-nuevos', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'],
  'src/animations/scene.js': ['escena-paso', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'], // el inspector usa pasosEscena
  'src/animations/scenestep.js': ['escena-paso', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'demo-inicial', 'validar'],
  'src/animations/variants.js': ['lienzo-quieto', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'],
  'src/animations/mazo.js': ['mazo', 'inspector-inventario', 'validar'],
  'src/animations/filtro.js': ['filtro', 'inspector-inventario', 'validar'],
  'src/animations/viaje.js': ['filtro', 'validar'],
  'src/animations/acordeon.js': ['acordeon', 'inspector-inventario', 'validar'],
  'src/animations/pestanas.js': ['pestanas', 'inspector-inventario', 'validar'],
  // historias al hacer scroll (2026-12-04): se apilan, foto fija y se destapa
  'src/animations/historia.js': ['historias', 'inspector-inventario', 'plan-ia', 'validar', 'xss-import'],
  'src/animations/scrollsuave.js': ['historias', 'lienzo-vw', 'selenium', 'ronda7', 'vistaprevia', 'validar'],
  'src/blocks/scene.js': ['historias', 'escena-paso', 'tema', 'plan-ia', 'plan-ia-ui', 'validar', 'ronda7', 'demo-inicial'],
  'tests/historias.mjs': ['historias'],
  'src/animations/tresd.js': ['tresd', 'inspector-inventario', 'validar'],
  'src/animations/carrusel.js': ['mazo', 'carrusel', 'inspector-inventario', 'export-igual-vista', 'validar'],
  'src/animations/arrastre.js': ['mazo', 'arrastrar', 'validar'],
  'src/animations/drag.js': ['arrastrar', 'inspector-inventario', 'xss-import', 'copiar-efectos', 'validar'],
  'src/animations/appear.js': ['entrada-lado', 'inspector-inventario', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'],
  'src/animations/stagger.js': ['entrada-lado', 'recetas', 'cascada-tope', 'inspector-inventario', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'],
  'src/animations/tren.js': ['entrada-lado', 'recetas', 'validar'],
  'src/animations/recetas.js': ['recetas'],
  'src/animations/press.js': ['lienzo-quieto', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'],
  'src/animations/': ['selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'],

  // ---- Tests (cada archivo de tests/ corre su propio test; ver también `testDeArchivo` en test-cambios.mjs) ----
  'tests/generar.mjs': ['selenium', 'firefox'],
  'tests/setup.js': ['selenium', 'firefox'],
  'tests/playwright.config.js': ['firefox'],
  'tests/golden/': ['ronda7', 'selenium'],

  // ---- Herramientas ----
  'tools/lib-tests.mjs': TODOS,       // el runner compartido: si se rompe, se rompe todo
  'tools/test-todo.mjs': TODOS,
  'tools/test-firefox.mjs': ['firefox'],
  'tools/gen-guia-ia.mjs': ['plan-ia'],
  'tools/inventario-inspector.mjs': ['inspector-inventario'],
  'tools/capturas-inspector.mjs': NINGUNO,
  'tools/capturas-rediseno.mjs': NINGUNO, // capturas del editor para comparar la interfaz (docs/rediseno-interfaz/)
  'tools/capturas-readme.mjs': NINGUNO,   // genera docs/assets/*.jpg para el README (necesita npm run build)
  'tools/gen-gif-readme.mjs': NINGUNO,   // genera docs/assets/demo.gif (el GIF del README; necesita ffmpeg)
  'tools/gen-home-media.mjs': NINGUNO,   // vídeos de la home (public/home/*.mp4) y la página del café exportada (public/home/barva.html)
  'tools/gen-home-capturas.mjs': NINGUNO, // capturas del editor para la home (public/home/*.jpg; necesita el build de la demo)
  'tools/gen-og.mjs': NINGUNO,           // genera public/og.jpg (vista previa al compartir la demo; necesita el build de la demo)
  'public/': NINGUNO,                    // archivos que Vite copia tal cual a dist/ (hoy solo og.jpg)
  'tools/banco-texto.html': NINGUNO,      // banco de comparación a ojo, no lo usa el editor ni ningún test
  'tools/gen-demo-parallax.mjs': NINGUNO,
  'tools/gen-demo-estilo.mjs': ['tema'],
  'tools/gen-demo-estrella.mjs': ['demo-inicial'],   // genera docs/demo-estrella.json (la landing vieja «Órbita»: hoy página de prueba de varios tests)
  'docs/demo-estrella.json': ['demo-inicial'],
  'tools/gen-demo-cafe.mjs': ['demo-inicial', 'validar', 'plantillas'], // después: npm run gen:plantillas (la cafetería es una de fábrica)   // genera docs/demo-cafe.json (la landing que carga la demo web)
  'docs/demo-cafe.json': ['demo-inicial', 'validar', 'plantillas'],
  'docs/demo-cafe.en.json': ['demo-inicial', 'validar', 'i18n', 'plantillas'],   // la misma landing en inglés (la carga la demo con el editor en inglés)
  'src/core/demo.js': ['demo-inicial', 'editor-file'],
  'tools/gen-lenis.mjs': ['selenium'],
  'tools/gen-fuentes.mjs': ['tema'],
  'tools/renombrar-build.mjs': ['editor-file'],
  'tools/test-cambios.mjs': NINGUNO,  // este runner y su mapa no tienen test propio: se prueban a mano con --archivos
  'tools/mapa-tests.mjs': NINGUNO,

  // ---- Fuera del editor: no afectan a sus tests ----
  'cli/': NINGUNO,           // la CLI tiene sus propias pruebas: cd cli && npm test (el editor no importa nada de cli/)
  '.github/': NINGUNO,       // plantillas de issues y PR
  '.gitignore': NINGUNO,
  'LICENSE': NINGUNO,
  'vercel.json': NINGUNO,    // solo configura el despliegue de la demo (webedithor.m3nt41.com); no cambia el editor

  // ---- Datos generados que algún test lee ----
  'docs/guia-ia.md': ['plan-ia', 'plan-ia-ui'],
  'docs/plan-ejemplo.json': ['plan-ia', 'plan-ia-ui'],
};

// Solo documentación: no corre nada. (Cualquier .md, la carpeta docs/ salvo lo de MAPA, y los .md dentro de src/.)
export const esSoloDocs = (ruta) => /\.md$/i.test(ruta) || ruta.startsWith('docs/');

// Archivos de config/raíz que afectan a todo (package.json, vite.config.js, index.html, lockfile...): suite completa.
// (No hace falta listarlos: lo que no es src/, tests/, tools/ ni docs se trata como compartido.)
