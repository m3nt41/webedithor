# Auditoría del editor (2026-11-29)

Hecha por Claude sobre `dist/editor.html` con la interfaz nueva, en Firefox 160 sin ventana (Selenium, ratón y teclado reales salvo donde se dice), con la landing de muestra "Órbita". **Sin cambiar `src/`.** Cada punto está medido; lo que no se pudo medir va al final. Aviso: la interfaz auditada la hizo el mismo Claude, así que en comodidad no es neutral.

## Resumen
- **1 fallo grave, 3 medios y 7 leves** (F2 rebajado a molestia tras hablarlo con m3nt41)**.** Ninguno pierde datos.
- **Lo que sale del editor está bien:** lienzo y export coinciden al píxel.

## Fallos

### Grave
**F1 (ARREGLADO el 2026-11-29). El lienzo salta al editar si hay imágenes por encima.** Título de "Precios": se cambia el color y el elemento pasa de 452 a −777 px (fuera de pantalla). También con Deshacer, al terminar de escribir y en móvil. **Ya pasaba antes del rediseño** (452 → −436 con la versión anterior).
- *Causa confirmada:* cada cambio redibuja la página entera (`preview.js`, `replaceChildren`); las `<img>` nuevas miden 0 px hasta que cargan, la página se encoge de 8260 a 6472 px y el scroll se recorta. Sin imágenes o con "Proporción" puesta no salta.
- *Explica* el pendiente viejo "el scroll sube solo en el editor móvil". En la Vista previa quieta no se reprodujo (2500 → 2500 en 4 s).
- *Arreglo probable:* conservar las `<img>` ya cargadas al redibujar y reponer la posición del elemento seleccionado. Pequeño-medio.

### Medios
**F2 (rebajado a molestia opcional: m3nt41 lo ve lógico, porque la rayita ya marca dónde se puede soltar). Zona muerta al arrastrar secciones en Capas.** Soltar en el 30 % de arriba o de abajo funciona; en el 40 % central de otra sección, o encima de cualquier elemento de dentro, no pasa nada. Es lo que se siente como "no reordena". Elementos sueltos: bien (antes, después y dentro). Arreglo: en secciones, media fila = antes y media = después, y que un hijo cuente como su sección.

**F3 (ARREGLADO el 2026-11-29). Duplicar una sección repite su ancla.** El export sale con dos `id="proceso"`: el menú siempre lleva a la primera. El inspector lo avisa, pero solo si se mira. Arreglo: al duplicar, quitar o renumerar el ancla de la copia.

**F4. Capas no se puede usar con teclado.** 0 de 12 filas alcanzables con Tab.

**F5. Las listas pierden el foco al primer cambio con teclado.** En Animación, flecha abajo elige y el foco se va a la página (el panel se reconstruye): no se pueden recorrer opciones con flechas. Con ratón no se nota.

### Leves
- **F6 (ARREGLADO).** Tras deshacer un borrado el elemento vuelve sin seleccionar.
- **F7 (ARREGLADO).** Exportar siempre baja `landing.html`; Guardar JSON pierde la tilde inicial ("Órbita" → `rbita-…json`).
- **F8 (ARREGLADO).** "Menú hamburguesa" solo aparece si la sección se llama "nav…" o ya lo tiene; si se apaga en una llamada "Barra", el control desaparece y no hay forma de volver.
- **F9 (ARREGLADO).** En móvil, la × de una animación la quita también en escritorio (las animaciones no son por dispositivo) y no se dice.
- **F10 (ARREGLADO).** Quitar la escena deja a sus hijos con "Paso de escena" sin efecto y sin aviso.
- **F11 (ARREGLADO).** Si a la página se le quita el color (Ajustes de la página), el lienzo hereda el gris claro del editor y el export sale negro. Igual con la fuente.
- **F12 (ARREGLADO).** El `audit` de la CLI no mira imágenes de fondo: un fondo de 900 KB no avisa.

## Molestias (funciona, pero cansa)
- **M1. El lienzo no enseña un escritorio de verdad:** 852 px con ventana de 1440, 458 px a 1000 y 368 px a 860 (en modo Escritorio). Faltaría un zoom para ver la página a 1280 px reducida.
- **M2 (ARREGLADO). No hay forma cómoda de deseleccionar:** ni Esc ni clic en el margen del lienzo; cuesta volver a la guía.
- **M3.** No se renombra con doble clic en Capas.
- **M4.** Un título vacío mide 0 px y ya no se puede pulsar en el lienzo.
- **M5 (ARREGLADO).** Textos cortados: "Contacto (fondo)" en la guía; "Subrayado (sugerido)" en la lista de hover; por debajo de 1240 px "Marquesina" y "Contenedor" rozan el borde en Añadir. En inglés, "Portada (background)".
- **M6.** Con el guardado lleno sale el aviso rojo, pero cerrar la pestaña no pregunta.
- **M7.** Cambiar de idioma vacía Deshacer (conocido: recarga).
- **M8.** El buscador no dice nada si la función no existe ("ocultar") ni si está en otra pestaña de otro elemento.

## No son problemas (comprobado)
- **Lienzo = export:** demo y 9 bloques con sus variantes, escritorio y móvil: 0 diferencias de posición, tamaño, color y letra (marquesinas aparte: en el editor van quietas a propósito).
- **Hover lienzo = export** (medido antes de dejar el lienzo quieto: desde el 2026-11-29 el lienzo no tiene hover a propósito)**:** los 11 efectos en botón, más Elevar + estado hover, dan lo mismo. La queja de que "el hover no reacciona en el lienzo" es **falsa**. En imagen y título solo difería el color heredado de una página de prueba sin color (F11).
- Supr no borra el elemento mientras se escribe; un Ctrl+Z quita el texto escrito entero; Ctrl+Z dentro de un campo va bien.
- Guardar JSON contiene exactamente la página. Duplicar, Alt+↑/↓, añadir (queda visible), × en Fijo en móvil (solo móvil): bien.
- `Paso` sin tope y "Paso de escena" fuera de escena: a propósito (hay aviso; se deja para poder quitarlo). H1–H4: suficiente. `motion` sin usar: decidido (Etapa 8), no viaja en el export.
- Nombres con HTML no rompen nada; una sombra maliciosa en un estado se neutraliza al importar.
- **Barra y paneles** de 770 a 1920 px (y 1536 px, lo que da 1920 a 125 %): nada se sale ni hay dos líneas. Miniaturas: 11 ms como mucho por bloque.
- **Rendimiento:** 143 nodos, 12–17 ms por acción. 1137 nodos (8 veces la demo): 30 ms seleccionar, 70–76 ms por letra o color; se nota algo, aceptable.
- Comentarios de desarrollo en los scripts del export: 13 líneas de 97 KB. Limpieza, no fallo.
- Arrastre cancelado: el panel no se queda colgado (cancelación simulada).

## No se pudo comprobar
- ~~Soltar de verdad en Capas~~ **Confirmado por m3nt41 en su Firefox (2026-11-29):** al borde de otra sección sale la rayita y se mueve. Las herramientas automáticas no completan el "soltar" nativo. La zona muerta del centro (F2) sigue en pie: está medida con eventos, no con su ratón.
- Firefox con ventana y GPU (fluidez, nitidez), zoom 125 % real, Chrome a fondo (solo se vio que carga y se dibuja), teléfono, marquesina y escenas en movimiento, si la interfaz es cómoda.

## Orden que propongo
1. **F1** (salto del lienzo): pasa a cada rato y es lo que más estorba.
2. **F3** (anclas repetidas). F2 solo si algún día molesta.
3. **F8, F7, F6, F10, F11, M2, M5**: arreglos cortos, una tanda.
4. **F4 + F5** (teclado).
5. **M1** (zoom del lienzo): es función nueva; conviene decidirla antes de la Etapa 8.
