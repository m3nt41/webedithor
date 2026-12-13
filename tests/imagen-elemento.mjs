// Subir un archivo en un ELEMENTO IMAGEN (no confundir con el fondo, que prueba fondo.mjs). Firefox real, dist/editor.html.
// Ejecutar: npm run build && node tests/imagen-elemento.mjs
// Comprueba: PNG grande y transparente (se reduce y NO se pinta de blanco), JPG grande, PNG chiquito (no empeora),
// GIF animado intacto, SVG intacto, archivo que no es imagen o está roto, aviso por peso, rechazo por peso y
// que la imagen cae en el elemento donde se subió aunque se cambie la selección mientras se procesa.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { esAnimada } from '../src/ui/imagen.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
import { exportHTML } from '../src/export/exporter.js';

// ---- 0. Detección de animaciones (lógica pura, sin navegador) ----
const bytes = (...partes) => new Uint8Array(Buffer.concat(partes.map((p) => (typeof p === 'string' ? Buffer.from(p, 'latin1') : Buffer.from(p)))));
const bloque = (tipo, largo) => [[0, 0, 0, largo], tipo, new Array(largo + 4).fill(0)]; // largo + tipo + datos + CRC
const PNG = [[0x89], 'PNG', [13, 10, 26, 10]];
assert.equal(esAnimada(bytes('GIF89a')), true, 'GIF');
assert.equal(esAnimada(bytes(...PNG, ...bloque('IHDR', 13), ...bloque('acTL', 8), ...bloque('IDAT', 4))), true, 'APNG');
assert.equal(esAnimada(bytes(...PNG, ...bloque('IHDR', 13), ...bloque('IDAT', 4))), false, 'PNG quieto');
assert.equal(esAnimada(bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8X', [10, 0, 0, 0], [0x12, 0, 0, 0])), true, 'WebP animado');
assert.equal(esAnimada(bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8X', [10, 0, 0, 0], [0x10, 0, 0, 0])), false, 'WebP con alfa, quieto');
assert.equal(esAnimada(bytes([0, 0, 0, 24], 'ftypavis', [0, 0, 0, 0], 'avifmsf1')), true, 'AVIF animado');
assert.equal(esAnimada(bytes([0, 0, 0, 24], 'ftypavif', [0, 0, 0, 0], 'avifmif1')), false, 'AVIF quieto');
assert.equal(esAnimada(bytes([0xff, 0xd8, 0xff, 0xe0])), false, 'JPG');
console.log('OK detección de animaciones');

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = 'editor-landings:pagina';
const pagina = n('page', { name: 'Página' });
const seccion = n('section', { name: 'Sec' });
seccion.children.push(n('image', { name: 'FotoA', content: { src: '', alt: 'a' } }), n('image', { name: 'FotoB', content: { src: '', alt: 'b' } }));
pagina.children.push(seccion);

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1400, height: 1000 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript(`localStorage.setItem('${LS}', arguments[0])`, JSON.stringify(pagina));
  await d.get(url); await esperar(700);
  await d.executeScript(`window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));`);

  const guardada = async () => { await esperar(500); return JSON.parse(await d.executeScript(`return localStorage.getItem('${LS}')`)); };
  const nodo = async (nombre) => { let r = null; walk(await guardada(), (x) => { if (x.name === nombre) r = x; }); return r; };
  const seleccionar = async (nombre) => {
    const { id } = await nodo(nombre);
    await d.executeScript(`document.querySelector('#preview [data-id="${id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
    await esperar(200);
    return id;
  };

  // Crea el archivo dentro del navegador y lo "elige" en el input de archivo. `despues` corre EN EL MISMO tick (sin esperar la lectura).
  const subir = async (generador, nombre, tipo, despues = '') => {
    await d.executeAsyncScript(`const fin=arguments[arguments.length-1];
      (async()=>{ const datos = await (async()=>{ ${generador} })();
        const dt=new DataTransfer(); dt.items.add(new File([datos], ${JSON.stringify(nombre)}, {type:${JSON.stringify(tipo)}}));
        const i=document.querySelector('#inspector [data-file]'); i.files=dt.files; i.dispatchEvent(new Event('change',{bubbles:true}));
        ${despues}
      })().then(()=>fin(), (e)=>fin(String(e)));`);
    await esperar(1500);
  };
  const lienzo = (w, h, tipo, dibujo) => `const c=document.createElement('canvas');c.width=${w};c.height=${h};const x=c.getContext('2d');${dibujo}
    return await new Promise((ok)=>c.toBlob(ok,'${tipo}',0.95));`;
  const FRANJAS = (w, h) => `for(let i=0;i<30;i++){x.fillStyle='hsl('+(i*12)+',70%,50%)';x.fillRect(i*${w / 60},0,${w / 60},${h});}`; // la mitad derecha queda transparente
  // Mide la imagen guardada: [ancho, alto, alfa del píxel de la derecha]
  const medir = (src) => d.executeAsyncScript(`const fin=arguments[arguments.length-1]; const i=new Image(); i.onload=()=>{
    const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d');x.drawImage(i,0,0);
    fin([i.naturalWidth,i.naturalHeight,x.getImageData(c.width-2,5,1,1).data[3]]); }; i.src=arguments[0];`, src);
  const srcDe = async (nombre) => (await nodo(nombre)).content.src;
  const mensaje = () => d.executeScript(`const p=document.querySelector('#inspector [data-img-msg]'); return p && !p.hidden ? p.textContent : ''`);

  await seleccionar('FotoA');

  // 1. PNG grande y transparente
  await subir(lienzo(3000, 1500, 'image/png', FRANJAS(3000, 1500)), 'logo.png', 'image/png');
  let src = await srcDe('FotoA');
  assert.match(src, /^data:image\/(webp|png)[;,]/, 'PNG -> WebP (o PNG): ' + src.slice(0, 30));
  assert.deepEqual(await medir(src), [1920, 960, 0], 'se reduce a 1920 y sigue transparente');
  assert.equal(await mensaje(), '', 'pesa poco: sin aviso');
  console.log('OK PNG grande transparente: ' + src.slice(5, 15) + ', ' + Math.round(src.length / 1024) + ' KB');

  // 2. JPG grande
  await subir(lienzo(3000, 1500, 'image/jpeg', "x.fillStyle='#246';x.fillRect(0,0,3000,1500);"), 'foto.jpg', 'image/jpeg');
  src = await srcDe('FotoA');
  assert.ok(src.startsWith('data:image/jpeg'), src.slice(0, 30));
  assert.deepEqual((await medir(src)).slice(0, 2), [1920, 960]);
  console.log('OK JPG grande: 1920x960 JPEG');

  // 3. PNG chiquito: no se agranda ni pesa más que el original
  await subir(lienzo(8, 8, 'image/png', "x.fillStyle='#f00';x.fillRect(0,0,4,8);"), 'mini.png', 'image/png');
  src = await srcDe('FotoA');
  assert.deepEqual(await medir(src), [8, 8, 0]);
  assert.ok(src.length < 600, 'no se infla: ' + src.length);
  console.log('OK PNG chiquito: ' + src.length + ' caracteres');

  // 4. GIF animado (1x1, dos cuadros) y SVG: byte a byte igual
  const gif = Buffer.concat([
    Buffer.from('GIF89a'), Buffer.from([1, 0, 1, 0, 0x80, 0, 0, 255, 0, 0, 0, 0, 255]),
    ...[0x44, 0x4c].map((px) => Buffer.from([0x21, 0xf9, 4, 0, 10, 0, 0, 0, 0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, px, 1, 0])),
    Buffer.from([0x3b]),
  ]).toString('base64');
  await subir(`return Uint8Array.from(atob('${gif}'),(c)=>c.charCodeAt(0));`, 'baile.gif', 'image/gif');
  assert.equal(await srcDe('FotoA'), 'data:image/gif;base64,' + gif, 'el GIF no se toca');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><circle cx="5" cy="5" r="4"/></svg>';
  await subir(`return ${JSON.stringify(svg)};`, 'punto.svg', 'image/svg+xml');
  const bueno = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
  assert.equal(await srcDe('FotoA'), bueno, 'el SVG no se toca');
  console.log('OK GIF animado y SVG intactos');

  // 5. No es imagen / está roto: mensaje y se conserva lo que había
  await subir("return 'hola';", 'nota.txt', 'text/plain');
  assert.match(await mensaje(), /no es una imagen/);
  await subir("return 'esto no es un png';", 'roto.png', 'image/png');
  assert.match(await mensaje(), /No se pudo abrir/);
  await subir("return 'GIF89a basura';", 'roto.gif', 'image/gif');
  assert.match(await mensaje(), /No se pudo abrir/, 'un GIF roto tampoco entra');
  assert.equal(await srcDe('FotoA'), bueno);
  console.log('OK archivos que no valen: aviso y nada cambia');

  // 6. Peso: aviso a partir de ~1 MB, rechazo a partir de ~3,5 MB
  const gordo = (largo) => `return '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><!--' + 'a'.repeat(${largo}) + '--></svg>';`;
  await subir(gordo(3_000_000), 'enorme.svg', 'image/svg+xml');
  assert.match(await mensaje(), /máximo son 3\.5 MB/);
  assert.equal(await srcDe('FotoA'), bueno, 'lo rechazado no entra');
  await subir(gordo(900_000), 'pesado.svg', 'image/svg+xml');
  assert.ok((await srcDe('FotoA')).length > 1_000_000, 'entra');
  assert.match(await mensaje(), /pesa 1\.2 MB/, 'y avisa (el aviso sobrevive al redibujado del panel)');
  console.log('OK peso: avisa y rechaza');

  // 7. Cambiar de selección mientras se procesa: la imagen va al elemento donde se subió
  await subir(`return ${JSON.stringify(svg)};`, 'punto.svg', 'image/svg+xml'); // deja FotoA ligera
  const idB = (await nodo('FotoB')).id;
  await subir(lienzo(3000, 1500, 'image/png', FRANJAS(3000, 1500)), 'logo.png', 'image/png',
    `document.querySelector('#preview [data-id="${idB}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));`);
  assert.match(await srcDe('FotoA'), /^data:image\/(webp|png)/, 'la recibe FotoA');
  assert.equal(await srcDe('FotoB'), '', 'FotoB no se toca');
  console.log('OK cambio de selección: no cae en el elemento equivocado');

  // 8. Encuadre editable desde Estilo, con posición móvil independiente.
  const fotoA = await seleccionar('FotoA');
  await d.findElement(By.css('#inspector [data-tab=estilo]')).click();
  const encuadre = (pos) => d.findElement(By.css(`#inspector select[data-ctl-lista=objectPosition] option[value=${pos}]`));
  await (await encuadre('left')).click();
  await d.findElement(By.id('vista-mobile')).click();
  await (await encuadre('top')).click();
  const posicion = await nodo('FotoA');
  assert.equal(posicion.styles.base.objectPosition, 'left', 'encuadre de escritorio');
  assert.equal(posicion.styles.mobile.objectPosition, 'top', 'encuadre móvil');
  assert.equal(await d.executeScript('return getComputedStyle(document.querySelector(arguments[0])).objectPosition', `#preview [data-id="${fotoA}"]`), '50% 0%');
  const css = exportHTML(await guardada()).split('</style>', 1)[0];
  assert.match(css, /@media \(max-width:\s*768px\)\{[^}]*object-position:top/);
  await d.findElement(By.css('#inspector [data-ctl=objectPosition][data-val=""]')).click();
  assert.equal((await nodo('FotoA')).styles.mobile.objectPosition, undefined, 'se puede heredar el encuadre de escritorio');

  assert.deepEqual(await d.executeScript('return window.__err'), [], 'sin errores de JS');
  console.log('\nTodo OK (imagen-elemento)');
} finally {
  await d.quit();
}
