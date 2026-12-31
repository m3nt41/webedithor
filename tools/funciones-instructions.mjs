import { ICONOS } from '../src/blocks/iconos-data.js';
import { opcionesDe } from './funciones-demos.mjs';

// Instructions belong to the catalog. The businesses in the examples keep their own copy.
const notes = {
  text: ['The heading fades in one part at a time. The letters stay in place.'],
  press: ['Press and hold a button.'],
  focus: ['Press Tab to move between buttons and see the keyboard focus indicator.'],
  drag: ['Drag the photos with your mouse or finger.'],
  mazo: ['Swipe the top card or use the buttons.'],
  tresd: ['Scroll to see the photos return to their original position.', 'The photos straighten as they come into view.'],
  parallax: ['Scroll inside this example. The photos move more slowly than the page.'],
  scrolllink: ['Scroll down to advance each effect and scroll up to reverse it.'],
  historia: ['Scroll to stack the cards.', 'Scroll through the steps beside the pinned photo.', 'Scroll to reveal each photo.'],
  scene: ['Scroll through the pinned section to change the text, then the photos.'],
  variants: ['Scroll down to see the photo change brightness and corner radius.'],
  'extra-estilos': ['Starting style · Editorial', 'Starting style · Warm', 'Editorial customized for a software company', 'Editorial customized for a construction company', 'Editorial customized for a veterinary practice'],
  'extra-superponer': ['Both layers share a grid cell. Use the nine alignment points to place the text over the photo.'],
  'extra-celda': ['Each item can span several columns and rows. The large photo occupies a 2 × 2 area.'],
  'extra-textoCurvo': ['A short phrase follows the edge of a circle using CSS.'],
  'extra-sombra': ['Static shadows also work on individual photos and icons.'],
  'extra-botones': ['Compare button styles, shapes and sizes.'],
  'extra-iconos': [`All ${Object.keys(ICONOS).length} icons inherit the text color.`],
  'extra-waFlotante': ['The button stays at the bottom right. You can also show it on phones only.'],
  'extra-fijo': ['Scroll inside the example. The navigation bar stays at the top.'],
  'extra-menuMovil': ['Open the demo and narrow the window to see the links collapse into a mobile menu.'],
  'extra-scrollSuave': ['Scroll with a mouse wheel to try smoothing. Touch scrolling stays native.'],
};
const copy = new Map(Object.entries({
  'Al pasar el ratón': 'On hover', 'Encima': 'Hover', 'Sube y echa sombra.': 'The card lifts and casts a shadow.',
  'Al presionar': 'On press', 'Mantén pulsado': 'Press and hold', 'Al enfocar': 'On focus', 'Pulsa Tab': 'Press Tab',
  'Al hacer clic': 'On click', 'Haz clic': 'Click here', 'Al cargar': 'On load', 'Al llegar con el scroll': 'On scroll',
  'Botón flotante de WhatsApp': 'Floating WhatsApp button', 'Fijo al hacer scroll': 'Sticky navigation',
  'Scroll suave': 'Smooth scrolling', 'Foto de fondo con capa suave': 'Background photo with a light overlay',
  'Con capa fuerte, el texto se lee mejor': 'A darker overlay improves readability',
  'Suave': 'Light', 'Media': 'Medium', 'Fuerte': 'Strong', 'Tarjeta': 'Card', 'Relleno': 'Filled',
  'Contorno': 'Outline', 'Enlace': 'Link', 'Recto': 'Square', 'Redondeado': 'Rounded', 'Píldora': 'Pill',
  'Pequeño': 'Small', 'Mediano': 'Medium', 'Grande': 'Large',
}));

export function translateDemo(page, id, english) {
  if (id.startsWith('bloque-')) return false;
  const labels = new Map();
  if (id === 'agrandar') {
    labels.set('Balcón', 'Balcony');
    labels.set('Vista al jardín', 'Garden view');
  }
  if (!id.startsWith('extra-')) {
    for (const [, label] of opcionesDe(id)) labels.set(label, english(label, id));
  }
  let i = 0, changed = false;
  function visit(node) {
    if (id === 'agrandar' && labels.has(node.content.alt)) node.content.alt = labels.get(node.content.alt);
    const text = node.content.text;
    if (text) {
      let translation = labels.get(text) ?? copy.get(text);
      if (node.name === 'Nota') {
        translation = notes[id]?.[i++];
        if (!translation) throw Error('Missing English instruction in ' + id);
      }
      if (translation && translation !== text) {
        node.content.text = translation;
        changed = true;
      }
    }
    if (node.animation?.filtro) {
      node.animation.filtro.todos = 'All';
      changed = true;
    }
    node.children.forEach(visit);
  }
  visit(page);
  if (i !== (notes[id]?.length ?? 0)) throw Error('Check English instructions in ' + id);
  if (changed) page.content.lang = 'en';
  return changed;
}
