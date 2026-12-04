# FEATURES — lista oficial de animaciones

Esta es la lista oficial de lo que el editor debe poder hacer (estilo Framer). **No se recorta ni se cambia sin preguntar a m3nt41.**
`[x]` = hecho · `[ ]` = pendiente · `→ Etapa N` = dónde está planificado (ver `CLAUDE.md`).
Motion vs CSS puro: m3nt41 ya decidió la opción (a), CSS puro donde se pueda y Motion solo en lo que obliga (análisis en `docs/historial.md`, sección "Decisión tomada").

## Appear
- [x] Fade (Etapa 4)
- [x] Slide: subir, bajar, izquierda, derecha (Etapa 4)
- [x] Zoom (Etapa 4)
- [x] Blur / desenfoque (Etapa 4)
- [x] Rotación (rotar al entrar, con ángulo editable; también en texto por letra/palabra) (Etapa 6)
- [x] Al entrar en pantalla (Etapa 4)
- [x] Al cargar la página (selector "Se dispara" en Al aparecer y en Animación de texto; CSS puro, sin script) (Etapa 6)

## Scroll
- [x] Parallax (vertical u horizontal, recorrido en px; CSS nativo `animation-timeline: view()` sin script, con el motor JS mínimo solo como respaldo en navegadores sin soporte o si el nodo ya usa otra animación de entrada; un contenedor que recorta lo exporta como `overflow:clip` para no romperlo; no corre con "reducir movimiento") (Etapa 7)
- [x] Scroll-linked (opacidad, escala o giro ligados al progreso del scroll del elemento, con rango empieza/termina; mismo script mínimo) (Etapa 7)
- [x] Sticky (grupo "Posición" en cualquier elemento menos la página: pegar arriba y/o abajo con distancia y z-index; CSS puro, sin script; se pega mientras su contenedor siga a la vista) (Etapa 7)
- [x] Escenas por scroll (grupo "Escena por scroll" en una sección: 2–4 pasos, duración en pantallas de scroll; la sección se pega (sticky) y sus hijos directos, con "Paso de escena", aparecen/se van por pasos con fundido + subir/bajar/izquierda/derecha/zoom; hijos apilados con grid; usa el motor de scroll, solo viaja si se usa; bloque "Escena" con 2 variantes de 3 pasos) (Etapa 7)

## Hover / press / focus
- [x] Hover con transición: elevar, agrandar, encoger, inclinar, resplandor, aclarar (Etapa 4)
- [x] Hover para texto y botones sin caja, sin mover las letras: subrayado (dirección elegible: desde la izquierda por defecto, derecha, centro o de lado a lado; grosor 1–4 px y separación 0–8 px), color y fondo suave (CSS puro; mini-etapa 2026-11-15)
- [x] Hover "Relleno" para botones y texto con caja: modo Fundido (background-color) o Barrido (desde izquierda, derecha, arriba o abajo, recortado por el border-radius), con color de relleno y color de texto al pasar opcional (CSS puro; mini-etapa 2026-11-15)
- [x] Hover "Fondo que crece" para botones y texto (con o sin caja): un fondo de color crece detrás del texto (de escala .85 a 1.06 y de transparente a opaco) mientras el texto y la caja no cambian de tamaño; color de relleno y color del texto al pasar opcionales (CSS puro; técnica V6 del banco de comparación, mini-etapa 2026-11-16). "Agrandar" se queda como está, con un aviso en el inspector (en Firefox el texto puede verse raro al agrandarse)
- [x] Hover "Tinte" (sugerido en botones con caja): una capa del color del texto aparece bajo el texto, solo opacidad (mini-etapa 2026-11-30). Intensidad: Automática (8 % con texto oscuro, 16 % con texto claro) / Suave 8 % / Media 16 % / Fuerte 24 % (2026-12-01)
- [x] Botón "Recomendados" en los botones (pestaña Animación): pone de una vez hover + presionar + foco discretos (mini-etapa 2026-11-30)
- [x] Opción "Texto fijo" en los hovers Agrandar, Encoger e Inclinar: el fondo y el borde del botón se mueven en un ::before y el texto no cambia de tamaño ni se transforma (CSS puro; técnica (b) del banco, mini-etapa 2026-11-16). Desde 2026-11-30 en Automático: activada en botones y textos con caja, apagada en contenedores, y se puede forzar Sí o No; sin fondo ni borde el inspector avisa "Necesita fondo o borde"
- [x] Press (al mantener clic/tocar) con transición (Etapa 6)
- [x] Focus (`:focus-visible`) con transición, solo en botones/enlaces (Etapa 6)

## Variants
- [x] Estados con nombre por elemento (sección "Estados (variants)": lista de estados con nombre; cada uno cambia opacidad, mover X/Y, escala, rotación, desenfoque, brillo, color de texto/fondo/borde, radio y sombra; si coinciden gana el de más abajo entre los interactivos (los de cargar/entrar siempre pierden contra uno interactivo que toque lo mismo); botón "Ver" para fijarlo en el preview) (Etapa 6)
- [x] Animación entre estados y qué la dispara: pasar el mouse, presionar, enfocar (botones), clic (alterna; único caso con script, de unas líneas y solo si se usa), al cargar y al entrar en pantalla; con duración, retraso y curva (bezier/spring). Limitación: ver docs/historial.md (Etapa 6, bloque 4) (Etapa 6)

## Transiciones
- [x] Spring real con rigidez, amortiguación y masa editables (curva calculada en el editor y exportada como `linear()`; la duración sale de la física; no es interrumpible como un spring de Motion) (Etapa 6)
- [x] Tween con cubic-bezier editable (x1, y1, x2, y2; las y pueden pasarse de 0–1 para rebote) (Etapa 6)
- [x] Inercia (va con Drag: "Resbala" Nada / Poco / Medio / Mucho) (Etapa 8, tanda 1)
- [x] Delay (Etapa 4)
- [x] Stagger entre letras/palabras del mismo texto (Etapa 4)
- [x] Texto por letras o palabras sin redibujado al terminar (mini-etapa 2026-11-16, técnicas V10/V11 del banco de comparación): Subir y Bajar los hace UN contenedor y cada pieza solo se funde en cascada; Izquierda, Derecha, Zoom, Voltear y Rotar declaran `will-change` solo con lo que animan, y pasadas 200 piezas se sustituyen por un fundido simple
- [x] Stagger entre hijos (grupo "Cascada de hijos" en secciones/contenedores; CSS puro con `:nth-child`; los hijos con su propia animación de entrada quedan fuera) (Etapa 6)

## Texto
- [x] Revelado por letra (Etapa 4)
- [x] Revelado por palabra (Etapa 4)
- [x] Revelado por línea: "Por línea (mis saltos)" (CSS puro, cada línea escrita con Enter) y "Por línea (medida)" (script de medición solo si se usa; re-mide al redimensionar y al cargar las fuentes) (Etapa 6)

## Layout animations
- [x] Elementos que se mueven suave al cambiar de lugar o tamaño (motor propio `viaje.js`, sin librerías; nada escala el texto: viaja, se funde o se destapa). Incluye Galería con filtro (botones por categoría; filtra sin JS), Acordeón / FAQ y Pestañas, los tres sin saltos al cargar y con teclado. La Tarjeta que se agranda se probó y se archivó (rama `archivo/tarjeta-agrandar`) (Etapa 8, tanda 4, 2026-12-03)

## Drag
- [x] Drag con límites ("Arrastrar" Libre: toda su sección o su contenedor; script propio de unos 7 KB, solo si se usa; con el dedo automático, sí o no) (Etapa 8, tanda 1)
- [x] Rebote (spring al soltar: "Arrastrar" Imán; al chocar con el límite: Libre; Suave / Medio / Mucho) (Etapa 8, tanda 1)

- [x] Mazo de cartas (contenedores): se apilan y se pasan lanzando la de arriba o con botones; Asoman por abajo / por un lado / Abanico (Etapa 8, tanda 3, 2026-12-01)
- [x] Carrusel (contenedores): se lanza con el ratón o el dedo y se para en cada tarjeta, o libre; flechas y puntos; scroll nativo del navegador (Etapa 8, tanda 2, 2026-12-01)

## 3D transforms
- [x] Perspectiva (la lleva la caja que contiene al elemento, sola: no hay nada que configurar) (Etapa 8, 2026-12-03)
- [x] Rotación X / Y (estática y animada): grupo "3D" con Inclinada fija, Se inclina hacia el ratón, Se endereza con el scroll y Entra girando, con intensidad. Fotos e iconos: los cuatro; tarjetas con texto: solo "con el ratón" (girar texto lo deja blando; decisión de m3nt41 tras `docs/prueba-3d.html`) (Etapa 8, 2026-12-03)

## Extras
- [x] Marquee / ticker (elemento "+ Marquesina" y bloque de 6 variantes; CSS puro con bucle exacto, pausa al pasar el mouse, respeta "reducir movimiento"; la pista se ve quieta en el editor y se anima en 👁 Vista previa y en el export) (Etapa 9)
- [ ] Cursor personalizado → Etapa 9
- [x] Scroll suave (interruptor "Scroll suave" en Ajustes de la página, apagado por defecto; script propio aislado en `animations/scrollsuave.js`, solo viaja si está activado; solo rueda de mouse en escritorio con inercia; táctil, teclado, barra, anclas, trackpad y scroll interno quedan nativos; no corre con "reducir movimiento") (Etapa 7)
- [ ] Page transitions → Etapa 9

> Nota (2026-11-13): se quitó el botón "▶ Reproducir" del editor; las animaciones se siguen viendo, ahora en 👁 Vista previa (con ↻ Reiniciar para verlas de nuevo). La lista de funciones no cambió.

> Nota (2026-11-13): ajustes de imagen en el inspector: campo "Proporción" (aspect-ratio) en imágenes y "Proporción de los hijos" en contenedores grid (CSS puro `:where(.cls>img)`); la Galería nace con ella. La lista de funciones no cambió.
> Nota (2026-11-13): imagen de fondo para secciones y contenedores (grupo "Fondo e imagen": subir o pegar URL, Cubrir/Contener, posición y capa oscura 0–80 %; CSS puro en el export) y hero "Con fondo". La lista de funciones no cambió.

> Nota (2026-11-14): inspector con controles visuales de Forma (redondeo) y Tamaño de botón (padding + tamaño de fuente en un clic); escriben el mismo CSS de siempre. La lista de funciones no cambió.
> Nota (2026-11-15): rediseño del inspector: cabecera fija (icono, nombre, tipo) y campos en 3 niveles plegables (Esencial / Estilo / Avanzado) por tipo de nodo; Esencial abierto y lo que el usuario abre se recuerda. Sin funciones nuevas ni quitadas; la lista no cambió.

> Nota (2026-11-15): tiradores de espaciado en el preview: con un nodo seleccionado se arrastra su padding (secciones y contenedores) o su margen (títulos, textos, botones, imágenes e iconos) directamente en el lienzo; Shift = lado opuesto, Alt = 4 lados, Ctrl = múltiplos de 8; escribe en escritorio o móvil según la vista y es un solo paso de Undo. Es una herramienta del editor (no se exporta); la lista de funciones no cambió.

> Nota (2026-11-16): los tiradores de espaciado se pueden apagar con el botón "Tiradores" de la barra superior o con la tecla T (se recuerda entre sesiones; apagados no hay ninguno en el DOM y el espaciado se edita igual desde el inspector); en elementos chicos salen hacia afuera del borde para no taparse ni tapar el contenido. Herramienta del editor (no se exporta); la lista de funciones no cambió.

> Nota (2026-11-16): el inspector se reorganiza por tarea: 3 acordeones Contenido / Estilo / Movimiento (cada grupo entero en uno), texto y enlace fijos arriba, nombres sin jerga CSS, acordeón abierto resaltado y "en uso" con el foco dentro. Solo presentación (mismo JSON, export y animaciones). Sin funciones nuevas ni quitadas; la lista no cambió.
> Nota (2026-11-15): copiar y pegar efectos entre elementos (botones "Copiar efectos", "Pegar efectos" y "Pegar en hermanos del mismo tipo" en el inspector; atajos Ctrl+Alt+C / Ctrl+Alt+V): copia solo la configuración de animación, pega copias independientes, omite con aviso lo que el destino no admite y es un solo paso de Undo. Herramienta del editor; la lista de funciones no cambió.

## Elementos (añadido 2026-11-14, mini-etapa iconos)
- [x] Icono: elemento propio (tipo `icon`) con SVG de línea de una biblioteca de 41 iconos (Lucide, ISC); tamaño y color editables (también en móvil); sin emoticonos en bloques ni en la interfaz; las animaciones existentes (al aparecer, hover, press, scroll, estados) funcionan sobre él

- [x] Marquesina: se añade desde Elem. ("+ Marquesina") o como bloque; ver "Marquee / ticker" en Extras (mini-etapa marquesina)

## Botones (añadido 2026-11-14)
- [x] Estilo del botón: Relleno / Contorno / Suave en un clic (escribe fondo, color y borde juntos; también en móvil)
- [x] Forma y Tamaño de botón: Forma Recto / Suave / Redondo / Pastilla y Tamaño Pequeño / Mediano / Grande (escriben el mismo CSS de siempre)

## Estilo de los bloques
- [x] Estilo base elegante para todos los bloques: tema único `src/blocks/tema.js` (editorial minimalista + moderno oscuro, un solo acento, todo recto, sin sombras ni degradados) y landing de muestra `docs/demo-estilo.json` (mini-etapa estética)
- [x] Sombra en reposo (estilo permanente del elemento, no la del hover): campo "Sombra" en el inspector (Estilo > Fondo, borde y esquinas) con presets Ninguna / Suave / Media / Elevada / Contorno y modo Personalizada (desplazamiento X/Y, desfoque, expansión si aplica, color con opacidad); la técnica CSS la elige el editor según el elemento (texto sin caja: text-shadow · icono o imagen sin caja: drop-shadow, una imagen con transparencia sigue su silueta · con caja: box-shadow); el hover/focus la REEMPLAZA y vuelve a ella al salir; se puede cambiar o quitar en móvil; validada de forma estricta al importar (mini-etapa 2026-11-16)

## Navbar en móvil
- [x] Menú hamburguesa opcional en el Navbar (`content.menuMovil`, activo de fábrica en las 4 variantes; interruptor "Menú hamburguesa en móvil" en el inspector): el primer hijo (logo) queda visible y el resto va a un panel desplegable; en el export es CSS puro (checkbox + label, sin nodos nuevos) con un script mínimo solo si se usa (Esc, cerrar al pulsar un enlace, Enter, aria-expanded); en el editor móvil el panel empieza cerrado (se abre con la hamburguesa o al seleccionar un hijo del panel) y se superpone al contenido, igual que en el export (mini-etapa menú móvil)

## Landing con IA (camino 1, sin servidor)
- [x] "Copiar guía para IA" y "Pegar plan o JSON" en Ajustes de la página: la guía se genera sola del código (bloques, variantes y huecos numerados; también en `docs/guia-ia.md`); el formato compacto "plan" (`{"plan":1,"titulo":…,"secciones":[{"bloque","variante","valores"}]}`) o el JSON completo de una página se carga con Reemplazar o Añadir al final, en un solo paso de Undo, con errores/avisos en lenguaje claro y tolerando ``` y texto alrededor (mini-etapa IA camino 1). Los caminos 2 (clave de API propia) y 3 (servidor público) quedan como ideas en `PROGRESS.md`
- [x] Mejora de la guía y del importador del plan: ejemplos completos y coherentes (cafetería y estudio de masajes) probados con el importador, reglas nuevas (todos los huecos, enlaces navbar/footer, cantidades fijas, WhatsApp), etiqueta de tono claro/oscuro/acento por variante, `"fondo"` opcional por sección (solo http(s) o ruta), avisos de enlaces #ancla rotos al importar y guía ~31 % más corta (mini-etapa IA camino 1)

> Nota (2026-12-04): interruptor **Esencial / Completo** en la barra (`core/modo.js`; los dos gratis, "Pro" queda para la IA de pago): en Esencial el inspector no ofrece lo que m3nt41 marcó como escondido en `docs/inventario-2.0-resultado.md` (siguen en Completo); lo que un elemento ya usa se sigue viendo siempre. Solo cambia lo que se ofrece: la página, el JSON y el export son iguales en los dos modos. Sin funciones nuevas ni quitadas; la lista no cambió.

> Nota (2026-11-16): diagnóstico de animaciones de texto y hovers de texto (`docs/diagnostico-animaciones-texto.md`): solo medición, sin cambios de código; la lista de funciones no cambió (no se quitó ni se añadió nada).
