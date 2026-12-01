# PROGRESS

Estado al día y nada más. El **detalle de todo lo hecho** (etapas 1 a 7 y mini-etapas hasta el 2026-11-29: cómo se hizo, cómo se verificó, límites) está en `docs/historial.md`: **solo se lee si hace falta**. Reparto de etapas en `CLAUDE.md`; lista oficial de funciones en `FEATURES.md` (no se toca).

## Estado actual
- **Etapas 1 a 7 hechas.** Siguiente: Etapa 8 (ver abajo).
- **Publicado (2026-11-29):** `main` en GitHub (`m3nt41/webedithor`, público, MIT), demo web en webedithor.m3nt41.com (Vercel despliega desde `main` con `npm run build:demo`) y CLI `webedithor@0.6.0` en npm, verificada bajándola.
- **Suite (2026-12-01):** 60 ok, 0 fallidos, 1 omitido (firefox/Playwright, entorno).

- **2026-12-01, Celda de la cuadrícula y pequeños (commit local, SIN push):** `core/celda.js` + `ui/celda.js`: los hijos de una cuadrícula eligen celda en un cuadrito (clic o arrastrar) y los 9 puntos dentro de ella (Estirar = lo normal). Borde por lado (los 4 = `border`), Mayúsculas, Color de la letra en secciones y contenedores, Proporción en contenedores. Candela ya no lleva `gridArea` a mano. Test `celda` (29). Sin panel todavía: filas de la cuadrícula (gridTemplateRows), flexGrow, letras huecas sueltas (salen del bloque Marquesina).
- **2026-12-01, Superponer (commit local, SIN push):** Disposición › Superpuestos en secciones y contenedores (clave propia `apilar` si/no, `core/apilar.js`: grid de una celda, sin absolutas). En los hijos, Mover pasa a 9 puntos (alignSelf/justifySelf) + Al frente / Al fondo (orden del árbol). Móvil aparte. No en marquesina, escena ni barra con menú móvil. Candela ya lo usa. Test `apilar` (34). Siguen: Carrusel y Mazo.
- **2026-12-01, landing Candela y vw en el lienzo (commit local, SIN push):** docs/landing-candela.json (se abre en el editor) y .html, generadas con tools/gen-landing-candela.mjs: portada por capas en una celda de grid, escena a pantalla completa, taco arrastrable, marquesinas, estados. Al hacerla salió que en el lienzo vw medía la ventana entera: ahora se mide sobre el lienzo (vwDeLienzo en renderer.js, --lw en preview.js; lo guardado y el export no cambian). Test lienzo-vw (11).
- **2026-12-01, Etapa 8 tanda 1, Arrastrar (commit local, SIN push):** `animations/drag.js` (Libre / Imán, Rebote, Resbala, Hasta dónde, Con el dedo) + motor propio `animations/arrastre.js` (7 KB sin comprimir; Motion pesaba 33 KB comprimido y su rebote atraviesa el borde, así que no se usa). Mueve con `translate` inline; no se exporta en nodos con parallax, ligado, paso de escena o estados con X/Y (aviso en el panel). Solo en export y Vista previa. Demo `docs/demo-arrastrar.html` (`tools/gen-demo-arrastrar.mjs`). Lo soltado queda encima (z-index 2 a 40) para poder volver a cogerlo. Test `arrastrar` (41). m3nt41 aprobó a ojo los 5 de la prueba; siguen: tanda 2 Carrusel, tanda 3 Mazo.
- **2026-12-01, Intensidad del Tinte (pusheado; 16 % aprobado por m3nt41 por ahora):** Automática (8 % con texto oscuro, 16 % con texto claro) / Suave 8 / Media 16 / Fuerte 24. Los botones oscuros con Tinte ya guardados pasan a 16 %. Comparador `docs/comparar-tinte.html` (`tools/gen-comparar-tinte.mjs`). Tests afectados en verde; suite completa no repetida.
- **2026-12-01, mando Mover (pusheado):** `src/ui/mover.js`, en Estilo de títulos, textos, botones, imágenes e iconos. En columna: flechas a los lados = izquierda/centro/derecha con márgenes `auto`; arriba/abajo = margin-top (mínimo 0). En fila: a los lados cambia de sitio con el vecino (también en móvil: el orden es del árbol) y arriba/abajo = align-self. Volver = como estaba antes de moverlo en esa sesión. Sin posiciones libres. Test `mover` (74, mide lienzo y export).
- **2026-12-01, cruceta de espacio interior (pusheado):** `src/ui/cruceta.js` en Estilo › Medidas (secciones y contenedores) y en "a mano" de los botones: arrastrar, clic o teclear cada lado; el centro elige Todos / Opuestos / Cada uno. El texto CSS sigue en "a mano". En imágenes, títulos y textos va en "a mano" (tienen Mover); con ancho 100 % el margen lateral se descuenta solo (`calc(100% - Npx)`, también con los tiradores) para no salirse de la pantalla. Test `cruceta` (33).
- **2026-12-01, elementos sueltos (pusheado):** el botón nace con `width: fit-content` (se estiraba de lado a lado) y la imagen con `maxWidth: 700px`; título, texto y contenedor siguen a todo el ancho a propósito (si no, Alinear texto no hace nada). Test `elementos-sueltos` (10).
- **2026-11-30, animaciones reescritas (pusheado):** causa del "se ve raro" en Firefox encontrada y medida con GPU (`docs/diagnostico-nitidez-firefox.md`). Hover/presionar/enfocar escalan una capa `::before` (`capa.js`, `estados.js`); Elevar/Hundir siguen con transform (con `top` temblaba); entradas con movimiento corto + fundido. Hover nuevo **Tinte** (sugerido en botones con caja; idea de m3nt41: Material 3). m3nt41 autorizó saltarse reglas previas: **las páginas guardadas cambian de aspecto al animarse** (Texto fijo pasa a Automático; el `no` guardado era el valor de fábrica). La CLI publicada 0.6.0 no lo lleva. Comparador: `docs/comparar-animaciones.html`. **Ronda 2 (commit aparte):** hover dentro de `@media (hover:hover)`, Tinte al 8 %, botón "Recomendados" (`recomendados.js`, test `recomendados`) e investigación con decisiones abiertas en `docs/practicas-animacion.md`. **Nada confirmado a ojo todavía.**
- **2026-11-29: CLI `webedithor@0.6.0` publicada en npm** (lienzo quieto, arreglos cortos y `audit` de fondos) y verificada bajándola en carpeta limpia: `create`, `audit` (avisa de fondos), `export` idéntico al del repo, `publish` y `dev` con el editor idéntico a `dist/editor.html`; `shasum` igual al del paquete probado.
- **2026-11-29, arreglos cortos de la auditoría (pusheado):** deshacer un borrado re-selecciona (`selDe`, `store.js`) · Exportar y Guardar usan el título sin tildes (`orbita-….html`) · hamburguesa en cualquier sección que parezca barra (`pareceBarra`) · aviso al quitar una animación desde móvil y en un "Paso de escena" sin escena · el lienzo no hereda color ni letra del editor · Esc o clic en el margen deselecciona · textos cortados · `audit` de la CLI mira fondos. Test `arreglos-auditoria` (35) y CLI 11 ok.
- **2026-11-29 (pusheado):** lienzo quieto, el scroll ya no salta al editar (las `<img>` cargadas se conservan al redibujar, `preview.js`) y anclas sin repetir. Test `lienzo-quieto` (23 comprobaciones; se pone rojo quitando cada cambio por separado).

**Qué hay hecho además de las etapas** (una línea cada cosa; detalle en `docs/historial.md`)
- **Interfaz rediseñada (2026-11-29):** barra con menú Archivo; panel izquierdo Añadir (miniaturas) / Capas (distintivos de fijo, escena y animado); inspector con ruta de padres, "Activo aquí", buscador y pestañas Contenido / Estilo / Animación / Todo; editor de pasos en la propia escena; guía sin selección. Antes/después en `docs/rediseno-interfaz/`. Test `tareas-basicas`.
- **Contenido y bloques:** tema único de bloques, iconos (41), marquesina (6 variantes), menú hamburguesa, imagen de fondo, botones (aspecto/forma/tamaño), sombra en reposo, 10 bloques y 41 variantes, landing de muestra "Órbita".
- **Movimiento:** hovers nuevos (subrayado, color, fondo suave, relleno, fondo que crece, texto fijo), texto por letras/palabras sin redibujado, parallax nativo en CSS, escenas en secuencia (el paso que sale termina antes de que entre el siguiente), copiar y pegar efectos, scroll suave opcional (Lenis).
- **Herramientas:** tiradores de espaciado (tecla T), Vista previa con el export real, IA camino 1 (copiar guía / pegar plan), SEO de la página, editor en español e inglés, imágenes subidas reducidas (aviso 1 MB, tope 3,5 MB), saneado del .json ajeno (XSS), aviso de dos pestañas y copia de un guardado dañado, aviso "solo en computadora".

**Ya no existe / ya no se usa** (por si aparece en documentos viejos): acordeones y niveles Esencial/Estilo/Avanzado o Movimiento en el inspector · etiqueta "en uso" · clave `editor-landings:niveles` · pestañas Bloques/Elem. · botones Nuevo/Abrir/Guardar sueltos en la barra · "▶ Reproducir" · "Posición → Pegado" (ahora "Fijo al hacer scroll") · etiquetas `sec/div/p` en Capas. `docs/auditoria-inspector.md`, `docs/auditoria-ux-inspector.md`, `docs/propuestas-inspector/` y `docs/capturas-inspector/` describen el inspector viejo: solo referencia. `motion` está en `package.json` sin usar (para la Etapa 8).

**Cómo se usa el editor**
- `npm run build` genera `dist/editor.html` (un solo archivo, ~331 KB). Se abre con doble clic (o `abrir-editor.bat`) en Firefox/Chrome, sin `npm run dev`. La demo en local: `npm run dev -- --mode demo`.
- **localStorage es por dirección**: el editor por `file://` y el de `http://localhost:5173` no comparten páginas. Para pasar de uno a otro: Archivo › Guardar JSON y Abrir JSON.

## Próxima etapa
**Etapa 8 — Movimiento avanzado**: layout animations, drag con límites y rebote, inercia, 3D transforms. Después, **Etapa 9 — Extras**: cursor personalizado y page transitions. Una etapa a la vez; al terminar: revisar bugs, actualizar este archivo, commit y detenerse.

## Pendientes
**Decisión abierta**
- `!important` en los estados (variants): aplicar o no la alternativa (a) (estados cargar/entrar como transición con clase en vez de `@keyframes … forwards`; quitaría el `!important` y el "entra de golpe", pero cambia el export). Análisis en `docs/historial.md`, Etapa 6.

**Fallos por arreglar** (auditoría propia del 2026-11-29, medida: `docs/auditoria-2026-11-29.md`; sustituye a la lista de Antigravity, que ya no es referencia). Orden propuesto:
HECHOS (2026-11-29): F1, F3, F6, F7, F8, F9, F10, F11, F12, M2 y M5. F2 no se toca (m3nt41 lo ve lógico). Quedan:
1. **Teclado:** F4 Capas no se alcanza con Tab · F5 las listas pierden el foco al elegir con flechas.
2. **M1** zoom del lienzo para ver un escritorio de verdad (función nueva, por decidir).
3. Menores: M3 renombrar con doble clic en Capas · M4 un título vacío mide 0 px · M6 no pregunta al cerrar si el guardado falló · M7 cambiar de idioma vacía Deshacer · M8 el buscador no orienta si la función no existe.

**Funciones apuntadas**
- **Escenas:** botones Añadir/Quitar paso, texto que se revela, zoom de imagen, fondo que cambia entre pasos, contador de pasos; que el plan de la IA ajuste duración y transición. Ver cada paso dentro del editor.
- **Ocultar en móvil / escritorio.** **Hover para todos los hijos** de una vez. **Contador animado** para cifras.
- **Inspector:** deslizador + número + unidad para separación, letra, redondeo y opacidad; presets de ancho/alto.
- **Ideas sueltas:** barrita flotante (↑ ↓ duplicar borrar) en el lienzo · abrir enlace en pestaña nueva · inicio rápido con plantilla en página vacía · copiar el HTML y elegir el nombre del archivo.
- **Plantillas** con mejor arte (hoy cajas grises). **Marquesina en la guía IA** (hoy `excluidoIA: true`; tope de la guía 17 900 caracteres).
- **Tutorial / manual (es + en)**: forma por decidir (docs por tarea, tour en el editor, o GIFs).
- **IA dentro del editor**: camino 2 (clave propia) y 3 (público con servidor). **Playground público** (marca de agua, subdominio, `noindex`).
- **CLI:** guardar desde el editor directo en la carpeta; plantillas con contenido real; el detalle de un `page.json` inválido sale en español.
- **Docs:** regenerar el GIF del README cuando m3nt41 apruebe a ojo las escenas en secuencia; capturas del README en inglés; idea sin decidir: issue para más idiomas.

**Baja prioridad**
- Marquesina: las letras tiemblan un poco en el Firefox de m3nt41 a 125 % (también la clásica en CSS puro). Scroll suave se siente raro (también la demo oficial de Lenis); apagado por defecto.

## Pendiente de probar a ojo (m3nt41)
Los tests ya miden estados finales en Firefox real; esto es lo que pide ojos o tu equipo:
- **Prueba suelta de arrastrar con Motion** (`docs/prueba-arrastrar.html`, se genera con `tools/gen-prueba-arrastrar.mjs`; no toca el editor): decidir si entra en la Etapa 8. El rebote de Motion atraviesa el borde (unos 200 px con un lanzamiento fuerte), así que el choque con la pared es propio; Motion 14.13 aporta arrastre y resbalón (33 KB).
- **Superponer:** que los 9 puntos y las capas se entiendan a la primera.
- **Arrastrar:** `docs/demo-arrastrar.html`: que se sienta como la prueba aprobada; en un teléfono real (dedo) y en Chrome.
- **Mando Mover:** que las flechas hagan lo que esperas en columna, fila y móvil, y que los avisos se entiendan.
- **Cruceta de espacio interior:** que se agarre bien, que el ritmo del arrastre (2 px de ratón = 1 px) sea cómodo y que se entienda el centro.
- **Animaciones nuevas:** las 10 filas de `docs/comparar-animaciones.html` aprobadas por m3nt41 (2026-12-01). Falta: Chrome y el botón "Recomendados" (Tinte) en la Vista previa.
- **Interfaz nueva:** usarla un rato: ¿encuentras todo a la primera?, ¿estorba "Activo aquí" con muchos efectos?, zoom 125 %, media pantalla, Chrome.
- **Escenas en secuencia:** ¿se ve bien el hueco entre pasos con la rueda?
- **Movimiento:** ritmo de "Por letras" con un párrafo largo; parallax (`docs/demo-parallax.html`); marquesina; hover Relleno (0,25 s), Elevar/Resplandor en enlaces de solo texto, Agrandar a 125 %.
- **Tiradores y sombra:** que se agarren bien y se lean en claro y oscuro; presets de sombra y Contorno en texto.
- **Subir imagen:** un logo PNG transparente y una foto grande.
- **Inglés del editor.** **Teléfono real:** aviso "solo en computadora" y una landing exportada con `100svh`.
- `tools/banco-texto.html`: anotar qué variante de letras y de botón se ve mejor.

## Limitaciones conocidas (no son bugs de la lista)
- **Sombra en reposo:** (1) los *estados* (variants) que escriben `filter` (desenfoque, brillo) reemplazan el drop-shadow de reposo de iconos/imágenes mientras están activos (solo hover/focus/press Aclarar/Oscurecer lo conservan). (2) El Contorno en texto/icono/imagen usa 8 copias, así que el hover Elevar/Resplandor (1 capa) cambia de golpe en vez de interpolar. (3) Una foto opaca (JPG) sin caja recibe la sombra como rectángulo. (4) Una sombra con varias capas o `inset` escrita a mano en el JSON se respeta pero el inspector solo la muestra como "otra" (no la edita).
- Imágenes subidas son data URL: pueden inflar el `.html` y el JSON.
- Arrastrar capas: no se puede arrastrar desde el lienzo ni desde Añadir.
- Variants: hover/press/focus sobre una propiedad que mantiene un estado "al cargar/entrar" entra de golpe; un estado interactivo siempre gana a uno de cargar/entrar; hover/press/focus viejos + un estado que cambia lo mismo → gana el estado; estado por clic en algo que no es botón no se activa con teclado; "Color de fondo" usa `background-color` (no se ve sobre degradado/imagen); el `!important` hace que "Ver" y los overrides móviles pierdan contra el estado activo.
- Parallax: con soporte de `animation-timeline` lo hace el navegador (CSS, sin JS); el motor solo mueve el ligado y las escenas, y el parallax si el nodo tiene Al aparecer/estado de entrada/cascada del padre. Parallax/ligado: no combinar con "Al aparecer" sobre la misma propiedad; el preview no tiene `overflow:hidden` (una imagen con parallax se sale de su marco); un elemento sticky mide su sitio normal para el progreso.
- Escenas: los hijos invisibles siguen recibiendo clics; la opacidad propia de un hijo de escena se ignora; en móvil la traducción de alineación usa estilos de escritorio y las reglas de dirección/separación/columnas no valen; no combinar parallax/ligado en la sección de una escena ni estados cargar/entrar con escenas.
- Texto por línea (medida) con "al cargar": el re-medido puede dar un salto pequeño si las fuentes cargan tarde. Spring: no se interrumpe con continuidad de velocidad (haría falta Motion). Se pide navegador de 2023+ (`translate`/`scale` individuales, `linear()`); `contenteditable="plaintext-only"` pide Firefox 136+ (hay fallback).
- Scroll suave: la rueda sobre un iframe no se intercepta; Lenis también suaviza el trackpad.
- Marquesina: **los botones o enlaces dentro de las copias repetidas no se pueden pulsar** (las copias son `inert`, para lectores de pantalla y teclado); solo funciona el de la primera tira. Sin medir con JS no se sabe si una tira corta cubre una pantalla muy ancha: por eso existe "Repetición" (2–6).
- Las mediciones en el panel de pruebas dan 0 si la ventana está oculta (no es un bug del editor). `npm run dev` usa el puerto 5173 (si está ocupado, Vite elige otro).
- Páginas guardadas antes de la Etapa 5.5 no tienen anclas (se ponen a mano).

## Decisiones vigentes
- **El lienzo del editor está quieto (m3nt41, 2026-11-29):** ni hover, presionar, enfocar, estados, transiciones, ni sticky pegado; todo el movimiento se ve solo en la Vista previa y en el export. Única excepción: "Ver este estado" (foto fija que se pide). `cssPagina` sin `scroll` solo emite la sombra en reposo; `renderNode` convierte `sticky` en `relative` solo en el editor. Lo vigila `lienzo-quieto`.
- **Anclas:** al duplicar o añadir un bloque, el ancla repetida pasa a `-2`, `-3`… (`anclasUnicas`, `tree.js`). Las páginas ya guardadas con anclas repetidas no se tocan.
- **Motion vs CSS puro (m3nt41): opción (a)**: CSS puro donde se pueda; script propio mínimo o Motion solo en lo que obliga (drag con rebote, inercia, layout animations). `motion` está instalado pero sin usar. Un script solo viaja en el export si la página lo usa y m3nt41 lo aprobó.
- **Scroll suave**: Lenis (dependencia aprobada), aislado en `animations/scrollsuave.js`, opcional por página y apagado por defecto; solo escritorio con mouse.
- **Dependencias (m3nt41)**: no ser estricto con CSS puro ni con "sin dependencias" si una librería resuelve mejor el problema; lo importante es que quede bien. Se puede añadir una librería si es la mejor solución, solo viaja en el `.html` exportado si la página la usa, y se avisa qué se añade y por qué.
- Valores CSS del panel como texto libre; fuentes solo del sistema (el export no depende de internet); **el preview del editor es un `div` (no iframe); la Vista previa (botón 👁) sí es un iframe con el HTML exportado**; breakpoint móvil del export 768 px y preview móvil de 390 px.
- En vista móvil todo cambio del panel se guarda solo en `styles.mobile`; vacío = borra el override y vuelve al valor de escritorio (para volver a un valor "normal" en móvil hay que elegir el valor explícito, ver abajo).
- El historial de undo, la selección y la vista no se guardan (la página sí: localStorage `editor-landings:pagina` + `.json`).
- Anclas: válidas = empiezan con letra y solo letras sin tildes/ñ, números y guiones; el export añade `[id]{scroll-margin-top:90px}` solo si hay una sección pegada arriba con `top`.
- **Fijo al hacer scroll (sticky):** ponerlo escribe también `top:'0'` y `zIndex:'50'` si están vacíos, y quitarlo borra solo lo que puso (`setPosicion`, un paso de Undo). El navbar nace normal. En móvil hay "Igual que escritorio", "No" (`static` explícito) y "Sí".
- **Selects con opción vacía en móvil**: solo los que tienen `vacioMovil` en `fields.js` (Fijo→static, Disposición→block, Recortar→visible, Tipo de letra→inherit, Ajuste de la foto→fill) muestran "Igual que escritorio" + el valor explícito. Los demás (grosor, alineación, dirección, envolver, justificar, alinear) ya tienen todos sus valores como opciones reales, así que no lo necesitan.
- Anclas: el export pone `[id]{scroll-margin-top:90px}` solo en las vistas donde de verdad hay un navbar pegado (global si lo está en ambas; dentro de `@media (min-width:769px)` si solo en escritorio; dentro del `@media` móvil si solo en móvil). El offset de escenas (`scrollmotor.js`) solo cuenta navbars cuyo `position` calculado sea `sticky` en ese momento.
- `prefers-reduced-motion`: apaga animaciones de entrada y transiciones; parallax/ligado/escenas quedan en reposo y visibles; sticky (CSS puro) no se apaga; scroll suave no corre. Sin JS (`<noscript>`) todo se ve quieto.
- "Al aparecer" por defecto es por scroll; "al cargar" va sin script. Estados interactivos con `!important` (ver decisión abierta).
- Todo lo marcado `[x]` en `FEATURES.md` es cierto; no se recorta ni cambia esa lista sin preguntar.

## Tests
- **Suite completa: `npm run test:todo`** (build una sola vez; la lista y el orden están en `SUITE`, `tools/lib-tests.mjs`; unos 24 min). Solo al cerrar una etapa grande o si se toca algo compartido (`tree.js`, `store.js`, `renderer.js`, `exporter.js`, `app.css`, `package.json`, `tools/lib-tests.mjs`).
- **Mini-etapas: `npm run test:cambios`**: elige los tests según `git diff HEAD` + archivos nuevos y el mapa de `tools/mapa-tests.mjs`, e imprime primero qué eligió y por qué. Solo documentación → no corre nada; archivo de `src/` fuera del mapa → suite completa. `node tools/test-cambios.mjs --ver` muestra el criterio sin correr; `--archivos=a,b` simula una lista.
- **Cómo añadir al mapa**: un test nuevo va a `SUITE` en `tools/lib-tests.mjs` (lo toman los dos runners) y a las líneas de `MAPA` que lo afecten; un archivo nuevo de `src/` necesita su línea en `MAPA` de `tools/mapa-tests.mjs`: `"src/ui/fields.js": ["controles", "inspector"]` (archivo exacto) o `"src/blocks/": [...]` (carpeta, termina en `/`); gana la coincidencia más específica; `TODOS` = suite completa, `NINGUNO` = nada. Un nombre que no exista en `SUITE` da error. El mapa es a mano: si un archivo influye en un test que no está en su línea, `test:cambios` no lo verá.
- **Selenium (Firefox real, perfil temporal) es el navegador de pruebas**: `npm run test:selenium` (21 pruebas sobre el HTML exportado; ruta cambiable con `FIREFOX_BIN`) y los tests `tests/*.mjs` de Firefox real. Los que usan el editor compilado hacen su propio `npm run build`. `test:firefox` (Playwright) falla en este PC al lanzar Firefox (`spawn UNKNOWN`): sale como "omitido" (código 3), es del entorno; no reintentar ni depurar.
- Los scripts sueltos: `test:iconos`, `test:vistaprevia`, `test:persistencia`, `test:fondo`, `test:sidebar`, `test:tema`, `test:plan-ia`, `test:menu`, `test:inspector`, y `node tests/ronda7.mjs`, `node tests/hover.mjs`, `node tests/hover-texto.mjs`, `node tests/controles.mjs`, `node tests/marquesina.mjs` (Node puro).
