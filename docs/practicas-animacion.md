# Prácticas modernas de animación (investigación del 2026-11-30) y qué se aplica aquí

## El problema de Firefox es de Firefox
- [Bug 1673225](https://bugzilla.mozilla.org/show_bug.cgi?id=1673225): sigue abierto y sin asignar. Firefox no usa suavizado RGB en el texto durante las animaciones: justo lo que medimos.
- [Bug 2056306](https://bugzilla.mozilla.org/show_bug.cgi?id=2056306): texto borroso que se quedaba así al terminar. Arreglado en Firefox 154. Se reproducía al 100 % de escala; no es el nuestro.

## Lo que coinciden en decir las fuentes
| Tema | Recomendación | Fuente | Aquí |
|---|---|---|---|
| Hover | capa del 8 %; color, no tamaño | [tokens M3 en Flutter](https://flutter.googlesource.com/mirrors/flutter/+/c83f80b2367baf0560fd9c73553a10b2fc51df5b/dev/tools/gen_defaults/data/state.json) | Tinte (8 %; Automática sube a 16 % en botones oscuros, a ojo de m3nt41) |
| Presionar | escala 0.95–0.98, 100–160 ms | [Kowalski](https://raw.githubusercontent.com/emilkowalski/skills/main/skills/review-animations/STANDARDS.md) | 0.98, 120 ms |
| Cada control | hover + presionar + foco visible | [Chrome](https://developer.chrome.com/docs/modern-web-guidance/guides/user-experience/natural-interactions) | botón "Efectos recomendados" |
| Táctil | hover solo con `hover: hover` | Kowalski | ronda 2 |
| Curvas | ease-out; nunca ease-in en interfaz | Kowalski | "Suave" ya es ease-out fuerte |
| Cascada | 30–80 ms entre elementos | Kowalski | texto 60 ms; hijos 120 ms (a decidir) |
| Zoom de entrada | desde 0.9 o más | [Kowalski, 7 consejos](https://emilkowal.ski/ui/7-practical-animation-tips) | hoy 0.8 (a decidir) |
| Duración | interfaz < 300 ms | Kowalski | hovers 150–200 ms. Las entradas de landing (0,8 s) no son interfaz repetida |
| Reducir movimiento | quitar desplazamientos, conservar fundidos | Kowalski | hoy se quita todo (a decidir) |

## Por decidir con m3nt41 (no se toca sin verlo a ojo)
1. Zoom de entrada desde 0.92 en vez de 0.8; Rotar desde −8° en vez de −90°.
2. Cascada de hijos a 80 ms en vez de 120.
3. Con "reducir movimiento", dejar el fundido en lugar de quitar toda la entrada.
4. Que los botones de los bloques nazcan con los efectos recomendados.
