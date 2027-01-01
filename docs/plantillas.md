# Plantillas de WebEdiThor

## Punto de partida

Revisión del 31 de diciembre de 2026 sobre `e6dc63e`. El primer cambio es acortar la aplicación de una plantilla. El rediseño de la galería y los cambios de contenido quedan para después.

## Aplicar una plantilla

- Desde Archivo → Plantillas o Página nueva, «Usar plantilla» abre la página en el editor. La tarjeta y su vista previa tienen el mismo resultado. Mirar una vista previa y volver no modifica el proyecto.
- Se retira la elección entre reemplazar y añadir una página completa. Al concatenar dos landings es fácil duplicar navegación, portadas y pies. «Mis secciones» sigue disponible para insertar piezas individuales.
- El reemplazo usa un solo paso del historial. El aviso ofrece Deshacer durante ocho segundos. Después sigue disponible el historial de la sesión. El autoguardado guarda la página nueva y una recarga descarta el historial. Para conservar un proyecto entre sesiones, usar Archivo → Guardar JSON antes de cambiar. «En blanco» conserva su confirmación cuando hay trabajo abierto.
- Conservar `seccionesDesde` y sus pruebas de IDs y anclas. A futuro, valorar un selector para importar una sección concreta de otra plantilla, por ejemplo las preguntas de Candela dentro de Barva.

## Mis plantillas y Mis secciones

En «Añadir», pulsa el encabezado «Mis secciones» para plegar o desplegar la lista. El contador sigue visible y el navegador recuerda tu elección. También puedes usar Intro o Espacio con el encabezado enfocado.

Cada lista admite 60 entradas. El contador junto al título indica cuántas hay guardadas. Si la lista está llena, el editor avisa antes de pedir un nombre. Puedes exportar una copia de ambas listas y quitar una entrada de la lista llena. Exportar por sí solo conserva todas las entradas y no libera espacio.

Al importar, cada lista descarta los identificadores ya guardados y los repetidos dentro del archivo. Si las entradas nuevas no caben, se cancela toda la importación y el pie de la galería indica cuántos espacios faltan en cada lista. El navegador puede agotar su almacenamiento antes de llegar a 60, especialmente con fotos incrustadas. En ese caso se muestra un aviso distinto y se conserva la biblioteca anterior.

![El pie de la galería indica que faltan dos espacios en cada lista y que no se importó nada.](assets/limite-plantillas.png)

## Qué revisar después

1. **Correcciones.** En Trazo el titular inglés invade la foto a 1440 px. En Candela las etiquetas de cifras se tocan a 360 px y se superponen a 320 px. Revisar el contraste de las cifras y textos de Candela y los separadores de Cafetería clásica. Faltan las metadescripciones de las cuatro clásicas.
2. **Galería.** Revisar cómo comparar portadas, distinguir colecciones de clásicas y probar la navegación por teclado. Comprobar las vistas móviles en un teléfono real.
3. **Calidad.** Tomar Candela, Margen y Pulso como referencias de identidad visual. Evaluar legibilidad, composición, utilidad del contenido, movimiento y facilidad de edición en ambos idiomas.
4. **Catálogo.** Revisar las parejas Barva / Cafetería, Navaja / Barbería, Respira / Yoga y Trazo / Agencia. Mantener Cafetería como ejemplo funcional. Explorar una portada nueva para Respira, más fotografía en Bruma y ajustes de composición en Umbral y Navaja. Antes de crear más variantes, valorar otros usos como portfolio, SaaS, restaurante, fotografía, eventos, inmobiliaria, moda y videojuegos.
5. **Comunidad.** Revisar ideas de Arena y [Made with WebEdiThor](https://github.com/m3nt41/webedithor/discussions/11). Acordar permiso y créditos antes de incorporar propuestas.

## Cómo repetir la revisión

Se revisaron nueve colecciones y cuatro clásicas en español e inglés. Las 26 páginas pasaron el validador y coincidían con los datos empaquetados. En Chrome se comprobaron 320, 360, 390, 768 y 1440 px y se inspeccionaron anchos intermedios. Medir solo el ancho de la página no detecta textos que se pisan dentro de una sección.

Las fuentes están en [src/plantillas](../src/plantillas). Para comprobar lo que recibe el usuario, abrir la galería, alternar escritorio y móvil y comparar con el HTML exportado. Ejecutar `node tests/plantillas.mjs` y, tras `npm run build`, `node tests/plantillas-ui.mjs`. Para probar el reemplazo, abrir Barva, desplazarse hacia el final, aplicar Trazo desde su vista previa y comprobar la portada, Deshacer y Rehacer.
