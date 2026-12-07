# FEATURES — lista oficial de lo que hace el editor

Lista oficial de lo que el editor sabe hacer (animaciones primero, estilo Framer; luego elementos, estilo y herramientas). **No se recorta ni se cambia sin preguntar a m3nt41.** Al día: **2026-12-07** (puesta al día completa con su permiso: sin notas viejas; el historial de cada cosa está en `docs/historial.md` y en git).

`[x]` = hecho · `[ ]` = pendiente · `→ Etapa N` = dónde está planificado (ver `CLAUDE.md`).

**Cómo se hace todo:** CSS puro donde se pueda; un script propio y pequeño solo si la página lo usa (Motion está instalado y sin usar: decisión (a) de m3nt41). Sin JS, la página queda en su estado final y legible; todo respeta «reducir movimiento». El lienzo del editor está quieto: el movimiento se ve en 👁 Vista previa (con ↻ Reiniciar), en ▶ «Verlo aquí» de cada efecto y en el `.html` exportado.

**Regla del texto (m3nt41, 2026-12-03):** en lo nuevo, el texto nunca se escala ni se gira (solo posición, opacidad y recortes), y el texto suelto (párrafos, títulos) aparece solo con fundido. Única excepción aprobada: 3D «Se inclina hacia el ratón» en tarjetas con texto. Lo que ya existía y escala o gira texto se queda tal cual (ver «Heredado» al final).

## Al aparecer (Appear)
- [x] Fundido, Subir, Bajar, Desde la izquierda, Desde la derecha (Etapa 4)
- [x] Zoom y Desenfoque (Etapa 4) · Voltear y Rotar, con ángulo editable (Etapa 6)
- [x] Recorrido «Corto (la distancia)» o «Todo su ancho» al entrar desde un lado (solo cajas y fotos; la sección recorta en horizontal mientras dura) (2026-12-04)
- [x] Se dispara: al entrar en pantalla o al cargar la página (CSS puro) (Etapas 4 y 6)
- [x] Mandos principales: Velocidad (Lenta / Normal / Rápida o exacta) y Empieza después; duración, retraso, curva, distancia y ángulo en «Ajustes finos» (2026-12-07)

## Scroll
- [x] Parallax vertical u horizontal, recorrido en px (CSS nativo `animation-timeline: view()`, con motor JS mínimo de respaldo; no corre con «reducir movimiento») (Etapa 7)
- [x] Ligado al scroll: Aparecer, Desaparecer, Crecer hasta su tamaño, Encoger, Girar hasta enderezarse; intensidad y rango Empieza / Termina (Etapa 7)
- [x] Fijo al hacer scroll (sticky): pegar arriba y/o abajo con distancia y capa; CSS puro (Etapa 7)
- [x] Historia al hacer scroll (cajas con una lista de pasos): Tarjetas que se apilan, Foto fija y pasos, Foto que se destapa; opción «Se asienta en cada paso» (imán); una pantalla por paso; enciende el scroll suave en Automático (2026-12-04)
- [x] Escena por scroll (secciones; 2–4 pasos con «Paso de escena»: aparece, se va o aparece y se va, con fundido, subir, bajar, izquierda, derecha o zoom). Es la escena vieja: sus variantes de bloque están retiradas y el panel solo la ofrece si ya está puesta; lo nuevo es la Historia (Etapa 7)

## Al pasar el mouse, al presionar y al enfocar
- [x] Hover con transición: Elevar, Agrandar, Encoger, Inclinar, Resplandor, Aclarar (Etapa 4)
- [x] Hover que no mueve las letras: Tinte (capa del color del texto, intensidad Automática / Suave / Media / Fuerte), Subrayado (desde la izquierda, la derecha, el centro o de lado a lado; grosor y separación), Color y Fondo suave (2026-11-15 / 2026-11-30)
- [x] Hover Relleno (Fundido o Barrido desde cualquier lado) y Fondo que crece, con color del texto al pasar opcional (2026-11-15 / 2026-11-16)
- [x] «Texto fijo» en Agrandar, Encoger e Inclinar: se mueven el fondo y el borde, el texto no (Automático en botones y textos con caja) (2026-11-16)
- [x] Al presionar: Encoger, Hundir, Agrandar, Oscurecer, Aclarar (Etapa 6)
- [x] Al enfocar con el teclado (`:focus-visible`, solo botones y enlaces): Anillo, Resplandor, Agrandar, Aclarar (Etapa 6)
- [x] «Dónde: cada uno / la caja entera» en una caja con una fila de cosas iguales (botones, fotos, iconos, tarjetas): el efecto se pone en todas a la vez, en un solo paso de deshacer (2026-12-04)

## Estados (variants)
- [x] Estados con nombre por elemento: cada uno cambia opacidad, mover X/Y, escala, rotación, desenfoque, brillo, colores de texto/fondo/borde, esquinas y sombra; se pueden fijar en el lienzo para verlos (Etapa 6)
- [x] Qué los dispara: pasar el mouse, presionar, enfocar, clic (alterna; único caso con script, de unas líneas), al cargar y al entrar en pantalla; con duración, retraso y curva. Limitación: `docs/historial.md` (Etapa 6, bloque 4) (Etapa 6)

## Transiciones y curvas
- [x] Curvas: Suave, Deslizar (largo y parejo), Rebote, Rápido al inicio, Lineal (Etapa 4 / 2026-12-04)
- [x] Spring real con rigidez, amortiguación y masa (exportado como `linear()`; la duración sale de la física) (Etapa 6)
- [x] Cubic-bezier editable (las y pueden pasarse de 0–1 para rebote) (Etapa 6)
- [x] Inercia (con Arrastrar: Resbala Nada / Poco / Medio / Mucho) (Etapa 8)
- [x] Retraso (Etapa 4)
- [x] Cascada entre letras / palabras del mismo texto (Etapa 4)
- [x] Cascada de hijos (secciones y cajas; CSS puro); orden «En tren (sin pisarse)», fila por fila, al entrar desde un lado con todo su ancho; los hijos con su propia entrada quedan fuera (Etapa 6 / 2026-12-04)

## Texto
- [x] Revelado por letra (Etapa 4)
- [x] Revelado por palabra (Etapa 4)
- [x] Letras y palabras sin redibujado al terminar (Subir y Bajar los hace un contenedor y cada pieza solo se funde) (2026-11-16)
- [x] Revelado por línea: «mis saltos» (CSS puro) o «medida» (script de medición solo si se usa) (Etapa 6)

## Animaciones de layout y listas
- [x] Motor propio `viaje.js`: lo que cambia de sitio o tamaño viaja, se funde o se destapa; nada escala el texto (Etapa 8)
- [x] Galería con filtro: botones por categoría (con botón de «todos»), los elementos se funden o se funden y suben; velocidad y rebote; filtra sin JS (Etapa 8)
- [x] Acordeón / preguntas: una o varias abiertas, la primera abierta o todas cerradas, icono flecha o más/menos, velocidad (Etapa 8)
- [x] Pestañas: botones con rayita o píldoras, velocidad (Etapa 8)
- [x] Carrusel: se para en cada tarjeta o libre; cuántas se ven (también en el teléfono), asoma la siguiente, flechas y puntos; scroll nativo del navegador (Etapa 8)
- [x] Mazo de cartas: asoman por abajo, por un lado o en abanico; ancho de las cartas, rebote y botones (Etapa 8)

## Arrastrar (drag)
- [x] Libre (resbala y rebota) dentro de su sección o de su contenedor; con el dedo Automático / Sí / No; script de unos 7 KB solo si se usa (Etapa 8)
- [x] Imán (vuelve a su sitio con rebote Suave / Medio / Mucho) (Etapa 8)

## 3D
- [x] Perspectiva automática (la pone la caja que contiene al elemento) (Etapa 8)
- [x] Inclinada fija, Se inclina hacia el ratón, Se endereza con el scroll y Entra girando; intensidad y lado. Fotos e iconos: los cuatro; tarjetas con texto: solo «hacia el ratón» (Etapa 8)

## Extras
- [x] Marquesina (ticker): elemento «+ Marquesina» y bloque con 6 variantes; bucle exacto en CSS puro, dirección, velocidad, separación, pausa al pasar el mouse (Etapa 9)
- [x] Scroll suave (Ajustes de la página: Automático / No / Sí; solo la rueda del mouse en escritorio; lo demás queda nativo) (Etapa 7)
- [ ] Cursor personalizado → Etapa 9
- [ ] Transiciones entre páginas → Etapa 9

## Elementos
- [x] Tipos: sección, caja (contenedor), título, texto, botón, imagen e icono (Etapas 1 y 5)
- [x] Icono: 41 iconos de línea (Lucide, ISC); tamaño y color, también en móvil; admite todas las animaciones (2026-11-14)
- [x] Superponer: los hijos de una caja comparten el mismo hueco (grid de una celda, sin posiciones absolutas); cada uno se coloca con los 9 puntos (2026-12-01)
- [x] Texto en círculo: una frase corta en arco sobre una caja redonda, como un sello (dibujo SVG de fondo, quieto) (2026-12-03)
- [x] Celda de la cuadrícula: un hijo elige en qué columna y fila va y cuántas ocupa (clic o arrastre en un cuadrito) (2026-12-01)

## Estilo
- [x] Estilos de los bloques: **Editorial** (el de siempre) y **Cálido** (crema, terracota, Instrument Serif, redondeado); la página guarda el suyo y viste lo que se añade desde entonces (2026-12-03)
- [x] Letras propias dentro del export solo si la página las usa (hoy Instrument Serif, normal y cursiva, OFL) (2026-12-03)
- [x] Estilo del botón: Relleno / Contorno / Suave en un clic (escribe fondo, color y borde juntos; también en móvil) (2026-11-14)
- [x] Esquinas Recto / Suave / Redondo / Pastilla y tamaño de botón Pequeño / Mediano / Grande (2026-11-14)
- [x] Sombra en reposo: Ninguna / Suave / Media / Elevada / Contorno o Personalizada (desplazamiento, desenfoque, expansión si aplica, color y opacidad); la técnica CSS la elige el editor (texto, silueta o caja); el hover la reemplaza y vuelve (2026-11-16)
- [x] Imagen de fondo en secciones y cajas (subir o enlazar, Cubrir / Contener, posición y capa oscura) y proporción de fotos (también la de los hijos de una cuadrícula) (2026-11-13)
- [x] Borde por lado (cada lado se enciende o apaga por separado) (2026-12-01)
- [x] Móvil: todo estilo se puede cambiar solo para el teléfono (Etapa 3)

## Bloques
- [x] 17 bloques y 62 variantes en uso: aviso, navbar, hero, manifiesto, servicios, carta, producto, galería, opiniones, precios, pestañas, preguntas, locales, escena (historias), marquesina, contacto y pie (2 escenas viejas retiradas siguen funcionando en las páginas que las tengan) (Etapa 5 y siguientes)
- [x] Menú hamburguesa en móvil del navbar: el logo se queda y lo demás va a un panel; CSS puro con un script mínimo (Esc, cerrar al pulsar un enlace) solo si se usa (mini-etapa menú móvil)

## Para el negocio
- [x] Reserva rápida por WhatsApp: formulario con desplegables (día, hora, personas…) que abre el chat con el mensaje escrito (2026-12-03)
- [x] WhatsApp flotante (Ajustes de la página: número y dónde se ve, solo en el teléfono o siempre) (2026-12-03)
- [x] Buscadores y redes: descripción, imagen para compartir e idioma de la página (2026-11-25)
- [x] Anclas en las secciones (el navbar y los botones saltan a ellas)

## Crear con IA (sin servidor)
- [x] Guía para IA generada del código (español e inglés) y «Copiar instrucción con enlace» a la guía publicada (2026-12-03)
- [x] Plan 2: bloques, variantes, textos, listas de largo libre (1–12) y efectos por nombre (carrusel, mazo, filtro, arrastrar, 3D, aparecer); «Pegar plan o JSON» con avisos claros, tolerante a lo que copian los chats (2026-12-03)
- [x] Validador que explica (en el editor y en la CLI `webedithor check`), referencia del formato generada (`docs/referencia-json.md`) y `AGENTS.md` para agentes de código (2026-12-03)

## Producción
- [x] Plantillas de fábrica (cafetería, barbería, agencia, yoga) y Mis plantillas / Mis secciones, exportables (2026-12-06)
- [x] Páginas en masa: la página es la plantilla y una hoja trae una fila por página → un ZIP con un `.html` por fila (2026-12-06)
- [x] Interfaz en español e inglés; los bloques nacen en el idioma del editor (2026-11-28)
- [x] Exporta un solo `.html`; guardar y abrir `.json`; deshacer y rehacer (Etapas 2 y 3)

## Herramientas del editor (no se exportan)
- [x] Panel derecho: cabecera de una línea; pestañas Contenido / Estilo / Animación / Todo (Animación lleva cuántos efectos hay puestos) y un buscador que también encuentra lo que se añade con «+»; una sola forma de fila; botones si caben en la fila y lista si no. Regla: **lo puesto se ve; lo demás se añade con «+»** (2026-12-07)
- [x] Animación: atajos de un clic arriba (Aparece suave, Uno tras otro, Entra desde el lado, Texto que aparece por líneas, Botón con vida, Tarjeta que se levanta), que solo rellenan efectos normales y avisan con Deshacer si cambian algo puesto; cada efecto es una tarjeta que puesta se pliega a una línea, con ▶ «Verlo aquí» y ×; lo poco común al final, en «Más efectos» (2026-12-07)
- [x] Nota de contexto: si algo le afecta desde arriba (dentro de una barra fija, parte de una escena), con un clic para ir (2026-12-07)
- [x] «Este bloque»: al elegir una sección, los ajustes de su lista con efecto (historia, preguntas, pestañas, galería, carrusel, mazo) y «Añadir otro igual» (2026-12-04)
- [x] Copiar y pegar efectos (también en hermanos del mismo tipo; Ctrl+Alt+C / Ctrl+Alt+V) y «Recomendados» en botones (2026-11-15 / 2026-11-30)
- [x] Tiradores de espaciado en el lienzo (Shift, Alt, Ctrl; se apagan con T) y la cruceta y los 9 puntos para colocar (2026-11-15 / 2026-11-16)
- [x] Catálogo de funciones en la web (`/funciones`), generado del código (2026-12-06)

## Heredado (escala o gira texto: no se toca sin preguntar a m3nt41)
Al aparecer Zoom / Voltear / Rotar sobre texto (también en Animación de texto y en Cascada) · Estados con escala o rotación · Ligado al scroll Crecer / Encoger / Girar · Paso de escena Zoom · Mazo de cartas · Hover Agrandar (con aviso en Firefox).
