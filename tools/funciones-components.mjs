// Only local, generated examples. Reuse the actual exporter for layout and its
// public initializers for behavior. Never insert scripts from the exported document.
import { SCRIPT_AGRANDAR } from '../src/animations/agrandar.js';
import { SCRIPT_ACORDEON } from '../src/animations/acordeon.js';
import { SCRIPT_PESTANAS } from '../src/animations/pestanas.js';
import { SCRIPT_FILTRO } from '../src/animations/filtro.js';
import { scriptCarrusel } from '../src/animations/carrusel.js';
import { scriptMazo } from '../src/animations/mazo.js';

export const COMPONENTS = new Set(['carrusel', 'mazo', 'acordeon', 'agrandar', 'pestanas', 'filtro', 'marquesina']);

export function componentRuntime(lang) {
  return `<script>
const examples = {
  carrusel() { ${scriptCarrusel(lang)} },
  mazo() { ${scriptMazo(lang)} },
  agrandar() { ${SCRIPT_AGRANDAR} },
  acordeon() { ${SCRIPT_ACORDEON} },
  pestanas() { ${SCRIPT_PESTANAS} },
  filtro() { ${SCRIPT_FILTRO} },
};
</script>`;
}

export function component(id, html) {
  const css = html.match(/<style>\s*([\s\S]*?)<\/style>/)?.[1];
  const body = html.match(/<body>([\s\S]*?)(?:<script>|<\/body>)/)?.[1];
  if (!css?.includes('.n0{') || !body?.includes('class="n0"')) throw Error('Unexpected demo layout: ' + id);
  // Each export starts at n0. Namespace these classes and omit the document reset.
  const styles = css.slice(css.indexOf('.n0{')).replace(/\.n(\d+)/g, '.demo-' + id + '-$1')
    .replace('min-height:100vh', 'min-height:0');
  const content = body.replace(/class="n(\d+)/g, 'class="demo-' + id + '-$1')
    .replaceAll('<img ', '<img loading="lazy" ');
  return `<div class="component" data-component="${id}"><template>
    <style>${styles}</style>${content}
  </template></div>`;
}
