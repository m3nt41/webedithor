// LANDING DE MUESTRA DE LA DEMO WEB.
// Solo existe en el build de la demo (`npm run build:demo`, o `npm run dev -- --mode demo` para probarla).
// En el build normal (dist/editor.html y la CLI) PAGINA_DEMO es null y el JSON no viaja en el archivo.
// La landing (cafetería ficticia "Barva", hecha con los bloques del editor) se genera con: node tools/gen-demo-cafe.mjs
// (La anterior, "Órbita" = docs/demo-estrella.json, se queda como página de prueba de varios tests.)
import cafe from '../../docs/demo-cafe.json';

export const PAGINA_DEMO = import.meta.env.MODE === 'demo' ? cafe.page : null;
