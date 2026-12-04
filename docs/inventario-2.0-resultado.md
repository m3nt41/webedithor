# Inventario del modo Pro (2.0): resultado

Marcado por m3nt41 el 2026-12-04 en `docs/inventario-2.0.html`. Coincide al 100 % con las sugerencias de esa página; quedan por confirmar los casos dudosos de abajo. Nada se borra: lo "Escondido" sigue en el modo Completo.

## ✔ Pro (72)
- **Entradas y tiempos:** ap-fade (Fundido) · ap-load (Disparo "al cargar la página") · cu-presets (Curvas con nombre)
- **Texto y cascada:** tx-palabras (Por palabras) · tx-lineas (Por líneas) · ca-hijos (Cascada de hijos)
- **Hover:** ho-lift (Elevar) · ho-underline (Subrayado) · ho-color (Color) · ho-soft (Fondo suave) · ho-fill (Relleno) · ho-tint (Tinte) · ho-recom (Botón "Recomendados")
- **Presionar y foco:** pr-press (Al presionar) · pr-focus (Al enfocar con teclado)
- **Scroll:** sc-sticky (Se queda pegado) · sc-escena (Escenas por scroll)
- **Movimiento avanzado:** mv-carrusel (Carrusel) · mv-mazo (Mazo de cartas) · mv-filtro (Galería con filtro) · mv-acordeon (Acordeón) · mv-pestanas (Pestañas) · mv-3draton (3D hacia el ratón) · mv-marquesina (Marquesina)
- **Bloques (los 17):** aviso · navbar · hero · manifiesto · services · carta · producto · gallery · testimonials · pricing · tabs · faq · locales · scene · marquesina · contact · footer
- **Elementos:** sección vacía · contenedor · título · texto · botón · imagen · icono
- **Funciones especiales:** fx-superponer (Superponer) · fx-reserva (Reserva rápida por WhatsApp) · fx-waflotante (Botón flotante de WhatsApp) · fx-menumovil (Menú hamburguesa en móvil)
- **Estilo:** es-boton (Estilo, forma y tamaño de botón) · es-sombra (Sombra con presets) · es-fondo (Imagen de fondo) · es-proporcion (Proporción de imágenes) · es-mover (Mover: flechas y 9 puntos)
- **Herramientas:** he-tiradores · he-copiar (copiar efectos) · he-capas · he-buscador · he-movil · he-vista (vista previa) · he-undo · he-json · he-export · he-idioma
- **Página:** pa-estilo (Estilo de página) · pa-letras (Letras propias) · pa-seo (SEO)
- **IA:** ia-enlace (Copiar instrucción con enlace) · ia-pegar (Pegar plan o JSON)

## ↻ Rehacer (3)
- ap-slide: Subir / bajar / izquierda / derecha (será la entrada C de `docs/comparar-aparecer.html`)
- sc-parallax: Parallax
- ia-panel: Panel de IA a la derecha (la IA que conversa, de pago)

## 👁 Escondida, solo en Completo (28)
- **Entradas:** ap-zoom (Zoom) · ap-blur (Desenfoque) · ap-flip (Voltear) · ap-rotate (Rotar)
- **Curvas y tiempos:** cu-bezier (Cubic-bezier editable) · cu-spring (Spring real) · cu-tiempos (Duración, retraso y distancia a mano)
- **Texto:** tx-letras (Por letras) · tx-efectos (Efectos por pieza)
- **Hover:** ho-grow (Agrandar) · ho-shrink (Encoger) · ho-tilt (Inclinar) · ho-glow (Resplandor) · ho-bright (Aclarar) · ho-bgrow (Fondo que crece) · ho-textofijo (Opción "Texto fijo")
- **Estados y scroll:** pr-variants (Estados) · sc-ligado (Ligado al scroll) · sc-suave (Scroll suave)
- **Movimiento:** mv-arrastrar (Arrastrar) · mv-3dotros (los otros 3 modos 3D)
- **Funciones y estilo:** fx-curva (Texto en círculo) · es-sombra-pers (Sombra personalizada) · es-celda (Cuadrícula y bordes por lado) · es-css (Campos de CSS detallados)
- **IA:** ia-guia (Copiar guía para IA)
- **Por hacer (Etapa 9):** pe-cursor (Cursor personalizado) · pe-transiciones (Transiciones entre páginas)

## Decisiones sobre las 4 dudas (m3nt41, 2026-12-04)
Las propuso Claude y m3nt41 las aprobó. Se revisarán a ojo cuando exista el interruptor Pro: se le enseñan mazo, imán y texto en círculo en una página, y lo que no le convenza se esconde.
- **Mazo:** en Pro **sin el modo Abanico** ("algo raro" con las flechas). "Por abajo" y "por un lado" sí entran.
- **Arrastrar:** en Pro **solo el modo Imán** (vuelve a su sitio con rebote, como en Candela). El modo Libre queda escondido.
- **Texto en círculo:** **pasa al Pro** (es decorativo, no se mueve y no choca con la regla del texto).
- **Curvas editables (cubic-bezier y spring):** **escondidas**; en Pro cada receta trae su curva afinada.

Cuentas finales: 73 en Pro (72 + texto en círculo; mazo sin Abanico y arrastrar solo Imán), 3 a rehacer y 27 escondidas (arrastrar Libre, Abanico y el resto). Todo es reversible: esconder o mostrar es cambiar una lista.
