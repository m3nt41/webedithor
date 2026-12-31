<p align="center">
  <img src="docs/assets/webedithor.svg" width="306" alt="WebEdiThor">
</p>

<p align="center">
  <strong>Editor visual de landing pages animadas</strong><br>
  Diseñá en el navegador. Guardá el proyecto editable en JSON. Exportá un único archivo HTML.
</p>

<p align="center">
  <strong><a href="https://webedithor.m3nt41.com/editor">Abrir el editor</a></strong> &nbsp;·&nbsp;
  <a href="https://webedithor.m3nt41.com/home/barva.html">Ver ejemplo</a> &nbsp;·&nbsp;
  <a href="https://webedithor.m3nt41.com/funciones">Funciones</a> &nbsp;·&nbsp;
  <a href="docs/README-completo.md">Documentación</a> &nbsp;·&nbsp;
  <a href="cli/README.md">CLI</a> &nbsp;·&nbsp;
  <a href=".github/CONTRIBUTING.md">Contribuir</a> &nbsp;·&nbsp;
  <a href="README.md">English</a>
</p>

> [!IMPORTANT]
> **Hecho con WebEdiThor** — Tu proyecto podría aparecer en el sitio oficial. [Compartí tu trabajo →](https://github.com/m3nt41/webedithor/discussions/11)
>
> **Reto abierto de diseño** — Reinventá la página de inicio de WebEdiThor. [Sumate al reto →](https://github.com/m3nt41/webedithor/discussions/12)

![La portada de VOLT en WebEdiThor con el título seleccionado en el lienzo, las capas a la izquierda y los controles de tipografía a la derecha](docs/assets/editor-volt.jpg)

WebEdiThor funciona en el navegador de tu computadora sin necesidad de crear una cuenta. Empezá con una plantilla o una página en blanco, organizá las secciones y añadí animaciones. Cambiá a la vista móvil para ajustar los espacios y la tipografía en pantallas pequeñas.

## Probalo en un minuto

1. [Abrí el editor](https://webedithor.m3nt41.com/editor) en la computadora y hacé doble clic en un título para editarlo. Para probar el diseño de la captura, descargá el [proyecto VOLT](docs/assets/arena/experimental.json) y arrastrá el JSON al editor.
2. Elegí **Vista previa** para ver la página con sus animaciones. Presioná **Esc** para volver al editor.
3. Elegí **Exportar HTML** y abrí el archivo que descargaste.

El HTML es para publicar. Si querés seguir editando después, usá **Archivo → Guardar JSON** y volvé a abrir ese JSON en el editor.

## Ejecutar el editor en tu computadora

Con Node.js 22.12 o posterior y npm, ejecutá estos comandos desde la raíz del repositorio.

```sh
npm ci
npm run dev
```

Para usar el editor sin iniciar un servidor, ejecutá `npm run build` y abrí `dist/editor.html`. También podés generar una página a partir de un proyecto guardado con la [herramienta de línea de comandos](cli/README.md).

```sh
node cli/bin/webedithor.js check docs/assets/arena/experimental.json --strict
node cli/bin/webedithor.js export docs/assets/arena/experimental.json -o volt.html
```

## Cómo funciona

El editor guarda la página como un árbol de elementos en JSON. Los estilos de escritorio se aplican por defecto. En pantallas de hasta 768 px de ancho, los estilos móviles sustituyen solo las propiedades que hayas cambiado. El lienzo ajusta la escala al espacio disponible para que abrir un panel conserve las dimensiones del diseño.

La vista previa, el botón de exportación y la CLI usan el mismo generador de HTML. El archivo incluye los estilos y los scripts que requieren las interacciones de la página. Las imágenes enlazadas por URL siguen cargándose desde su servidor de origen.

| Guía | Contenido |
| --- | --- |
| [Uso del editor](docs/README-completo.md) · Inglés | Plantillas, archivos, diseño, animaciones y publicación |
| [Arquitectura](docs/architecture.md) · Inglés | Árbol de la página, historial de cambios, lienzo, vista previa y exportación |
| [Desarrollo](docs/development.md) · Inglés | Entorno local, compilación, pruebas y archivos generados |
| [Referencia JSON](docs/referencia-json.md) · Español | Tipos de nodos, estilos y opciones de animación |

## Comunidad

¿Creaste algo con WebEdiThor? [Compartí tu proyecto](https://github.com/m3nt41/webedithor/discussions/11) y contanos si te gustaría que aparezca en el sitio web. Si te animás a un reto de diseño, [reinventá la página de inicio de WebEdiThor](https://github.com/m3nt41/webedithor/discussions/12) con el editor.

Explorá el [catálogo de funciones](https://webedithor.m3nt41.com/funciones) y elegí **Proponer una mejora** en la ficha que te interese. Si tenés otra idea, podés [consultar las propuestas existentes](https://github.com/m3nt41/webedithor/issues?q=is%3Aissue%20label%3Aenhancement) o [proponer una función](https://github.com/m3nt41/webedithor/issues/new?template=feature_request.yml&kind=New%20feature).

Podés [reportar un error](https://github.com/m3nt41/webedithor/issues/new?template=bug_report.yml) o compartir una idea en español o en inglés.

Si te gusta WebEdiThor, podés darle una estrella al proyecto en GitHub.

[Sitio web](https://webedithor.m3nt41.com/) · [WebEdiThor Arena](https://github.com/m3nt41/Arena-WebEdiThor-competition) · [Licencia MIT](LICENSE)
