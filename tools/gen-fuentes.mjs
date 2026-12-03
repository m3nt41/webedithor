// Genera src/fuentes/fuentes-data.js a partir de los .woff2 de src/fuentes/ (en base64).
// Así el editor y el exportador (también en Node, sin Vite) pueden meter la letra DENTRO del .html.
// Se corre con `npm run gen:fuentes` si se añade o cambia una letra. El resultado se sube a git.
// Cada letra: solo caracteres latinos (acentos y ñ incluidos), un solo grosor. Licencia: OFL (src/fuentes/OFL.txt).
import { readFileSync, writeFileSync } from 'node:fs';

// familia, estilo, grosor y archivo. Para añadir una letra: déjala en src/fuentes/ y añade su línea aquí.
const LETRAS = [
  { familia: 'Instrument Serif', estilo: 'normal', peso: '400', archivo: 'instrument-serif.woff2' },
  { familia: 'Instrument Serif', estilo: 'italic', peso: '400', archivo: 'instrument-serif-italic.woff2' },
];
// Mismo rango que sirve Google Fonts para "latin"
const RANGO = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';

const caras = LETRAS.map((l) => {
  const b = readFileSync(new URL(`../src/fuentes/${l.archivo}`, import.meta.url));
  if (b.subarray(0, 4).toString() !== 'wOF2') throw new Error(`${l.archivo} no es un .woff2`);
  console.log(l.archivo, b.length, 'bytes');
  return { familia: l.familia, estilo: l.estilo, peso: l.peso, rango: RANGO, datos: b.toString('base64') };
});
writeFileSync(new URL('../src/fuentes/fuentes-data.js', import.meta.url),
  `// GENERADO por tools/gen-fuentes.mjs (letras OFL, ver OFL.txt). No se edita a mano.\nexport const CARAS = ${JSON.stringify(caras, null, 1)};\n`);
