# Formato JSON de una página de WebEdiThor

> GENERADO del código (`npm run gen:referencia`, `tools/gen-referencia.mjs`). No se edita a mano.

Es el mismo JSON que guarda el editor (Archivo › Guardar JSON) y que abre (Archivo › Abrir JSON). Quien lo escriba (una persona o un agente de código) debe **validarlo** antes de darlo por bueno:

```
npx webedithor check pagina.json      # errores y avisos, con el sitio exacto y lo que sí vale
npx webedithor export pagina.json     # el .html final
```

El editor nunca rompe con un JSON raro: lo que no vale lo **descarta en silencio**. `check` dice qué se descartaría y por qué.

## Reglas que no se negocian

- **Layout solo con flex o grid.** Nada de `position: absolute` para colocar cosas (para superponer usa `apilar: "si"` en el padre).
- **Un `id` distinto en cada nodo** (letras, números, `-` y `_`).
- **Escritorio y móvil:** `styles.base` es el escritorio; `styles.mobile` solo lo que cambia en el móvil (≤ 768 px).
- **El texto nunca se escala ni se gira** (se ve borroso al animarse en Firefox y Chrome): para texto usa entradas con fundido o desplazamiento corto; escalar o girar, solo fotos, iconos y fondos. Única excepción: 3D «con el ratón» en tarjetas.
- **Un solo título de nivel 1** por página.
- Fuentes del sistema (el .html no depende de internet). Fotos: `https://…` reales o déjalas como hueco.

## Estructura

```json
{
  "app": "editor-landings",
  "version": 1,
  "page": {
    "id": "…",
    "type": "page",
    "name": "…",
    "content": {},
    "styles": {
      "base": {},
      "mobile": {}
    },
    "animation": null,
    "children": [
      "…secciones…"
    ]
  }
}
```

Cada nodo: `{ id, type, name, content, styles: { base, mobile }, animation, children }`. `animation` es `null` o un objeto con uno o más grupos (ver abajo).

### Tipos de nodo

- `page`: la raíz (una sola). Hijos: solo secciones. content: title, lang (es, en, es-CR…), description (buscadores), ogImage (https://… para compartir), smoothScroll (true = Suave, false = Nativo, omitir = Automático. En Automático solo se suaviza la rueda en Firefox de escritorio si hay una historia. El tacto y el movimiento reducido conservan el desplazamiento nativo), estilo (editorial o calido: con qué estilo se crean los bloques), waFlotante (número de WhatsApp, solo dígitos: botón flotante) y waFlotanteDonde (siempre; sin él, solo en el teléfono).
- `section`: una franja de la página. Hijos: cualquier cosa menos secciones. content: anchor (para enlaces #ancla), menuMovil (true en la barra de navegación = menú hamburguesa en el móvil), bloque { id, forma, estilo } (lo pone el editor al crear un bloque: de qué bloque y forma salió, para poder cambiar de forma conservando lo escrito; no hace falta escribirlo).
- `container`: una caja para agrupar y colocar (flex o grid). Hijos: cualquier cosa menos secciones. content: anchor; marquesina (ver el bloque Marquesina del editor), con marquesina.ancho = "borde" opcional para ocupar el relleno lateral de la sección en escritorio y móvil cuando es hija directa de una sección de bloque o flex en columna; reserva { numero, mensaje } = reserva rápida por WhatsApp: sus hijos "Campo" (texto etiqueta + texto con las opciones separadas por comas) se exportan como desplegables y su botón abre WhatsApp con lo elegido (ver hero "reserva").
- `heading`: un título. content: text, level (1 a 6; un solo 1 por página), anchor.
- `text`: un párrafo (los saltos de línea con \n se respetan). content: text, anchor.
- `button`: un botón o enlace. content: text, href (#ancla, /ruta, https://…, mailto:, tel:).
- `image`: una foto. content: src (https://…, /ruta o data:image/…), alt (descripción para lectores de pantalla).
- `icon`: un icono de línea de la biblioteca. content: name (ver la lista de iconos).

## Estilos

CSS en camelCase (`fontSize: "18px"`). Valen estas propiedades (cualquier otra se descarta):

`display`, `position`, `top`, `right`, `bottom`, `left`, `inset`, `zIndex`, `overflow`, `overflowX`, `overflowY`, `boxSizing`, `flex`, `flexDirection`, `flexWrap`, `flexGrow`, `flexShrink`, `flexBasis`, `order`, `alignItems`, `alignContent`, `alignSelf`, `justifyContent`, `justifyItems`, `justifySelf`, `placeItems`, `placeContent`, `gap`, `rowGap`, `columnGap`, `gridTemplateColumns`, `gridTemplateRows`, `gridColumn`, `gridRow`, `gridArea`, `gridAutoFlow`, `gridAutoColumns`, `gridAutoRows`, `width`, `height`, `minWidth`, `maxWidth`, `minHeight`, `maxHeight`, `aspectRatio`, `objectFit`, `objectPosition`, `padding`, `paddingTop`, `paddingRight`, `paddingBottom`, `paddingLeft`, `margin`, `marginTop`, `marginRight`, `marginBottom`, `marginLeft`, `color`, `fontFamily`, `fontSize`, `fontWeight`, `fontStyle`, `lineHeight`, `letterSpacing`, `textAlign`, `textDecoration`, `textTransform`, `textShadow`, `whiteSpace`, `wordBreak`, `textOverflow`, `WebkitTextFillColor`, `WebkitTextStroke`, `background`, `backgroundColor`, `backgroundImage`, `backgroundSize`, `backgroundPosition`, `backgroundRepeat`, `border`, `borderTop`, `borderRight`, `borderBottom`, `borderLeft`, `borderRadius`, `borderColor`, `borderWidth`, `borderStyle`, `boxShadow`, `opacity`

Claves propias del editor (no son CSS directo):

- `apilar`: `"si"` = los hijos se superponen en una sola celda (para poner texto sobre una foto). `"no"` lo quita en móvil.
- `hijosAspectRatio`: proporción de las imágenes hijas en una cuadrícula (`"4 / 3"`).
- `fondoImagen` (https://…), `fondoAjuste` (cover / contain), `fondoPosicion` (center / top / bottom / left / right), `fondoCapa` (0 a 80: capa oscura encima, en %).
- `sombra`: sombra en reposo con formato de box-shadow (también en imágenes e iconos sin caja).
- `textoCurvo`: frase corta (≤40) en arco por la parte de arriba de una caja redonda (`borderRadius: "50%"`), del `color` de la caja. Es un fondo SVG: sin JS y quieto.

### Estilos, colores y letras del tema (para que todo combine)

- La página elige un estilo en `content.estilo`: `editorial` o `calido` (sin él, `editorial`). Viste las secciones que se crean desde entonces; las que ya están no cambian.
- Desde un script de Node: `createBlock(id, variante, estilo)` y `conEstilo(estilo, fn)` (`src/blocks/tema.js`); dentro de `conEstilo` los nombres de abajo (`MODOS`, `FUENTE`, `H1`…) son los de ese estilo. Cada estilo está entero en `ESTILOS[estilo]`.
- Letras propias (hoy `Instrument Serif`, la del estilo `calido`): van DENTRO del .html exportado, y solo si algún nodo las usa en `fontFamily` (la cursiva, solo si además lleva `fontStyle: italic`).

**`editorial`**

- `claro`: fondo `#f7f5f0`, texto `#111111`, secundario `#5f5c55`, línea `#d9d6cf`, tarjeta `#efece4`, botón `#111111`/`#f7f5f0`, acento `#a68a56`
- `claro2`: fondo `#efece4`, texto `#111111`, secundario `#5f5c55`, línea `#d9d6cf`, tarjeta `#f7f5f0`, botón `#111111`/`#f7f5f0`, acento `#a68a56`
- `oscuro`: fondo `#0c0c0e`, texto `#f2efe8`, secundario `#a3a09a`, línea `#2c2c30`, tarjeta `#17171a`, botón `#a68a56`/`#0c0c0e`, acento `#a68a56`
- `oscuro2`: fondo `#17171a`, texto `#f2efe8`, secundario `#a3a09a`, línea `#2c2c30`, tarjeta `#0c0c0e`, botón `#a68a56`/`#0c0c0e`, acento `#a68a56`
- `acento`: fondo `#a68a56`, texto `#0c0c0e`, secundario `#0c0c0e`, línea `#0c0c0e`, tarjeta `#a68a56`, botón `#111111`/`#f7f5f0`, acento `#0c0c0e`
- Títulos: "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif. Cuerpo: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif.
- Esquinas: botón `0`, tarjeta `0`, foto `0`.
- Tamaños de título (escritorio → móvil): H1 56px → 38px, H2 38px → 30px, H3 22px → 20px.

**`calido`**

- `claro`: fondo `#f3ece1`, texto `#1f1a14`, secundario `#6b6157`, línea `#e2d8c8`, tarjeta `#faf6ef`, botón `#b4471f`/`#faf6ef`, acento `#b4471f`
- `claro2`: fondo `#faf6ef`, texto `#1f1a14`, secundario `#6b6157`, línea `#e2d8c8`, tarjeta `#f3ece1`, botón `#b4471f`/`#faf6ef`, acento `#b4471f`
- `oscuro`: fondo `#2a1f17`, texto `#f3ece1`, secundario `#bcae9c`, línea `#4a3b2f`, tarjeta `#352820`, botón `#b4471f`/`#faf6ef`, acento `#b4471f`
- `oscuro2`: fondo `#352820`, texto `#f3ece1`, secundario `#bcae9c`, línea `#4a3b2f`, tarjeta `#2a1f17`, botón `#b4471f`/`#faf6ef`, acento `#b4471f`
- `acento`: fondo `#b4471f`, texto `#faf6ef`, secundario `#faf6ef`, línea `#faf6ef`, tarjeta `#b4471f`, botón `#1f1a14`/`#f3ece1`, acento `#faf6ef`
- Títulos: "Instrument Serif", Georgia, serif. Cuerpo: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif.
- Esquinas: botón `999px`, tarjeta `24px`, foto `20px`.
- Tamaños de título (escritorio → móvil): H1 62px → 40px, H2 44px → 32px, H3 25px → 21px.

## Animaciones

Prueba la página en Vista previa y en el HTML exportado, en escritorio y a 390 px. En móvil, la variante de historia `fija` muestra cada foto junto con su texto en orden. Si el sistema pide reducir movimiento, las tres variantes de `historia` se leen paso a paso sin fijar ni recortar el contenido.

`animation` es un objeto con uno o varios grupos: `{ "appear": { "effect": "up" }, "hover": { "effect": "tint" } }`. Cada grupo se enciende con su **campo principal** (si está vacío o no vale, el grupo entero se descarta). Los campos que no pongas usan su valor por defecto.

### `appear` — Al aparecer

En: `section`, `container`, `heading`, `text`, `button`, `image`, `icon`.
Principal: `effect`. Por defecto: `{"effect":"up","trigger":"scroll","duration":0.8,"delay":0,"ease":"suave","bx1":0.22,"by1":1,"bx2":0.36,"by2":1,"stiffness":170,"damping":26,"mass":1,"distance":40,"angle":-90}`.
- `effect` (Efecto): «vacío» = apagado · `fade` (Aparecer (fade)) · `up` (Subir) · `down` (Bajar) · `left` (Desde la izquierda) · `right` (Desde la derecha) · `zoom` (Zoom) · `blur` (Desenfoque) · `flip` (Voltear) · `rotate` (Rotar)
- `recorrido` (Recorrido): «vacío» = apagado · `ancho` (Todo su ancho)
- `trigger` (Se dispara): `scroll` (Al entrar en pantalla) · `load` (Al cargar la página)
- `duration` (Duración (s)): número ≥ 0.1 (de 0.1 en 0.1)
- `delay` (Retraso (s)): número ≥ 0 (de 0.1 en 0.1)
- `ease` (Curva): `suave` (Suave) · `deslizar` (Deslizar (largo y parejo)) · `spring` (Rebote (fijo)) · `springreal` (Spring (rigidez/amortiguación/masa)) · `bezier` (Cubic-bezier (editable)) · `rapido` (Rápido al inicio) · `lineal` (Lineal)
- `bx1` (Bezier x1 (0–1)): número ≥ 0 (de 0.05 en 0.05)
- `by1` (Bezier y1): número ≥ -3 (de 0.05 en 0.05)
- `bx2` (Bezier x2 (0–1)): número ≥ 0 (de 0.05 en 0.05)
- `by2` (Bezier y2): número ≥ -3 (de 0.05 en 0.05)
- `stiffness` (Rigidez): número ≥ 1 (de 10 en 10)
- `damping` (Amortiguación): número ≥ 0.1 (de 1 en 1)
- `mass` (Masa): número ≥ 0.1 (de 0.1 en 0.1)
- `distance` (Distancia (px)): número ≥ 0 (de 5 en 5)
- `angle` (Ángulo (°)): número ≥ -720 (de 5 en 5)

### `hover` — Al pasar el mouse

En: `container`, `heading`, `text`, `button`, `image`, `icon`.
Principal: `effect`. Por defecto: `{"effect":"lift","duration":0.2,"ease":"suave","bx1":0.22,"by1":1,"bx2":0.36,"by2":1,"stiffness":170,"damping":26,"mass":1,"textoFijo":"","intensidad":"","color":"#7c5cff","lineaColor":"texto","direccion":"izq","grosor":2,"separacion":0,"modo":"fundido","dirRelleno":"izq","textoCambia":"no","textoColor":"#ffffff"}`.
- `effect` (Efecto): «vacío» = apagado · `tint` (Tinte) · `lift` (Elevar) · `grow` (Agrandar) · `shrink` (Encoger) · `tilt` (Inclinar) · `glow` (Resplandor) · `bright` (Aclarar) · `underline` (Subrayado) · `color` (Color) · `soft` (Fondo suave) · `fill` (Relleno) · `bgrow` (Fondo que crece)
- `intensidad` (Intensidad): «vacío» = apagado · `suave` (Suave) · `media` (Media) · `fuerte` (Fuerte)
- `direccion` (Dirección): `izq` (Desde la izquierda) · `der` (Desde la derecha) · `centro` (Desde el centro) · `pasa` (Pasa de lado a lado (puede verse brusca con pasadas rápidas))
- `grosor` (Grosor (px)): número ≥ 1 ≤ 4 (de 1 en 1)
- `separacion` (Separación del texto (px)): número ≥ 0 ≤ 8 (de 1 en 1)
- `lineaColor` (Color de la línea): `texto` (El del texto) · `otro` (Otro color)
- `modo` (Modo): `fundido` (Fundido) · `barrido` (Barrido)
- `dirRelleno` (Dirección del barrido): `izq` (Desde la izquierda) · `der` (Desde la derecha) · `arriba` (Desde arriba) · `abajo` (Desde abajo)
- `textoCambia` (Color del texto al pasar): `no` (Sin cambio) · `si` (Cambiar)
- `textoColor` (Color del texto): color (#rrggbb, rgb(), …)
- `textoFijo` (Texto fijo): «vacío» = apagado · `si` (Sí) · `sigue` (No, que escale con el botón)
- `duration` (Duración (s)): número ≥ 0.05 (de 0.05 en 0.05)
- `ease` (Curva): `suave` (Suave) · `deslizar` (Deslizar (largo y parejo)) · `spring` (Rebote (fijo)) · `springreal` (Spring (rigidez/amortiguación/masa)) · `bezier` (Cubic-bezier (editable)) · `rapido` (Rápido al inicio) · `lineal` (Lineal)
- `bx1` (Bezier x1 (0–1)): número ≥ 0 (de 0.05 en 0.05)
- `by1` (Bezier y1): número ≥ -3 (de 0.05 en 0.05)
- `bx2` (Bezier x2 (0–1)): número ≥ 0 (de 0.05 en 0.05)
- `by2` (Bezier y2): número ≥ -3 (de 0.05 en 0.05)
- `stiffness` (Rigidez): número ≥ 1 (de 10 en 10)
- `damping` (Amortiguación): número ≥ 0.1 (de 1 en 1)
- `mass` (Masa): número ≥ 0.1 (de 0.1 en 0.1)
- `color` (Color de relleno): color (#rrggbb, rgb(), …)
- `color` (Color): color (#rrggbb, rgb(), …)
- Nota: En Firefox el texto cambia de grosor mientras escala. Ponle un fondo o un borde (así solo se mueve la caja), activa «Texto fijo» o usa «Fondo que crece».
- Nota: Necesita fondo o borde: sin ellos no hay nada que mover y el efecto no se ve. Ponle un fondo o un borde, o desactiva «Texto fijo».

### `press` — Al presionar

En: `container`, `heading`, `text`, `button`, `image`, `icon`.
Principal: `effect`. Por defecto: `{"effect":"shrink","duration":0.12,"ease":"suave"}`.
- `effect` (Efecto): «vacío» = apagado · `shrink` (Encoger) · `sink` (Hundir) · `grow` (Agrandar) · `dim` (Oscurecer) · `bright` (Aclarar)
- `duration` (Duración (s)): número ≥ 0.05 (de 0.05 en 0.05)
- `ease` (Curva): `suave` (Suave) · `deslizar` (Deslizar (largo y parejo)) · `spring` (Rebote (fijo)) · `springreal` (Spring (rigidez/amortiguación/masa)) · `bezier` (Cubic-bezier (editable)) · `rapido` (Rápido al inicio) · `lineal` (Lineal)
- `bx1` (Bezier x1 (0–1)): número ≥ 0 (de 0.05 en 0.05)
- `by1` (Bezier y1): número ≥ -3 (de 0.05 en 0.05)
- `bx2` (Bezier x2 (0–1)): número ≥ 0 (de 0.05 en 0.05)
- `by2` (Bezier y2): número ≥ -3 (de 0.05 en 0.05)
- `stiffness` (Rigidez): número ≥ 1 (de 10 en 10)
- `damping` (Amortiguación): número ≥ 0.1 (de 1 en 1)
- `mass` (Masa): número ≥ 0.1 (de 0.1 en 0.1)

### `focus` — Al enfocar (teclado)

En: `button`.
Principal: `effect`. Por defecto: `{"effect":"ring","duration":0.2,"ease":"suave","bx1":0.22,"by1":1,"bx2":0.36,"by2":1,"stiffness":170,"damping":26,"mass":1,"color":"#7c5cff"}`.
- `effect` (Efecto): «vacío» = apagado · `ring` (Anillo) · `glow` (Resplandor) · `grow` (Agrandar) · `bright` (Aclarar)
- `duration` (Duración (s)): número ≥ 0.05 (de 0.05 en 0.05)
- `ease` (Curva): `suave` (Suave) · `deslizar` (Deslizar (largo y parejo)) · `spring` (Rebote (fijo)) · `springreal` (Spring (rigidez/amortiguación/masa)) · `bezier` (Cubic-bezier (editable)) · `rapido` (Rápido al inicio) · `lineal` (Lineal)
- `bx1` (Bezier x1 (0–1)): número ≥ 0 (de 0.05 en 0.05)
- `by1` (Bezier y1): número ≥ -3 (de 0.05 en 0.05)
- `bx2` (Bezier x2 (0–1)): número ≥ 0 (de 0.05 en 0.05)
- `by2` (Bezier y2): número ≥ -3 (de 0.05 en 0.05)
- `stiffness` (Rigidez): número ≥ 1 (de 10 en 10)
- `damping` (Amortiguación): número ≥ 0.1 (de 1 en 1)
- `mass` (Masa): número ≥ 0.1 (de 0.1 en 0.1)
- `color` (Color): color (#rrggbb, rgb(), …)

### `drag` — Arrastrar

En: `container`, `heading`, `text`, `button`, `image`, `icon`.
Principal: `effect`. Por defecto: `{"effect":"libre","rebote":"medio","resbala":"medio","limite":"seccion","movil":""}`.
- `effect` (Efecto): «vacío» = apagado · `libre` (Libre (resbala y rebota)) · `iman` (Imán (vuelve a su sitio))
- `rebote` (Rebote): `suave` (Suave) · `medio` (Medio) · `mucho` (Mucho)
- `resbala` (Resbala): `nada` (Nada) · `poco` (Poco) · `medio` (Medio) · `mucho` (Mucho)
- `limite` (Hasta dónde): `seccion` (Toda su sección) · `padre` (Su contenedor)
- `movil` (Con el dedo): «vacío» = apagado · `si` (Sí) · `no` (No)
- Nota: Otra animación de este elemento ya lo mueve (parallax, ligado al scroll, paso de escena o un estado con desplazamiento): no se podrá arrastrar.

### `carrusel` — Carrusel

En: `container`.
Principal: `effect`. Por defecto: `{"effect":"tarjeta","ver":"3","asoma":"si","verMovil":"1","flechas":"si","puntos":"si"}`.
- `effect` (Efecto): «vacío» = apagado · `tarjeta` (Se para en cada tarjeta) · `libre` (Libre (se para donde sea))
- `ver` (Se ven a la vez): `centro` (1, en el centro) · `1` (1, a todo el ancho) · `2` · `3` · `4` · `propio` (Cada una su ancho)
- `verMovil` (En el teléfono): `centro` (1, en el centro) · `1` (1, a todo el ancho) · `2` · `3` · `4` · `propio` (Cada una su ancho)
- `asoma` (Asoma la siguiente): `si` (Sí) · `no` (No)
- `flechas` (Flechas): `si` (Sí) · `no` (No)
- `puntos` (Puntos): `si` (Sí) · `no` (No)
- Nota: Esto es una marquesina: no puede ser también un carrusel.
- Nota: Se ven todas a la vez, así que no hay nada que pasar. Baja "Se ven a la vez" o añade más.

### `mazo` — Mazo de cartas

En: `container`.
Principal: `effect`. Por defecto: `{"effect":"abajo","ancho":"320","rebote":"medio","botones":"si"}`.
- `effect` (Efecto): «vacío» = apagado · `abajo` (Asoman por abajo) · `lado` (Asoman por un lado) · `abanico` (Abanico)
- `ancho` (Ancho de las cartas): `propio` (Cada una el suyo) · `260` (260 px) · `320` (320 px) · `400` (400 px) · `520` (520 px)
- `rebote` (Rebote): `suave` (Suave) · `medio` (Medio) · `mucho` (Mucho)
- `botones` (Botones): `si` (Sí) · `no` (No)
- Nota: Esto ya es una marquesina o un carrusel: no puede ser también un mazo.
- Nota: Un mazo necesita al menos dos cosas dentro.

### `filtro` — Galería con filtro

En: `container`.
Principal: `effect`. Por defecto: `{"effect":"fundido","vel":"medio","rebote":"suave"}`.
- `effect` (Al entrar y salir): «vacío» = apagado · `fundido` (Se funden) · `sube` (Se funden y suben)
- `vel` (Velocidad): `rapido` (Rápida) · `medio` (Medio) · `lento` (Lenta)
- `rebote` (Rebote): `suave` (Sin rebote) · `medio` (Poco) · `mucho` (Mucho)
- `todos` (Botón de todos): texto (ej. «Todos»)
- Nota: Esto ya es una marquesina, un carrusel, un mazo o tiene lo de dentro superpuesto: no puede ser también una galería con filtro.
- Nota: Falta ponerle categoría a lo de dentro: selecciona cada cosa y, en Animación, escribe su categoría. Cada categoría distinta sale como un botón.

### `acordeon` — Acordeón (preguntas)

En: `container`.
Principal: `effect`. Por defecto: `{"effect":"una","primera":"si","icono":"flecha","vel":"medio"}`.
- `effect` (Abiertas a la vez): «vacío» = apagado · `una` (Solo una) · `varias` (Varias)
- `primera` (Al cargar): `si` (La primera abierta) · `no` (Todas cerradas)
- `icono` (Icono): `flecha` (Flecha) · `mas` (Más / menos) · `nada` (Ninguno)
- `vel` (Velocidad): `rapido` (Rápida) · `medio` (Medio) · `lento` (Lenta)
- Nota: Esto ya es una marquesina, un carrusel, un mazo, una galería con filtro o tiene lo de dentro superpuesto: no puede ser también un acordeón.
- Nota: Dentro hacen falta cajas (contenedores) con la pregunta primero (un título o un texto) y la respuesta después.

### `agrandar` — Tarjetas ampliables

En: `container`.
Principal: `effect`. Por defecto: `{"effect":"normal","vel":"medio"}`.
- `effect` (Ancho al abrir): «vacío» = apagado · `normal` (Detalle (640 px)) · `ancha` (Panorámica (960 px))
- `vel` (Velocidad): `rapido` (Rápida) · `medio` (Medio) · `lento` (Lenta)
- Nota: Usa una lista de contenedores o imágenes sin otro efecto que controle su posición.

### `pestanas` — Pestañas

En: `container`.
Principal: `effect`. Por defecto: `{"effect":"linea","vel":"medio"}`.
- `effect` (Botones): «vacío» = apagado · `linea` (Con rayita debajo) · `pildoras` (Píldoras)
- `vel` (Velocidad): `rapido` (Rápida) · `medio` (Medio) · `lento` (Lenta)
- Nota: Esto ya es una marquesina, un carrusel, un mazo, una galería con filtro, un acordeón o tiene lo de dentro superpuesto: no puede tener también pestañas.
- Nota: Hacen falta al menos dos cajas (contenedores) dentro, cada una con su nombre primero (un título o un texto) y su contenido después.

### `historia` — Historia al hacer scroll

En: `container`.
Principal: `effect`. Por defecto: `{"effect":"apila","iman":"no"}`.
- `effect` (Cómo se cuenta): «vacío» = apagado · `apila` (Tarjetas que se apilan) · `fija` (Foto fija y pasos) · `destapa` (Foto que se destapa)
- `iman` (Se asienta en cada paso): `no` (No) · `si` (Sí)
- Nota: Esta caja ya coloca a sus hijos de otra forma (carrusel, mazo, filtro, acordeón, pestañas o superpuestos): la historia no se aplica.
- Nota: Cada cosa de dentro es un paso: una caja con la foto primero y el texto después. Hacen falta al menos dos.

### `tresd` — 3D

En: `container`, `image`, `icon`.
Principal: `effect`. Por defecto: `{"effect":"raton","fuerza":"media","lado":"izquierda"}`.
- `effect` (Efecto): «vacío» = apagado · `fija` (Inclinada fija) · `raton` (Se inclina hacia el ratón) · `scroll` (Se endereza con el scroll) · `entra` (Entra girando)
- `fuerza` (Intensidad): `suave` (Suave) · `media` (Media) · `fuerte` (Fuerte)
- `lado` (Hacia): `izquierda` (La izquierda) · `derecha` (La derecha)
- Nota: En tarjetas con texto solo se ofrece «Se inclina hacia el ratón»: girar texto en 3D lo deja algo blando (en Firefox se nota un poco al moverse). En fotos e iconos están los cuatro.
- Nota: Esto ya se mueve con Arrastrar, parallax, ligado al scroll, un paso de escena o (si entra girando) Al aparecer: se pisarían, así que el 3D no se aplica.

### `filtroitem` — Categoría del filtro

En: `container`, `heading`, `text`, `button`, `image`, `icon`. Solo en hijos directos de una galería con filtro (`filtro`).
Principal: `cats`. Por defecto: `{}`.
- `cats` (Categorías): texto (ej. «Web, Logos»)

### `text` — Animación de texto

En: `heading`, `text`, `button`.
Principal: `mode`. Por defecto: `{"mode":"words","effect":"up","trigger":"scroll","duration":0.7,"delay":0,"stagger":0.06,"ease":"suave","bx1":0.22,"by1":1,"bx2":0.36,"by2":1,"stiffness":170,"damping":26,"mass":1,"distance":30,"angle":-90}`.
- `mode` (Partir por): «vacío» = apagado · `words` (Palabras) · `chars` (Letras) · `lines` (Por línea (mis saltos)) · `linesm` (Por línea (medida))
- `effect` (Efecto): `fade` (Aparecer (fade)) · `up` (Subir) · `down` (Bajar) · `left` (Desde la izquierda) · `right` (Desde la derecha) · `zoom` (Zoom) · `blur` (Desenfoque) · `flip` (Voltear) · `rotate` (Rotar)
- `trigger` (Se dispara): `scroll` (Al entrar en pantalla) · `load` (Al cargar la página)
- `stagger` (Cascada (s)): número ≥ 0 (de 0.01 en 0.01)
- `duration` (Duración (s)): número ≥ 0.1 (de 0.1 en 0.1)
- `delay` (Retraso (s)): número ≥ 0 (de 0.1 en 0.1)
- `ease` (Curva): `suave` (Suave) · `deslizar` (Deslizar (largo y parejo)) · `spring` (Rebote (fijo)) · `springreal` (Spring (rigidez/amortiguación/masa)) · `bezier` (Cubic-bezier (editable)) · `rapido` (Rápido al inicio) · `lineal` (Lineal)
- `bx1` (Bezier x1 (0–1)): número ≥ 0 (de 0.05 en 0.05)
- `by1` (Bezier y1): número ≥ -3 (de 0.05 en 0.05)
- `bx2` (Bezier x2 (0–1)): número ≥ 0 (de 0.05 en 0.05)
- `by2` (Bezier y2): número ≥ -3 (de 0.05 en 0.05)
- `stiffness` (Rigidez): número ≥ 1 (de 10 en 10)
- `damping` (Amortiguación): número ≥ 0.1 (de 1 en 1)
- `mass` (Masa): número ≥ 0.1 (de 0.1 en 0.1)
- `distance` (Distancia (px)): número ≥ 0 (de 5 en 5)
- `angle` (Ángulo (°)): número ≥ -720 (de 5 en 5)

### `stagger` — Cascada de hijos

En: `section`, `container`.
Principal: `effect`. Por defecto: `{"effect":"up","trigger":"scroll","duration":0.7,"delay":0,"step":0.12,"ease":"suave","bx1":0.22,"by1":1,"bx2":0.36,"by2":1,"stiffness":170,"damping":26,"mass":1,"distance":40,"angle":-90}`.
- `effect` (Efecto): «vacío» = apagado · `fade` (Aparecer (fade)) · `up` (Subir) · `down` (Bajar) · `left` (Desde la izquierda) · `right` (Desde la derecha) · `zoom` (Zoom) · `blur` (Desenfoque) · `flip` (Voltear) · `rotate` (Rotar)
- `recorrido` (Recorrido): «vacío» = apagado · `ancho` (Todo su ancho)
- `orden` (Orden): «vacío» = apagado · `pagina` (En el orden de la página)
- `trigger` (Se dispara): `scroll` (Al entrar en pantalla) · `load` (Al cargar la página)
- `step` (Cascada entre hijos (s)): número ≥ 0 (de 0.01 en 0.01)
- `duration` (Duración (s)): número ≥ 0.1 (de 0.1 en 0.1)
- `delay` (Retraso (s)): número ≥ 0 (de 0.1 en 0.1)
- `ease` (Curva): `suave` (Suave) · `deslizar` (Deslizar (largo y parejo)) · `spring` (Rebote (fijo)) · `springreal` (Spring (rigidez/amortiguación/masa)) · `bezier` (Cubic-bezier (editable)) · `rapido` (Rápido al inicio) · `lineal` (Lineal)
- `bx1` (Bezier x1 (0–1)): número ≥ 0 (de 0.05 en 0.05)
- `by1` (Bezier y1): número ≥ -3 (de 0.05 en 0.05)
- `bx2` (Bezier x2 (0–1)): número ≥ 0 (de 0.05 en 0.05)
- `by2` (Bezier y2): número ≥ -3 (de 0.05 en 0.05)
- `stiffness` (Rigidez): número ≥ 1 (de 10 en 10)
- `damping` (Amortiguación): número ≥ 0.1 (de 1 en 1)
- `mass` (Masa): número ≥ 0.1 (de 0.1 en 0.1)
- `distance` (Distancia (px)): número ≥ 0 (de 5 en 5)
- `angle` (Ángulo (°)): número ≥ -720 (de 5 en 5)

### `parallax` — Parallax (scroll)

En: `section`, `container`, `heading`, `text`, `button`, `image`, `icon`.
Principal: `effect`. Por defecto: `{"effect":"y","amount":60}`.
- `effect` (Dirección): «vacío» = apagado · `y` (Vertical) · `x` (Horizontal)
- `amount` (Recorrido (px, negativo = más rápido)): número ≥ -2000 (de 5 en 5)

### `scrolllink` — Ligado al scroll

En: `section`, `container`, `heading`, `text`, `button`, `image`, `icon`.
Principal: `effect`. Por defecto: `{"effect":"fade-in","amount":20,"start":0,"end":50}`.
- `effect` (Efecto): «vacío» = apagado · `fade-in` (Aparecer (opacidad 0 → 1)) · `fade-out` (Desaparecer (opacidad 1 → 0)) · `zoom-in` (Crecer hasta su tamaño) · `zoom-out` (Encoger) · `rotate` (Girar hasta enderezarse)
- `amount` (Intensidad (% de tamaño / grados)): número ≥ -360 (de 5 en 5)
- `start` (Empieza (% del recorrido)): número ≥ 0 (de 5 en 5)
- `end` (Termina (% del recorrido)): número ≥ 0 (de 5 en 5)

### `scene` — Escena por scroll

En: `section`.
Principal: `steps`. Por defecto: `{"steps":"3","length":4,"transition":40}`.
- `steps` (Pasos): «vacío» = apagado · `2` (2 pasos) · `3` (3 pasos) · `4` (4 pasos)
- `length` (Duración (pantallas de scroll)): número ≥ 1 (de 0.5 en 0.5)
- `transition` (Transición (% del tramo)): número ≥ 20 ≤ 80 (de 5 en 5)
- `top` (Espacio arriba (px, vacío = medir el navbar)): número ≥ 0 (de 5 en 5)

### `scenestep` — Paso de escena

En: `container`, `heading`, `text`, `button`, `image`, `icon`. Solo en hijos directos de una sección con escena (`scene`).
Principal: `effect`. Por defecto: `{"effect":"in","step":2,"move":"up","distance":40}`.
- `effect` (Qué hace): «vacío» = apagado · `in` (Aparece en el paso) · `out` (Se va en el paso) · `inout` (Aparece y se va en el siguiente)
- `step` (Paso): número ≥ 1 (de 1 en 1)
- `move` (Movimiento): «vacío» = apagado · `up` (Subir) · `down` (Bajar) · `left` (Izquierda) · `right` (Derecha) · `zoom` (Zoom)
- `distance` (Distancia (px) o zoom (%)): número ≥ 0 (de 5 en 5)

### `variants` — Estados (variants)

En: `section`, `container`, `heading`, `text`, `button`, `image`, `icon`.
Es una LISTA de estados: `[ { "name": "Encima", "trigger": "hover", "duration": 0.3, "props": { "y": -6, "opacity": 0.9 } } ]`.
- `trigger`: `hover` · `press` · `focus` · `click` · `load` · `scroll` (`focus` solo en botones)
- tiempos: `duration`, `delay`, `ease`, `bx1`, `by1`, `bx2`, `by2`, `stiffness`, `damping`, `mass`
- `props` (lo que cambia): `opacity`, `x`, `y`, `scale`, `rotate`, `blur`, `brightness`, `color`, `bg`, `borderColor`, `radius`, `shadow`. Recuerda la regla del texto: `scale` y `rotate` solo en fotos, iconos o cajas sin texto.

## Bloques del editor (para partir de ellos)

Con un script de Node: `createBlock(id, variante)` (`src/blocks/index.js`) devuelve una sección entera ya con el tema, y `huecosDe(seccion)` (`src/core/plan.js`) sus nodos editables (títulos, textos, botones, fotos) en el orden de abajo. Para meter una animación de layout (filtro, carrusel, mazo…) en un bloque, ponla en el **contenedor** que agrupa sus tarjetas o fotos (lo marca → abajo).

### `aviso`
- `oscuro`: 1 texto, 1 botón
- `claro`: 1 texto, 1 botón

### `navbar`
- `claro`: 1 texto, 5 botón
- `oscuro`: 1 texto, 5 botón
- `centrado`: 1 texto, 4 botón
- `boton`: 1 texto, 4 botón

### `hero` — ancla `#inicio`
- `oscuro`: 1 título, 1 texto, 1 botón
- `claro`: 2 texto, 1 título, 2 botón
- `dividido`: 1 título, 1 texto, 1 botón, 1 foto
- `fondo`: 1 título, 1 texto, 1 botón
- `foto`: 3 texto, 1 título, 2 botón
- `reserva`: 9 texto, 1 título, 1 botón → «Reserva» (4 dentro)
- `degradado`: 1 título, 1 texto, 1 botón

### `manifiesto`
- `claro`: 8 texto → «Datos» (3 dentro)
- `oscuro`: 8 texto → «Datos» (3 dentro)

### `services` — ancla `#servicios`
- `tarjetas`: 4 título, 3 texto → «Grid» (3 dentro)
- `iconos`: 4 título, 3 texto → «Grid» (3 dentro)
- `oscuro`: 4 título, 3 texto → «Grid» (3 dentro)
- `lista`: 4 título, 6 texto

### `carta` — ancla `#carta`
- `claro`: 1 foto, 18 texto, 1 título, 2 botón → «Carta» (3 dentro), «Grupos» (2 dentro), «Grupo» (4 dentro), «Grupo» (3 dentro)
- `oscuro`: 1 foto, 18 texto, 1 título, 2 botón → «Carta» (3 dentro), «Grupos» (2 dentro), «Grupo» (4 dentro), «Grupo» (3 dentro)

### `producto` — ancla `#tienda`
- `claro`: 1 foto, 9 texto, 1 título, 1 botón → «Detalles» (3 dentro)
- `oscuro`: 1 foto, 9 texto, 1 título, 1 botón → «Detalles» (3 dentro)

### `gallery`
- `cuadricula`: 1 título, 6 foto → «Grid» (6 dentro)
- `destacada`: 1 título, 5 foto → «Grid» (5 dentro)
- `fila`: 1 título, 4 foto → «Grid» (4 dentro)
- `filtro`: 1 título, 6 foto → «Grid» (6 dentro)
- `oscura`: 1 título, 3 foto → «Grid» (3 dentro)

### `testimonials`
- `tarjetas`: 1 título, 9 texto → «Grid» (3 dentro)
- `cita`: 2 texto
- `avatares`: 1 título, 3 foto, 6 texto → «Grid» (3 dentro)
- `nota`: 1 título, 8 texto → «Grid» (3 dentro)
- `oscuro`: 1 título, 6 texto → «Grid» (2 dentro)

### `pricing` — ancla `#precios`
- `tres`: 1 título, 15 texto, 3 botón → «Grid» (3 dentro), «Ventajas» (3 dentro), «Ventajas» (3 dentro), «Ventajas» (3 dentro)
- `dos`: 1 título, 8 texto, 2 botón → «Grid» (2 dentro), «Ventajas» (2 dentro), «Ventajas» (2 dentro)
- `oscuro`: 1 título, 13 texto, 3 botón → «Grid» (3 dentro), «Ventajas» (2 dentro), «Ventajas» (3 dentro), «Ventajas» (2 dentro)
- `lista`: 4 título, 6 texto

### `tabs`
- `linea`: 4 título, 6 texto → «Pestañas» (3 dentro)
- `foto`: 4 título, 6 texto, 3 foto → «Pestañas» (3 dentro)

### `faq` — ancla `#preguntas`
- `claro`: 4 título, 3 texto → «Preguntas» (3 dentro)
- `oscuro`: 4 título, 3 texto → «Preguntas» (3 dentro)

### `locales` — ancla `#locales`
- `claro`: 17 texto, 1 título, 2 foto, 4 botón → «Lista de locales» (2 dentro), «Datos» (4 dentro), «Horarios» (3 dentro), «Datos» (4 dentro), «Horarios» (3 dentro)
- `oscuro`: 17 texto, 1 título, 2 foto, 4 botón → «Lista de locales» (2 dentro), «Datos» (4 dentro), «Horarios» (3 dentro), «Datos» (4 dentro), «Horarios» (3 dentro)

### `scene`
- `apiladas`: 9 texto, 5 título, 4 foto → «Historia» (4 dentro)
- `fija`: 9 texto, 5 título, 4 foto → «Historia» (4 dentro)
- `destapa`: 9 texto, 5 título, 4 foto → «Historia» (4 dentro)
- `textos`: 3 título, 1 botón
- `imagenes`: 1 texto, 2 foto

### `marquesina` (no está en la guía de chat)
- `contornoClaro`: 5 texto
- `contornoOscuro`: 5 texto
- `cintaClaro`: 10 texto
- `cintaOscuro`: 10 texto
- `logosClaro`: solo iconos
- `logosOscuro`: solo iconos

### `contact` — ancla `#contacto`
- `simple`: 1 título, 1 texto, 1 botón
- `tarjeta`: 1 título, 2 texto, 1 botón
- `dividido`: 1 título, 4 texto, 1 botón → «Datos» (4 dentro)
- `franja`: 1 título, 1 botón
- `oscuro`: 1 título, 1 texto, 1 botón

### `footer`
- `simple`: 2 texto
- `columnas`: 6 texto, 3 botón
- `centrado`: 2 texto, 3 botón
- `gigante`: 9 texto → «Columnas» (3 dentro)
- `minimo`: 1 texto

El orden exacto de los huecos de cada variante (y su texto de ejemplo) está en `docs/guia-ia.md`, «Bloques, variantes y huecos».

## Iconos

`zap`, `heart`, `star`, `shield`, `check`, `clock`, `phone`, `mail`, `map-pin`, `user`, `users`, `house`, `settings`, `wrench`, `rocket`, `gem`, `gift`, `shopping-cart`, `credit-card`, `camera`, `image`, `search`, `arrow-right`, `message-circle`, `globe`, `eye`, `award`, `calendar`, `arrow-up`, `sun`, `moon`, `flame`, `lock`, `thumbs-up`, `music`, `coffee`, `scissors`, `paintbrush`, `palette`, `smartphone`, `sparkles`

## Ejemplo completo (valida sin avisos)

Hero oscuro con entrada en cascada y un acordeón de preguntas. Ejemplos grandes: `docs/landing-candela.json` (todo el editor) y las demos `docs/demo-*.html` (sus generadores en `tools/gen-demo-*.mjs`).

```json
{
  "app": "editor-landings",
  "version": 1,
  "page": {
    "id": "pagina",
    "type": "page",
    "name": "Página",
    "content": {
      "title": "Café Almendro",
      "lang": "es",
      "smoothScroll": true
    },
    "styles": {
      "base": {
        "fontFamily": "system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif"
      },
      "mobile": {}
    },
    "animation": null,
    "children": [
      {
        "id": "inicio",
        "type": "section",
        "name": "Hero",
        "content": {
          "anchor": "inicio"
        },
        "styles": {
          "base": {
            "display": "flex",
            "flexDirection": "column",
            "alignItems": "center",
            "gap": "24px",
            "padding": "120px 24px",
            "background": "#0c0c0e",
            "color": "#f2efe8",
            "textAlign": "center"
          },
          "mobile": {
            "padding": "72px 20px"
          }
        },
        "animation": {
          "stagger": {
            "effect": "up",
            "step": 0.12
          }
        },
        "children": [
          {
            "id": "titulo",
            "type": "heading",
            "name": "Título",
            "content": {
              "text": "Café de especialidad",
              "level": 1
            },
            "styles": {
              "base": {
                "fontFamily": "\"Iowan Old Style\", \"Palatino Linotype\", Palatino, Georgia, serif",
                "fontWeight": "500",
                "fontSize": "56px",
                "lineHeight": "1.08",
                "letterSpacing": "-0.02em",
                "margin": "0"
              },
              "mobile": {
                "fontSize": "38px"
              }
            },
            "animation": null,
            "children": []
          },
          {
            "id": "sub",
            "type": "text",
            "name": "Subtítulo",
            "content": {
              "text": "Tostado aquí, servido sin prisa."
            },
            "styles": {
              "base": {
                "fontSize": "20px",
                "lineHeight": "1.6",
                "margin": "0",
                "maxWidth": "560px"
              },
              "mobile": {
                "fontSize": "17px"
              }
            },
            "animation": null,
            "children": []
          },
          {
            "id": "cta",
            "type": "button",
            "name": "Botón",
            "content": {
              "text": "Ver la carta",
              "href": "#carta"
            },
            "styles": {
              "base": {
                "display": "inline-block",
                "width": "fit-content",
                "padding": "14px 28px",
                "borderRadius": "999px",
                "background": "#a68a56",
                "color": "#0c0c0e",
                "textDecoration": "none"
              },
              "mobile": {}
            },
            "animation": {
              "hover": {
                "effect": "tint"
              }
            },
            "children": []
          }
        ]
      },
      {
        "id": "carta",
        "type": "section",
        "name": "Preguntas",
        "content": {
          "anchor": "carta"
        },
        "styles": {
          "base": {
            "display": "flex",
            "flexDirection": "column",
            "gap": "16px",
            "padding": "96px 24px",
            "background": "#f7f5f0",
            "color": "#111111"
          },
          "mobile": {
            "padding": "64px 20px"
          }
        },
        "animation": null,
        "children": [
          {
            "id": "h2",
            "type": "heading",
            "name": "Título",
            "content": {
              "text": "Preguntas",
              "level": 2
            },
            "styles": {
              "base": {
                "fontFamily": "\"Iowan Old Style\", \"Palatino Linotype\", Palatino, Georgia, serif",
                "fontWeight": "500",
                "fontSize": "38px",
                "lineHeight": "1.15",
                "letterSpacing": "-0.015em",
                "margin": "0",
                "textAlign": "center"
              },
              "mobile": {
                "fontSize": "30px"
              }
            },
            "animation": {
              "appear": {
                "effect": "up"
              }
            },
            "children": []
          },
          {
            "id": "faq",
            "type": "container",
            "name": "Acordeón",
            "content": {},
            "styles": {
              "base": {
                "display": "flex",
                "flexDirection": "column",
                "width": "100%",
                "maxWidth": "720px",
                "margin": "0 auto"
              },
              "mobile": {}
            },
            "animation": {
              "acordeon": {
                "effect": "una",
                "primera": "si",
                "icono": "flecha",
                "vel": "medio"
              }
            },
            "children": [
              {
                "id": "p1",
                "type": "container",
                "name": "Pregunta 1",
                "content": {},
                "styles": {
                  "base": {
                    "display": "flex",
                    "flexDirection": "column",
                    "gap": "10px",
                    "padding": "18px 0",
                    "borderBottom": "1px solid #d9d6cf"
                  },
                  "mobile": {}
                },
                "animation": null,
                "children": [
                  {
                    "id": "p1q",
                    "type": "heading",
                    "name": "Pregunta",
                    "content": {
                      "text": "¿Abren los domingos?",
                      "level": 3
                    },
                    "styles": {
                      "base": {
                        "fontFamily": "\"Iowan Old Style\", \"Palatino Linotype\", Palatino, Georgia, serif",
                        "fontWeight": "500",
                        "fontSize": "22px",
                        "lineHeight": "1.25",
                        "letterSpacing": "-0.005em",
                        "margin": "0"
                      },
                      "mobile": {
                        "fontSize": "20px"
                      }
                    },
                    "animation": null,
                    "children": []
                  },
                  {
                    "id": "p1r",
                    "type": "text",
                    "name": "Respuesta",
                    "content": {
                      "text": "Sí, de 8:00 a 14:00."
                    },
                    "styles": {
                      "base": {
                        "margin": "0",
                        "lineHeight": "1.6"
                      },
                      "mobile": {}
                    },
                    "animation": null,
                    "children": []
                  }
                ]
              },
              {
                "id": "p2",
                "type": "container",
                "name": "Pregunta 2",
                "content": {},
                "styles": {
                  "base": {
                    "display": "flex",
                    "flexDirection": "column",
                    "gap": "10px",
                    "padding": "18px 0",
                    "borderBottom": "1px solid #d9d6cf"
                  },
                  "mobile": {}
                },
                "animation": null,
                "children": [
                  {
                    "id": "p2q",
                    "type": "heading",
                    "name": "Pregunta",
                    "content": {
                      "text": "¿Tienen opciones sin lactosa?",
                      "level": 3
                    },
                    "styles": {
                      "base": {
                        "fontFamily": "\"Iowan Old Style\", \"Palatino Linotype\", Palatino, Georgia, serif",
                        "fontWeight": "500",
                        "fontSize": "22px",
                        "lineHeight": "1.25",
                        "letterSpacing": "-0.005em",
                        "margin": "0"
                      },
                      "mobile": {
                        "fontSize": "20px"
                      }
                    },
                    "animation": null,
                    "children": []
                  },
                  {
                    "id": "p2r",
                    "type": "text",
                    "name": "Respuesta",
                    "content": {
                      "text": "Sí: leche de almendra y de avena."
                    },
                    "styles": {
                      "base": {
                        "margin": "0",
                        "lineHeight": "1.6"
                      },
                      "mobile": {}
                    },
                    "animation": null,
                    "children": []
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  }
}
```
