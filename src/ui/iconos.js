// Iconos de línea fina compartidos (barra del editor y barra de la Vista previa), 18px, stroke="currentColor".
export const ico = (d) => `<svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const SVG_ESCRITORIO = ico('<rect x="2" y="2.5" width="14" height="9.5" rx="1.2"/><path d="M9 12v3M5.8 15.5h6.4"/>');
export const SVG_MOVIL = ico('<rect x="5" y="1.8" width="8" height="14.4" rx="2"/><path d="M8 13.7h2"/>');
export const SVG_OJO = ico('<path d="M1.5 9S4.3 4 9 4s7.5 5 7.5 5-2.8 5-7.5 5S1.5 9 1.5 9Z"/><circle cx="9" cy="9" r="2.2"/>');
// Tiradores de espaciado: un cuadro con dos asas (arriba y a la derecha)
export const SVG_TIRADORES = ico('<rect x="2.5" y="2.5" width="13" height="13" rx="1.5" stroke-dasharray="2 2"/><rect x="6" y="6" width="6" height="6" rx="1"/>');
export const SVG_REINICIAR = ico('<path d="M15 9a6 6 0 1 1-2-4.5"/><path d="M15 2.5v3h-3"/>');
export const SVG_DESHACER = ico('<path d="M3.5 7h7.2a3.8 3.8 0 0 1 0 7.6H7"/><path d="M6.5 3.8 3.3 7l3.2 3.2"/>');
export const SVG_REHACER = ico('<path d="M14.5 7H7.3a3.8 3.8 0 0 0 0 7.6H11"/><path d="M11.5 3.8 14.7 7l-3.2 3.2"/>');
export const SVG_COPIAR = ico('<rect x="6" y="6" width="9" height="9.5" rx="1.3"/><path d="M12 6V4.3A1.3 1.3 0 0 0 10.7 3H4.3A1.3 1.3 0 0 0 3 4.3v6.4A1.3 1.3 0 0 0 4.3 12H6"/>');
// Enlace (dos eslabones): "Copiar instrucción con enlace" de la IA
export const SVG_ENLACE = ico('<path d="M7.5 10.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.9.9"/><path d="M10.5 7.5a3 3 0 0 0-4.2 0L3.7 10.1a3 3 0 0 0 4.2 4.2l.9-.9"/>');
export const SVG_PEGAR = ico('<rect x="3" y="3.5" width="12" height="12" rx="1.3"/><path d="M6.500 3.500V2.500h5v1"/><path d="M6 9h6M6 12h4"/>');
// Triángulo de aviso (reemplaza el emoji de advertencia): se pinta en 14px y hereda el color del texto
export const SVG_AVISO = '<svg class="ico-aviso" viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2.5 16.3 15H1.7Z"/><path d="M9 7.2v3.5M9 12.9v.1"/></svg>';


// ---- Iconos del rediseño de la interfaz (barra, panel izquierdo e inspector). Dibujo propio, mismo trazo. ----
const icoN = (d, n = 16) => ico(d).replace('width="18" height="18"', `width="${n}" height="${n}"`);
export const SVG_MAS = icoN('<path d="M9 3.5v11M3.5 9h11"/>');
export const SVG_PLAY = icoN('<path d="M6 4.2v9.6L13.5 9Z" fill="currentColor"/>', 14); // ▶ Verlo aquí
export const SVG_PLEGAR = icoN('<path d="M7 5l4 4-4 4"/>', 14); // ▸ de una tarjeta (gira al abrirse)
export const SVG_CAPAS = icoN('<path d="M9 2.2 16 6 9 9.8 2 6Z"/><path d="M2.5 9.3 9 12.8l6.5-3.5M2.5 12.3 9 15.8l6.5-3.5"/>');
export const SVG_PAGINA = icoN('<path d="M4 2h6.5L14 5.5V16H4Z"/><path d="M10.5 2v3.5H14"/><path d="M6.5 9h5M6.5 11.5h5"/>');
export const SVG_FLECHA = icoN('<path d="M4.5 7 9 11.5 13.5 7"/>', 12);
export const SVG_LUPA = icoN('<circle cx="8" cy="8" r="5"/><path d="m11.8 11.8 3.7 3.7"/>', 14);
export const SVG_FIJO = icoN('<path d="M6 2.5h6l-.8 5 2.3 3H4.5l2.3-3Z"/><path d="M9 10.5V16"/>', 14); // chincheta
export const SVG_ESCENA = icoN('<rect x="2" y="3" width="14" height="12" rx="1.5"/><path d="M2 7h14M6 3 4.5 7M10 3 8.5 7M14 3l-1.500 4"/>', 14); // claqueta
export const SVG_CHISPA = icoN('<path d="M9 2v4M9 12v4M2 9h4M12 9h4M4.3 4.3l2.4 2.4M11.3 11.3l2.4 2.4M13.7 4.3l-2.4 2.4M6.7 11.3l-2.4 2.4"/>', 14);
export const SVG_ARRIBA = icoN('<path d="M9 15V3.5M4.5 8 9 3.5 13.5 8"/>', 15);
export const SVG_ABAJO = icoN('<path d="M9 3v11.5M4.5 10 9 14.5l4.5-4.5"/>', 15);
export const SVG_DUPLICAR = SVG_COPIAR.replace('width="18" height="18"', 'width="15" height="15"');
export const SVG_BASURA = icoN('<path d="M3 4.5h12M7 4.5V2.8h4v1.7M4.5 4.5l.8 11h7.4l.8-11M7.5 8v4.500M10.5 8v4.500"/>', 15);
export const SVG_MARCADOR = icoN('<path d="M5 2.5h8v13l-4-3.2-4 3.2Z"/>', 15); // guardar en Mis secciones
export const SVG_CERRAR = icoN('<path d="m4.5 4.500 9 9m0-9-9 9"/>', 12);
/** Icono de cada tipo de nodo (Capas, cabecera del inspector y paleta de elementos). */
export const SVG_TIPO = {
  page: SVG_PAGINA,
  section: icoN('<rect x="2" y="4.5" width="14" height="9" rx="1"/>'),
  container: icoN('<rect x="3" y="3" width="12" height="12" rx="1.5" stroke-dasharray="2.2 1.8"/>'),
  heading: icoN('<path d="M4.5 3v12M13.5 3v12M4.5 9h9"/>'),
  text: icoN('<path d="M3 4.5h12M3 8h12M3 11.5h12M3 15h7"/>'),
  button: icoN('<rect x="1.8" y="5.5" width="14.4" height="7" rx="3.5"/><path d="M6 9h6"/>'),
  image: icoN('<rect x="2" y="3" width="14" height="12" rx="1.5"/><circle cx="6.3" cy="7" r="1.3"/><path d="m2.5 13 4-3.5 3 2.5 3-3.5 3.2 3.5"/>'),
  icon: icoN('<path d="m9 2.2 2 4.4 4.8.5-3.6 3.2 1 4.7L9 12.6 4.8 15l1-4.7L2.2 7.1 7 6.6Z"/>'),
  marquesina: icoN('<path d="M2 6.5h9M2 11.5h9M11 4l4.5 5L11 14"/>'),
};
