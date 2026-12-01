// Cómo nace cada elemento suelto (Añadir › Elementos) dentro de una sección, una fila y una columna de tarjeta, medido en el
// HTML exportado en Firefox real. Ejecutar: node tests/elementos-sueltos.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Builder } from 'selenium-webdriver';
import { createNode as n } from '../src/core/tree.js';
import { createElement } from '../src/blocks/elements.js';
import { exportHTML } from '../src/export/exporter.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
let ok = 0; const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };

const IDS = ['heading', 'text', 'button', 'image', 'icon', 'container'];
const meter = (padre) => { const p = n('page', { name: 'P', content: { title: 'T' } }); const s = createElement('section'); p.children.push(s); const dentro = padre ? n('container', { styles: padre }) : s; if (padre) s.children.push(dentro); IDS.forEach((id) => dentro.children.push(createElement(id))); return p; };
const CASOS = { seccion: null, centrada: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }, fila: { display: 'flex', alignItems: 'center', gap: '8px' }, tarjeta: { display: 'flex', flexDirection: 'column', width: '320px' } };
const dir = mkdtempSync(join(tmpdir(), 'elementos-'));
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
const R = {};
try {
  for (const [ancho, sufijo] of [[1300, ''], [500, 'Movil']]) {
    await d.manage().window().setRect({ width: ancho, height: 900 });
    for (const [caso, estilos] of Object.entries(CASOS)) {
      const f = join(dir, caso + '.html');
      writeFileSync(f, exportHTML(meter(estilos)));
      await d.get(pathToFileURL(f).href);
      R[caso + sufijo] = await d.executeScript(`
        const s = document.querySelector('section'), padre = ${estilos ? 's.children[0]' : 's'};
        const cs = getComputedStyle(padre), caja = padre.getBoundingClientRect();
        const r = { _ancho: caja.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), _izq: caja.left + parseFloat(cs.paddingLeft), _desborda: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        ${JSON.stringify(IDS)}.forEach((id, i) => { const b = padre.children[i].getBoundingClientRect(); r[id] = { w: Math.round(b.width), x: Math.round(b.left), alto: Math.round(b.height) }; });
        return r;`);
    }
  }
} finally { await d.quit(); rmSync(dir, { recursive: true, force: true }); }
if (process.argv.includes('--ver')) { console.log(JSON.stringify(R, null, 0).replace(/\},"(seccion|centrada|fila|tarjeta)/g, '},\n"$1')); process.exit(0); }

const { seccion, centrada, fila, tarjeta, seccionMovil, tarjetaMovil } = R;
v(seccion.button.w < 250 && seccion.button.w > 50, `sección: el botón mide lo que su texto (${seccion.button.w}px de ${Math.round(seccion._ancho)})`);
v(seccion.image.w <= 700, `sección: la imagen no llena la pantalla (${seccion.image.w}px)`);
v(seccion.icon.w < 100, 'sección: el icono es pequeño');
v(seccion.text.w === Math.round(seccion._ancho) && seccion.heading.w === Math.round(seccion._ancho), 'sección: título y texto ocupan el ancho (si no, Alinear texto al centro no haría nada)');
v(seccion.container.w === Math.round(seccion._ancho), 'sección: el contenedor ocupa el ancho');
v(Math.abs(centrada.button.x + centrada.button.w / 2 - (centrada._izq + centrada._ancho / 2)) <= 1, 'columna centrada: el botón queda centrado');
v(Math.abs(fila.button.alto - seccion.button.alto) <= 1, 'fila: el botón conserva su alto');
v(tarjeta.image.w === 320 && tarjeta.button.w === seccion.button.w, 'tarjeta: la imagen la llena y el botón no se estira');
v(seccionMovil.image.w === Math.round(seccionMovil._ancho) && tarjetaMovil.image.w <= 320, 'móvil: la imagen llena el ancho disponible');
v([seccion, seccionMovil, tarjetaMovil].every((x) => x._desborda <= 0), 'nada se sale de la pantalla');
console.log(`\n${ok} comprobaciones OK`);
