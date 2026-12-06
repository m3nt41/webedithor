// LANDING DE MUESTRA DE LA DEMO WEB.
// Solo existe en el build de la demo (`npm run build:demo`, o `npm run dev -- --mode demo` para probarla).
// En el build normal (dist/editor.html y la CLI) PAGINA_DEMO es null y el JSON no viaja en el archivo.
// La landing (cafetería ficticia "Barva", hecha con los bloques del editor) se genera con: node tools/gen-demo-cafe.mjs,
// que escribe la española y la inglesa; se carga la del idioma del editor.
// (La anterior, "Órbita" = docs/demo-estrella.json, se queda como página de prueba de varios tests.)
import cafe from '../../docs/demo-cafe.json';
import cafeEn from '../../docs/demo-cafe.en.json';
import { idioma } from '../i18n/index.js';

const DEMO = { es: cafe, en: cafeEn };

export const PAGINA_DEMO = import.meta.env.MODE === 'demo' ? (DEMO[idioma] ?? cafe).page : null;
