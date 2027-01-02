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
  'src/core/estilos-pagina.js': ['estilos-pagina'],
  'src/ui/estilos-pagina.js': ['estilos-pagina'],
  'tests/estilos-pagina.mjs': ['estilos-pagina'],
  // etapa C de versatilidad: botón flotante de WhatsApp, texto en círculo y reserva rápida
  'src/core/waflotante.js': ['funciones', 'etapa-c', 'xss-import', 'validar'],
  'src/core/curva.js': ['funciones', 'etapa-c', 'xss-import', 'fondo', 'validar'],
  'src/core/reserva.js': ['funciones', 'etapa-c', 'xss-import', 'validar', 'plan-ia'],
  'tests/etapa-c.mjs': ['etapa-c'],

  // ---- Traducción de la interfaz ----
  'src/i18n/': ['funciones', 'i18n', 'i18n-ui', 'inspector', 'inspector-inventario', 'plan-ia-ui'],
  'tools/png.mjs': ['sombra-reposo'],

  // ---- Menú hamburguesa del navbar ----
  'src/core/menumovil.js': ['funciones', 'menu-movil', 'menu-scroll'],
  'src/blocks/navbar.js': ['funciones', 'menu-movil', 'menu-scroll', 'tema', 'plan-ia', 'plan-ia-ui'],

  // ---- Marquesina (ticker) ----
  'src/core/entradas-html.js': ['editor-file'],
  'src/core/marquesina.js': ['funciones', 'marquesina', 'marquesina-ui'],
  'src/blocks/faq.js': ['funciones', 'acordeon', 'tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import'],
  'src/blocks/tabs.js': ['funciones', 'pestanas', 'tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import'],
  // bloques de la etapa B de versatilidad (2026-12-03): sin motor propio, se prueban como los demás bloques
  'src/blocks/aviso.js': ['funciones', 'tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import', 'sidebar'],
  'src/blocks/manifiesto.js': ['funciones', 'tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import', 'sidebar'],
  'src/blocks/carta.js': ['funciones', 'tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import', 'sidebar'],
  'src/blocks/producto.js': ['funciones', 'tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import', 'sidebar'],
  // el hero «reserva» lleva la reserva por WhatsApp: su mensaje de muestra lo comprueba etapa-c (se escapó el 2026-12-07)
  'src/blocks/hero.js': ['funciones', 'tema', 'plan-ia', 'plan-ia-ui', 'ronda7', 'etapa-c'],
  'src/blocks/locales.js': ['funciones', 'tema', 'plan-ia', 'plan-ia-ui', 'validar', 'xss-import', 'sidebar'],
  'src/blocks/marquesina.js': ['funciones', 'marquesina', 'marquesina-ui', 'tema', 'plan-ia', 'plan-ia-ui'],

  // ---- Inspector y controles visuales ----
  'src/ui/controles.js': ['controles', 'inspector'],
  'src/ui/fields.js': ['lienzo-quieto', 'controles', 'inspector', 'inspector-niveles', 'inspector-inventario', 'inspector-acordeon', 'inspector-page-plano', 'inspector-page-espaciado'],
  'src/ui/inspector.js': ['agrandar', 'contexto', 'reparto', 'este-bloque', 'bloque', 'historias', 'mover', 'cruceta', 'arreglos-auditoria', 'tareas-basicas', 'escena-paso', 'imagen-elemento', 'seo-pagina', 'controles', 'inspector', 'inspector-niveles', 'inspector-inventario', 'inspector-acordeon', 'inspector-page-plano', 'inspector-page-espaciado', 'estilos-pagina', 'marquesina-ui', 'rebote-inspector', 'sliders-arrastre', 'undo-sliders', 'copiar-efectos', 'panel-animacion'],
  'src/ui/tiradores.js': ['tiradores', 'tiradores-interruptor', 'rebote-inspector', 'lienzo-vw'],
  'src/ui/gestos-lienzo.js': ['tiradores', 'tiradores-interruptor', 'mover', 'cruceta', 'editor-file', 'lienzo-vw'],
  'src/styles/gestos-lienzo.css': ['tiradores', 'tiradores-interruptor', 'mover', 'lienzo-vw'],
  'src/ui/tiradores-pref.js': ['tiradores-interruptor'],
  // Modo Esencial / Completo: qué se ofrece en el inspector y en Archivo
  // Contexto del inspector (P1, 2026-12-04): qué grupos se ofrecen según lo que ES la pieza
  'src/core/contexto.js': ['agrandar', 'contexto', 'reparto', 'este-bloque', 'inspector-inventario', 'panel-animacion', 'inspector', 'tareas-basicas', 'menu-movil', 'historias'],
  'tests/contexto.mjs': ['contexto'],
  'tests/reparto.mjs': ['reparto'],
  'tests/este-bloque.mjs': ['este-bloque'],
  'tests/bloque.mjs': ['bloque'],
  'src/core/bloque.js': ['bloque', 'historias', 'este-bloque', 'plan-ia', 'validar'],
  'src/ui/recetas.js': ['recetas', 'panel-animacion', 'inspector'],
  'src/core/orden.js': ['recetas', 'panel-animacion', 'inspector', 'inspector-inventario', 'sombra-reposo', 'celda', 'tareas-basicas'],
  'tests/panel-animacion.mjs': ['panel-animacion'],
  'src/ui/efectos.js': ['copiar-efectos'],
  'src/animations/text.js': ['funciones', 'cascada-tope', 'texto-final-letras', 'texto-capas', 'export-igual-vista', 'selenium', 'ronda7', 'vistaprevia', 'validar'],
  'src/animations/copiar.js': ['funciones', 'copiar-efectos', 'hover-crece', 'hover-texto-fijo', 'validar'],
  'src/animations/capa.js': ['funciones', 'hover-texto-fijo', 'hover-crece', 'hover', 'xss-import', 'export-igual-vista', 'sombra-reposo', 'validar'],
  'src/animations/recomendados.js': ['funciones', 'recomendados', 'validar'],
  'src/animations/estados.js': ['funciones', 'recomendados', 'lienzo-quieto', 'hover-texto-fijo', 'hover-crece', 'hover', 'hover-texto', 'hover-borde', 'hover-nuevos', 'sombra-reposo', 'export-igual-vista', 'selenium', 'ronda7', 'validar'],
  'src/core/celda.js': ['funciones', 'celda'],
  'src/ui/celda.js': ['celda', 'inspector-inventario'],
  'src/core/apilar.js': ['funciones', 'apilar', 'xss-import', 'export-igual-vista'],
  'src/ui/mover.js': ['apilar', 'mover', 'inspector', 'inspector-inventario'],
  'src/ui/cruceta.js': ['mover', 'cruceta', 'inspector', 'inspector-niveles', 'tiradores'],
  'src/ui/espaciado.js': ['mover', 'tiradores', 'cruceta'],
  'src/core/lados.js': ['mover', 'tiradores', 'cruceta', 'marquesina', 'marquesina-ui'],
  'src/ui/imagen.js': ['fondo', 'imagen-elemento'],
  'src/ui/soltar.js': ['editor-file', 'imagen-elemento', 'fondo', 'sidebar', 'plantillas-ui', 'xss-import'],
  'src/styles/soltar.css': ['editor-file', 'imagen-elemento', 'fondo'],
  'src/ui/iconos.js': ['inspector', 'vistaprevia', 'sidebar', 'iconos'],
  'src/ui/toolbar.js': ['masa-ui', 'arreglos-auditoria', 'tareas-basicas', 'sidebar', 'demo-inicial', 'vistaprevia', 'persistencia', 'editor-file', 'tiradores-interruptor', 'undo-sliders', 'panel-animacion'],
  'src/ui/sidebar.js': ['arreglos-auditoria', 'tareas-basicas', 'sidebar', 'editor-file', 'fuga-estilos'],
  'src/ui/menu-insercion.js': ['sidebar', 'plantillas-ui', 'i18n'],
  'src/ui/guia-insercion.js': ['sidebar', 'plantillas-ui', 'lienzo-vw', 'i18n'],
  'src/ui/vistaprevia.js': ['vistaprevia', 'pestanas', 'xss-import'],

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
  'src/ui/plania.js': ['plan-ia-ui', 'recetas'],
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
  'src/core/icono.js': ['funciones', 'iconos', 'ronda7'],
  'src/blocks/iconos-data.js': ['funciones', 'iconos', 'tema'],
  'src/blocks/elements.js': ['funciones', 'elementos-sueltos', 'i18n-ui', 'tareas-basicas', 'iconos', 'tema', 'plan-ia'],

  // ---- Bloques y tema ----
  // tema.js lo usan todos los bloques: además de `tema` se rozan los tests que miran valores de bloques (inspector, fondo).
  'src/blocks/tema.js': ['funciones', 'tema', 'controles', 'inspector', 'fondo', 'plan-ia', 'validar'],
  // letras propias (Instrument Serif): el export las incrusta solo si se usan (tema), y el editor las instala al arrancar
  'src/fuentes/': ['funciones', 'tema', 'editor-file'],
  'src/blocks/': ['funciones', 'tema', 'plan-ia', 'plan-ia-ui', 'ronda7'], // cualquier otro bloque (hero, services, gallery, index.js, util.js...)

  // ---- Animaciones (CSS exportado, validación y su panel) ----
  'src/animations/hover.js': ['funciones', 'recomendados', 'lienzo-quieto', 'hover-texto-fijo', 'hover-crece', 'export-igual-vista', 'sombra-reposo', 'hover', 'hover-texto', 'hover-borde', 'hover-nuevos', 'selenium', 'ronda7', 'validar'],
  'src/animations/focus.js': ['funciones', 'lienzo-quieto', 'sombra-reposo', 'hover', 'hover-texto', 'hover-borde', 'hover-nuevos', 'selenium', 'ronda7', 'validar'],
  'src/animations/parallax.js': ['funciones', 'parallax-nativo', 'parallax-recorte', 'selenium', 'ronda7', 'validar'],
  'src/animations/scrollmotor.js': ['funciones', 'parallax-nativo', 'selenium', 'ronda7', 'validar'],
  'src/animations/index.js': ['agrandar', 'funciones', 'arrastrar', 'lienzo-quieto', 'hover-texto-fijo', 'parallax-nativo', 'hover', 'selenium', 'ronda7', 'fuga-estilos', 'validar'],
  'src/animations/base.js': ['funciones', 'entrada-lado', 'cascada-tope', 'inspector-inventario', 'panel-animacion', 'hover-texto-fijo', 'hover-crece', 'texto-capas', 'sombra-reposo', 'hover', 'hover-texto', 'hover-borde', 'hover-nuevos', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'],
  'src/animations/scene.js': ['funciones', 'escena-paso', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'], // el inspector usa pasosEscena
  'src/animations/scenestep.js': ['funciones', 'escena-paso', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'demo-inicial', 'validar'],
  'src/animations/variants.js': ['funciones', 'lienzo-quieto', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'],
  'src/animations/mazo.js': ['funciones', 'mazo', 'inspector-inventario', 'validar'],
  'src/animations/filtro.js': ['funciones', 'filtro', 'inspector-inventario', 'validar'],
  'src/animations/viaje.js': ['funciones', 'filtro', 'validar'],
  'src/animations/acordeon.js': ['funciones', 'acordeon', 'inspector-inventario', 'validar'],
  'src/animations/agrandar.js': ['agrandar', 'funciones', 'inspector-inventario', 'validar'],
  'src/animations/pestanas.js': ['funciones', 'pestanas', 'inspector-inventario', 'validar'],
  // historias al hacer scroll (2026-12-04): se apilan, foto fija y se destapa
  'src/animations/historia.js': ['funciones', 'historias', 'inspector-inventario', 'plan-ia', 'validar', 'xss-import'],
  'src/render/escala.js': ['lienzo-vw', 'tiradores', 'mover', 'cruceta', 'vistaprevia'],
  'src/ui/fila-lienzo.js': ['lienzo-vw', 'tiradores', 'mover'],
  'src/ui/seleccion-lienzo.js': ['lienzo-vw'],
  'src/ui/lienzo.js': ['lienzo-vw', 'tiradores', 'mover', 'vistaprevia'],
  'src/animations/scrollsuave.js': ['funciones', 'historias', 'lienzo-vw', 'selenium', 'ronda7', 'vistaprevia', 'validar'],
  'src/blocks/scene.js': ['funciones', 'historias', 'escena-paso', 'tema', 'plan-ia', 'plan-ia-ui', 'validar', 'ronda7', 'demo-inicial'],
  'tests/historias.mjs': ['historias'],
  'src/animations/tresd.js': ['funciones', 'tresd', 'inspector-inventario', 'validar'],
  'src/animations/carrusel.js': ['funciones', 'mazo', 'carrusel', 'inspector-inventario', 'export-igual-vista', 'validar'],
  'src/animations/arrastre.js': ['funciones', 'mazo', 'arrastrar', 'validar'],
  'src/animations/drag.js': ['funciones', 'arrastrar', 'inspector-inventario', 'xss-import', 'copiar-efectos', 'validar'],
  'src/animations/appear.js': ['funciones', 'entrada-lado', 'inspector-inventario', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'],
  'src/animations/stagger.js': ['funciones', 'entrada-lado', 'recetas', 'cascada-tope', 'inspector-inventario', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'],
  'src/animations/tren.js': ['funciones', 'entrada-lado', 'recetas', 'validar'],
  'src/animations/recetas.js': ['funciones', 'recetas', 'panel-animacion'],
  'src/animations/press.js': ['funciones', 'lienzo-quieto', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'],
  'src/animations/': ['funciones', 'selenium', 'ronda7', 'inspector', 'vistaprevia', 'validar'],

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
  'tools/gen-funciones.mjs': ['funciones'],   // catálogo de funciones (public/funciones)
  'tools/funciones-demos.mjs': ['funciones'],
  'tools/funciones-fichas.mjs': ['funciones'],
  'tools/funciones-aspectos.mjs': ['funciones'],
  'tools/funciones-components.mjs': ['funciones'],
  'tools/funciones-inline.mjs': ['funciones'],
  'tools/funciones-instructions.mjs': ['funciones'],
  'tools/funciones-en.mjs': ['funciones'],
  'tools/funciones-editor.mjs': ['funciones'],
  'public/features/': ['funciones'],
  'public/funciones/': ['funciones'],
  'vercel.json': ['funciones'], // rutas públicas del catálogo

  // ---- Datos generados que algún test lee ----
  'docs/guia-ia.md': ['plan-ia', 'plan-ia-ui'],
  'docs/plan-ejemplo.json': ['plan-ia', 'plan-ia-ui'],
};

// Solo documentación: no corre nada. (Cualquier .md, la carpeta docs/ salvo lo de MAPA, y los .md dentro de src/.)
export const esSoloDocs = (ruta) => /\.md$/i.test(ruta) || ruta.startsWith('docs/');

// Archivos de config/raíz que afectan a todo (package.json, vite.config.js, index.html, lockfile...): suite completa.
// (No hace falta listarlos: lo que no es src/, tests/, tools/ ni docs se trata como compartido.)
