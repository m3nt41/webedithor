// REFERENCIA DEL FORMATO JSON DE UNA PÁGINA (para agentes de código y personas que escriben el JSON a mano).
// Se GENERA del código (tools/gen-referencia.mjs → docs/referencia-json.md): la lista de estilos, iconos, animaciones y
// sus opciones sale de los mismos módulos que usa el editor, así nunca se queda vieja. Solo las explicaciones de la
// estructura van escritas aquí. No es texto de la interfaz (no pasa por t()): es documentación.
// La comprueba tests/referencia.mjs (que esté al día y que su ejemplo valide sin avisos).

import { GRUPOS_ANIM } from '../animations/index.js';
import { CAMPOS_PROPS, CAMPOS_TIEMPO, DISPAROS_VARIANT } from '../animations/variants.js';
import { PROPIEDADES_CSS } from './seguridad.js';
import { CLAVES_PROPIAS, FONDO_AJUSTES, FONDO_POSICIONES, FONDO_CAPA_MAX } from './tree.js';
import { ICONOS } from '../blocks/iconos-data.js';
import { MODOS, FUENTE, H1, H2, H3, LEAD, ESTILOS, NOMBRES_ESTILO } from '../blocks/tema.js';
import { BLOCKS, createBlock } from '../blocks/index.js';
import { huecosDe } from './plan.js';

/** Página de ejemplo mínima pero completa (la referencia la enseña y el test comprueba que valida sin avisos). */
export const EJEMPLO = {
  app: 'editor-landings', version: 1,
  page: {
    id: 'pagina', type: 'page', name: 'Página', content: { title: 'Café Almendro', lang: 'es', smoothScroll: true },
    styles: { base: { fontFamily: FUENTE.cuerpo }, mobile: {} }, animation: null,
    children: [
      {
        id: 'inicio', type: 'section', name: 'Hero', content: { anchor: 'inicio' },
        styles: { base: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', padding: '120px 24px', background: MODOS.oscuro.bg, color: MODOS.oscuro.fg, textAlign: 'center' }, mobile: { padding: '72px 20px' } },
        animation: { stagger: { effect: 'up', step: 0.12 } },
        children: [
          { id: 'titulo', type: 'heading', name: 'Título', content: { text: 'Café de especialidad', level: 1 }, styles: { base: { ...H1.d, margin: '0' }, mobile: { ...H1.m } }, animation: null, children: [] },
          { id: 'sub', type: 'text', name: 'Subtítulo', content: { text: 'Tostado aquí, servido sin prisa.' }, styles: { base: { ...LEAD.d, margin: '0', maxWidth: '560px' }, mobile: { ...LEAD.m } }, animation: null, children: [] },
          { id: 'cta', type: 'button', name: 'Botón', content: { text: 'Ver la carta', href: '#carta' }, styles: { base: { display: 'inline-block', width: 'fit-content', padding: '14px 28px', borderRadius: '999px', background: MODOS.oscuro.btnBg, color: MODOS.oscuro.btnFg, textDecoration: 'none' }, mobile: {} }, animation: { hover: { effect: 'tint' } }, children: [] },
        ],
      },
      {
        id: 'carta', type: 'section', name: 'Preguntas', content: { anchor: 'carta' },
        styles: { base: { display: 'flex', flexDirection: 'column', gap: '16px', padding: '96px 24px', background: MODOS.claro.bg, color: MODOS.claro.fg }, mobile: { padding: '64px 20px' } },
        animation: null,
        children: [
          { id: 'h2', type: 'heading', name: 'Título', content: { text: 'Preguntas', level: 2 }, styles: { base: { ...H2.d, margin: '0', textAlign: 'center' }, mobile: { ...H2.m } }, animation: { appear: { effect: 'up' } }, children: [] },
          {
            id: 'faq', type: 'container', name: 'Acordeón', content: {},
            styles: { base: { display: 'flex', flexDirection: 'column', width: '100%', maxWidth: '720px', margin: '0 auto' }, mobile: {} },
            animation: { acordeon: { effect: 'una', primera: 'si', icono: 'flecha', vel: 'medio' } },
            children: [1, 2].map((i) => ({
              id: `p${i}`, type: 'container', name: `Pregunta ${i}`, content: {},
              styles: { base: { display: 'flex', flexDirection: 'column', gap: '10px', padding: '18px 0', borderBottom: `1px solid ${MODOS.claro.linea}` }, mobile: {} }, animation: null,
              children: [
                { id: `p${i}q`, type: 'heading', name: 'Pregunta', content: { text: i === 1 ? '¿Abren los domingos?' : '¿Tienen opciones sin lactosa?', level: 3 }, styles: { base: { ...H3.d, margin: '0' }, mobile: { ...H3.m } }, animation: null, children: [] },
                { id: `p${i}r`, type: 'text', name: 'Respuesta', content: { text: i === 1 ? 'Sí, de 8:00 a 14:00.' : 'Sí: leche de almendra y de avena.' }, styles: { base: { margin: '0', lineHeight: '1.6' }, mobile: {} }, animation: null, children: [] },
              ],
            })),
          },
        ],
      },
    ],
  },
};

const TIPOS = {
  page: 'la raíz (una sola). Hijos: solo secciones. content: title, lang (es, en, es-CR…), description (buscadores), ogImage (https://… para compartir), smoothScroll (true = Suave, false = Nativo, omitir = Automático. En Automático solo se suaviza la rueda en Firefox de escritorio si hay una historia. El tacto y el movimiento reducido conservan el desplazamiento nativo), estilo (editorial o calido: con qué estilo se crean los bloques), waFlotante (número de WhatsApp, solo dígitos: botón flotante) y waFlotanteDonde (siempre; sin él, solo en el teléfono)',
  section: 'una franja de la página. Hijos: cualquier cosa menos secciones. content: anchor (para enlaces #ancla), menuMovil (true en la barra de navegación = menú hamburguesa en el móvil), bloque { id, forma, estilo } (lo pone el editor al crear un bloque: de qué bloque y forma salió, para poder cambiar de forma conservando lo escrito; no hace falta escribirlo)',
  container: 'una caja para agrupar y colocar (flex o grid). Hijos: cualquier cosa menos secciones. content: anchor; marquesina (ver el bloque Marquesina del editor), con marquesina.ancho = "borde" opcional para ocupar el relleno lateral de la sección en escritorio y móvil cuando es hija directa de una sección de bloque o flex en columna; reserva { numero, mensaje } = reserva rápida por WhatsApp: sus hijos "Campo" (texto etiqueta + texto con las opciones separadas por comas) se exportan como desplegables y su botón abre WhatsApp con lo elegido (ver hero "reserva")',
  heading: 'un título. content: text, level (1 a 6; un solo 1 por página), anchor',
  text: 'un párrafo (los saltos de línea con \\n se respetan). content: text, anchor',
  button: 'un botón o enlace. content: text, href (#ancla, /ruta, https://…, mailto:, tel:)',
  image: 'una foto. content: src (https://…, /ruta o data:image/…), alt (descripción para lectores de pantalla)',
  icon: 'un icono de línea de la biblioteca. content: name (ver la lista de iconos)',
};

const opcion = (o) => (o === '' ? '«vacío» = apagado' : `\`${o}\``);
/** Nombre del campo en el panel (las notas del validador usan esas palabras: así se sabe a qué clave se refieren). */
const enPanel = (f) => (f.label ? ` (${String(f.label).replace(/\s+/g, ' ')})` : '');
function campo(f) {
  if (f.kind === 'nota') return null;
  if (f.kind === 'select') return `- \`${f.key}\`${enPanel(f)}: ${f.options.map(([v, l]) => `${opcion(v)}${v !== '' && l && l !== v ? ` (${String(l).replace(/\s+/g, ' ')})` : ''}`).join(' · ')}`;
  if (f.kind === 'num') return `- \`${f.key}\`${enPanel(f)}: número${f.min != null ? ` ≥ ${f.min}` : ''}${f.max != null ? ` ≤ ${f.max}` : ''}${f.step ? ` (de ${f.step} en ${f.step})` : ''}`;
  if (f.kind === 'color') return `- \`${f.key}\`${enPanel(f)}: color (#rrggbb, rgb(), …)`;
  if (f.kind === 'text') return `- \`${f.key}\`${enPanel(f)}: texto${f.placeholder ? ` (ej. «${f.placeholder}»)` : ''}`;
  return `- \`${f.key}\``;
}

/** El documento entero (Markdown). */
export function referenciaMarkdown() {
  const L = [];
  L.push('# Formato JSON de una página de WebEdiThor', '');
  L.push('> GENERADO del código (`npm run gen:referencia`, `tools/gen-referencia.mjs`). No se edita a mano.', '');
  L.push('Es el mismo JSON que guarda el editor (Archivo › Guardar JSON) y que abre (Archivo › Abrir JSON). Quien lo escriba (una persona o un agente de código) debe **validarlo** antes de darlo por bueno:', '');
  L.push('```', 'npx webedithor check pagina.json      # errores y avisos, con el sitio exacto y lo que sí vale', 'npx webedithor export pagina.json     # el .html final', '```', '');
  L.push('El editor nunca rompe con un JSON raro: lo que no vale lo **descarta en silencio**. `check` dice qué se descartaría y por qué.', '');

  L.push('## Reglas que no se negocian', '');
  L.push('- **Layout solo con flex o grid.** Nada de `position: absolute` para colocar cosas (para superponer usa `apilar: "si"` en el padre).');
  L.push('- **Un `id` distinto en cada nodo** (letras, números, `-` y `_`).');
  L.push('- **Escritorio y móvil:** `styles.base` es el escritorio; `styles.mobile` solo lo que cambia en el móvil (≤ 768 px).');
  L.push('- **El texto nunca se escala ni se gira** (se ve borroso al animarse en Firefox y Chrome): para texto usa entradas con fundido o desplazamiento corto; escalar o girar, solo fotos, iconos y fondos. Única excepción: 3D «con el ratón» en tarjetas.');
  L.push('- **Un solo título de nivel 1** por página.');
  L.push('- Fuentes del sistema (el .html no depende de internet). Fotos: `https://…` reales o déjalas como hueco.', '');

  L.push('## Estructura', '');
  L.push('```json', JSON.stringify({ app: 'editor-landings', version: 1, page: { id: '…', type: 'page', name: '…', content: {}, styles: { base: {}, mobile: {} }, animation: null, children: ['…secciones…'] } }, null, 2), '```', '');
  L.push('Cada nodo: `{ id, type, name, content, styles: { base, mobile }, animation, children }`. `animation` es `null` o un objeto con uno o más grupos (ver abajo).', '');
  L.push('### Tipos de nodo', '');
  for (const [k, v] of Object.entries(TIPOS)) L.push(`- \`${k}\`: ${v}.`);
  L.push('');

  L.push('## Estilos', '');
  L.push('CSS en camelCase (`fontSize: "18px"`). Valen estas propiedades (cualquier otra se descarta):', '');
  L.push([...PROPIEDADES_CSS].filter((k) => !CLAVES_PROPIAS.includes(k)).map((k) => `\`${k}\``).join(', '), '');
  L.push('Claves propias del editor (no son CSS directo):', '');
  L.push('- `apilar`: `"si"` = los hijos se superponen en una sola celda (para poner texto sobre una foto). `"no"` lo quita en móvil.');
  L.push('- `hijosAspectRatio`: proporción de las imágenes hijas en una cuadrícula (`"4 / 3"`).');
  L.push(`- \`fondoImagen\` (https://…), \`fondoAjuste\` (${FONDO_AJUSTES.join(' / ')}), \`fondoPosicion\` (${FONDO_POSICIONES.join(' / ')}), \`fondoCapa\` (0 a ${FONDO_CAPA_MAX}: capa oscura encima, en %).`);
  L.push('- `sombra`: sombra en reposo con formato de box-shadow (también en imágenes e iconos sin caja).');
  L.push('- `textoCurvo`: frase corta (≤40) en arco por la parte de arriba de una caja redonda (`borderRadius: "50%"`), del `color` de la caja. Es un fondo SVG: sin JS y quieto.', '');
  L.push('### Estilos, colores y letras del tema (para que todo combine)', '');
  L.push(`- La página elige un estilo en \`content.estilo\`: ${NOMBRES_ESTILO.map((k) => `\`${k}\``).join(' o ')} (sin él, \`editorial\`). Viste las secciones que se crean desde entonces; las que ya están no cambian.`);
  L.push('- Desde un script de Node: `createBlock(id, variante, estilo)` y `conEstilo(estilo, fn)` (`src/blocks/tema.js`); dentro de `conEstilo` los nombres de abajo (`MODOS`, `FUENTE`, `H1`…) son los de ese estilo. Cada estilo está entero en `ESTILOS[estilo]`.');
  L.push('- Letras propias (hoy `Instrument Serif`, la del estilo `calido`): van DENTRO del .html exportado, y solo si algún nodo las usa en `fontFamily` (la cursiva, solo si además lleva `fontStyle: italic`).', '');
  for (const k of NOMBRES_ESTILO) {
    const e = ESTILOS[k];
    L.push(`**\`${k}\`**`, '');
    for (const [nm, m] of Object.entries(e.MODOS)) L.push(`- \`${nm}\`: fondo \`${m.bg}\`, texto \`${m.fg}\`, secundario \`${m.sec}\`, línea \`${m.linea}\`, tarjeta \`${m.tarjeta}\`, botón \`${m.btnBg}\`/\`${m.btnFg}\`, acento \`${m.acento}\``);
    L.push(`- Títulos: ${e.FUENTE.titulo}. Cuerpo: ${e.FUENTE.cuerpo}.`);
    L.push(`- Esquinas: botón \`${e.RADIO.boton}\`, tarjeta \`${e.RADIO.tarjeta}\`, foto \`${e.RADIO.foto}\`.`);
    L.push(`- Tamaños de título (escritorio → móvil): H1 ${e.H1.d.fontSize} → ${e.H1.m.fontSize}, H2 ${e.H2.d.fontSize} → ${e.H2.m.fontSize}, H3 ${e.H3.d.fontSize} → ${e.H3.m.fontSize}.`, '');
  }

  L.push('## Animaciones', '');
  L.push('Prueba la página en Vista previa y en el HTML exportado, en escritorio y a 390 px. En móvil, la variante de historia `fija` muestra cada foto junto con su texto en orden. Si el sistema pide reducir movimiento, las tres variantes de `historia` se leen paso a paso sin fijar ni recortar el contenido.', '');
  L.push('`animation` es un objeto con uno o varios grupos: `{ "appear": { "effect": "up" }, "hover": { "effect": "tint" } }`. Cada grupo se enciende con su **campo principal** (si está vacío o no vale, el grupo entero se descarta). Los campos que no pongas usan su valor por defecto.', '');
  for (const g of GRUPOS_ANIM) {
    L.push(`### \`${g.id}\` — ${String(g.titulo).replace(/\s+/g, ' ')}`, '');
    L.push(`En: ${g.tipos.map((x) => `\`${x}\``).join(', ')}.${g.soloEnEscena ? ' Solo en hijos directos de una sección con escena (`scene`).' : ''}${g.soloEnFiltro ? ' Solo en hijos directos de una galería con filtro (`filtro`).' : ''}`);
    if (g.propio) {
      L.push('Es una LISTA de estados: `[ { "name": "Encima", "trigger": "hover", "duration": 0.3, "props": { "y": -6, "opacity": 0.9 } } ]`.');
      L.push(`- \`trigger\`: ${DISPAROS_VARIANT.map(([v]) => `\`${v}\``).join(' · ')} (\`focus\` solo en botones)`);
      L.push(`- tiempos: ${CAMPOS_TIEMPO.map((f) => `\`${f.key}\``).join(', ')}`);
      L.push(`- \`props\` (lo que cambia): ${CAMPOS_PROPS.map((f) => `\`${f.key}\``).join(', ')}. Recuerda la regla del texto: \`scale\` y \`rotate\` solo en fotos, iconos o cajas sin texto.`, '');
      continue;
    }
    L.push(`Principal: \`${g.principal}\`. Por defecto: \`${JSON.stringify(g.defaults)}\`.`);
    for (const f of g.campos) { const c = campo(f); if (c) L.push(c); }
    const notas = g.campos.filter((f) => f.kind === 'nota').map((f) => f.texto);
    if (notas.length) L.push(...notas.map((n) => `- Nota: ${n}`));
    L.push('');
  }

  L.push('## Bloques del editor (para partir de ellos)', '');
  L.push('Con un script de Node: `createBlock(id, variante)` (`src/blocks/index.js`) devuelve una sección entera ya con el tema, y `huecosDe(seccion)` (`src/core/plan.js`) sus nodos editables (títulos, textos, botones, fotos) en el orden de abajo. Para meter una animación de layout (filtro, carrusel, mazo…) en un bloque, ponla en el **contenedor** que agrupa sus tarjetas o fotos (lo marca → abajo).', '');
  for (const b of BLOCKS) {
    L.push(`### \`${b.id}\`${b.ancla ? ` — ancla \`#${b.ancla}\`` : ''}${b.excluidoIA ? ' (no está en la guía de chat)' : ''}`);
    for (const clave of Object.keys(b.variants)) {
      const s = createBlock(b.id, clave);
      const cajas = [];
      (function rec(nodo, prof) {
        for (const h of nodo.children) {
          if (h.type !== 'container') continue;
          const hijos = h.children.length, cuantos = h.children.filter((x) => x.type === 'container').length;
          if (cuantos >= 2 || h.children.filter((x) => x.type === 'image').length >= 2) cajas.push(`«${h.name}» (${hijos} dentro)`);
          if (prof < 3) rec(h, prof + 1);
        }
      })(s, 0);
      const huecos = huecosDe(s).map((h) => ({ heading: 'título', text: 'texto', button: 'botón', image: 'foto' })[h.type]);
      const resumen = Object.entries(huecos.reduce((a, x) => ({ ...a, [x]: (a[x] ?? 0) + 1 }), {})).map(([k, v]) => `${v} ${k}`).join(', ');
      L.push(`- \`${clave}\`: ${resumen || 'solo iconos'}${cajas.length ? ` → ${cajas.join(', ')}` : ''}`);
    }
    L.push('');
  }
  L.push('El orden exacto de los huecos de cada variante (y su texto de ejemplo) está en `docs/guia-ia.md`, «Bloques, variantes y huecos».', '');

  L.push('## Iconos', '');
  L.push(Object.keys(ICONOS).map((k) => `\`${k}\``).join(', '), '');

  L.push('## Ejemplo completo (valida sin avisos)', '');
  L.push('Hero oscuro con entrada en cascada y un acordeón de preguntas. Ejemplos grandes: `docs/landing-candela.json` (todo el editor) y las demos `docs/demo-*.html` (sus generadores en `tools/gen-demo-*.mjs`).', '');
  L.push('```json', JSON.stringify(EJEMPLO, null, 2), '```', '');
  return L.join('\n');
}
