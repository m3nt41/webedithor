# Por qué las animaciones se veían raras en Firefox (2026-11-30)

**Causa, medida en el Firefox de m3nt41 (visible, con GPU, pantalla a 125 %):** en reposo el texto se dibuja con ClearType (bordes de color).
Mientras se anima `transform`, `translate`, `scale` o `rotate`, Firefox lo pasa a suavizado **gris**; al parar vuelve a ClearType de golpe.
Es un cambio de grosor al empezar y otro al acabar. Los bancos anteriores no lo veían porque Firefox headless pinta por software.

Cómo se midió: transición de 6 s, capturas de la ventana real cada 100 ms, "nitidez" = energía de bordes del texto (147 en reposo).

| Se anima | Nitidez durante | Al acabar |
|---|---|---|
| `translateY`, `translate`, `rotate` sobre el texto | 81–94 | salta a 147 |
| `scale` sobre el texto | parecida, pero con letras que tiemblan | salta (525 px) |
| + `will-change`, `opacity:.999`, `filter`, `mask`, `backface-visibility`, en el nodo o en un `<span>` | igual de mal | salta |
| `::before` (scale / rotate) | **147** | nada |
| `top` | 147, pero a saltos de píxel: **tiembla a ojo, descartado** | nada |
| `box-shadow`, `color`, `background-color` | sin cambio de suavizado | nada |
| `opacity` | gris, pero en el mismo píxel | **0 px bruscos** |

**Qué se hizo**
- `animations/capa.js`: en botones y textos con fondo o borde se mueve un `::before`, nunca el texto (hover, presionar y enfocar).
- Elevar y Hundir siguen con `transform` como antes: se probó `top` (nitidez perfecta) y m3nt41 vio temblar el texto. **La nitidez medida no
  decide sola: un desplazamiento suave y algo gris se ve mejor que uno nítido a saltos.**
- `animations/estados.js`: `transition` solo con lo que cambia, sin duplicar.
- Entradas: el movimiento dura la mitad y el fundido (lineal) toda la duración: el cambio de suavizado ocurre con el texto a media opacidad
  (227 px frente a 522 px a opacidad completa) y el final no salta. Curva, distancias y ángulos: los de siempre.

**Lo que no se puede quitar con CSS:** un texto SIN fondo ni borde con Agrandar/Encoger/Inclinar, una tarjeta entera que escala, y los
"Estados" que mueven o escalan (los controla el usuario) siguen cambiando de suavizado. Alternativas: Subrayado, Color, Fondo suave, Fondo que crece.

Comparador: `docs/comparar-animaciones.html` (antes / ahora, con cámara lenta). Capturador: `tools/nitidez/capturar.ps1`.
