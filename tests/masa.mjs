// Prueba de la lógica de PÁGINAS EN MASA (core/masa.js): huecos, CSV, revisión, rellenar, WhatsApp, seguridad y ZIP.
// Node, sin navegador. Ejecutar: node tests/masa.mjs
import assert from 'node:assert/strict';
import { inflateRawSync } from 'node:zlib';
import { createPage, createNode, normalizePage, walk } from '../src/core/tree.js';
import { clave, camposDe, leerCSV, hojaEjemplo, revisar, rellenar, nombresDeArchivo, generarPaginas, crearZip, MAX_FILAS } from '../src/core/masa.js';

let ok = 0;
const t = async (nombre, fn) => { await fn(); ok++; console.log('OK  ', nombre); };

/** Lee un ZIP (el formato que escribe crearZip) → { nombre: texto }. Comprueba el CRC de paso. */
function leerZip(bytes) {
  const b = Buffer.from(bytes);
  const salida = {};
  let p = 0;
  while (b.readUInt32LE(p) === 0x04034b50) {
    const metodo = b.readUInt16LE(p + 8), csize = b.readUInt32LE(p + 18), size = b.readUInt32LE(p + 22);
    const nlen = b.readUInt16LE(p + 26), xlen = b.readUInt16LE(p + 28);
    const nombre = b.subarray(p + 30, p + 30 + nlen).toString('utf8');
    const datos = b.subarray(p + 30 + nlen + xlen, p + 30 + nlen + xlen + csize);
    const plano = metodo === 8 ? inflateRawSync(datos) : datos;
    assert.equal(plano.length, size, `${nombre}: tamaño`);
    salida[nombre] = plano.toString('utf8');
    p += 30 + nlen + xlen + csize;
  }
  // directorio central y final
  const fin = b.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.ok(fin > 0, 'tiene el final del ZIP');
  assert.equal(b.readUInt16LE(fin + 10), Object.keys(salida).length, 'el final cuenta todos los archivos');
  return salida;
}

/** Plantilla de prueba: título, texto con huecos, foto, botón de WhatsApp, reserva y botón flotante. */
function plantilla() {
  const p = createPage();
  p.content.title = '{{nombre}} en {{ Ciudad }}';
  p.content.waFlotante = '50600000000';
  const s = createNode('section', { name: 'Hero' });
  s.children.push(
    createNode('heading', { content: { text: 'Bienvenidos a {{Nombre}}', level: 1 } }),
    createNode('text', { content: { text: 'Abrimos {{horario}}.' } }),
    createNode('image', { content: { src: '{{foto}}', alt: 'Foto de {{nombre}}' } }),
    createNode('button', { content: { text: 'Escríbenos', href: 'https://wa.me/50600000000?text=Hola' } }),
    createNode('container', { content: { reserva: { numero: '50600000000', mensaje: 'Hola, quiero reservar:' } }, children: [
      createNode('container', { children: [createNode('text', { content: { text: 'Día' } }), createNode('text', { content: { text: 'Hoy, Mañana' } })] }),
      createNode('button', { content: { text: 'Reservar' } }),
    ] }),
  );
  p.children.push(s);
  return normalizePage(p);
}

await t('clave(): mayúsculas, tildes y espacios no importan', () => {
  assert.equal(clave(' Teléfono fijo '), 'telefono_fijo');
  assert.equal(clave('NOMBRE'), 'nombre');
  assert.equal(clave('Dirección (calle)'), 'direccion_calle');
});

await t('los huecos de la plantilla, sin repetir y en orden (también en el título de la página y en la foto)', () => {
  assert.deepEqual(camposDe(plantilla()), ['nombre', 'ciudad', 'horario', 'foto']);
  assert.deepEqual(camposDe(normalizePage(createPage())), []);
});

await t('el editor guarda los huecos tal cual (no los quita al normalizar)', () => {
  const p = plantilla();
  let img; walk(p, (n) => { if (n.type === 'image') img = n; });
  assert.equal(img.content.src, '{{foto}}');
});

await t('CSV de Excel en español: punto y coma, BOM, CRLF, comillas y filas vacías', () => {
  const h = leerCSV('﻿Nombre;Ciudad;WhatsApp\r\n"Café; Barva";San José;+506 8888-1111\r\n;;\r\n"La ""Esquina""";"Heredia\ncentro";\r\n');
  assert.deepEqual(h.columnas, ['nombre', 'ciudad', 'whatsapp']);
  assert.deepEqual(h.titulos, ['Nombre', 'Ciudad', 'WhatsApp']);
  assert.equal(h.filas.length, 2, 'la fila vacía no cuenta');
  assert.equal(h.filas[0].nombre, 'Café; Barva');
  assert.equal(h.filas[1].nombre, 'La "Esquina"');
  assert.equal(h.filas[1].ciudad, 'Heredia\ncentro', 'salto de línea dentro de comillas');
});

await t('CSV con comas (Google Sheets) y con tabuladores (copiar y pegar desde una hoja)', () => {
  assert.equal(leerCSV('nombre,ciudad\nA,B\n').filas[0].ciudad, 'B');
  assert.equal(leerCSV('nombre\tciudad\nA\tB, C\n').filas[0].ciudad, 'B, C');
  assert.deepEqual(leerCSV('').filas, []);
});

await t('hoja de ejemplo: una columna por hueco más whatsapp', () => {
  assert.equal(hojaEjemplo(plantilla()).split('\r\n')[0], 'nombre;ciudad;horario;foto;whatsapp');
});

await t('revisar(): huecos sin columna, columnas que sobran, celdas vacías y WhatsApp malos', () => {
  const r = revisar(plantilla(), leerCSV('nombre;ciudad;extra;whatsapp;archivo\nA;;x;123;a\nB;C;y;50611112222;b\n'));
  assert.deepEqual(r.faltan, ['horario', 'foto']);
  assert.deepEqual(r.sobran, ['extra'], 'whatsapp y archivo son columnas especiales');
  assert.equal(r.vacias, 1);
  assert.equal(r.waMalos, 1);
  assert.equal(r.filas, 2);
});

await t('rellenar(): textos, título, foto y todos los números de WhatsApp', () => {
  const p = rellenar(plantilla(), { Nombre: 'Café Barva', ciudad: 'San José', horario: 'a las 7', foto: 'https://x.test/a.jpg', whatsapp: '+506 8888-1111' });
  const nodos = []; walk(p, (n) => nodos.push(n));
  assert.equal(p.content.title, 'Café Barva en San José');
  assert.equal(nodos.find((n) => n.type === 'heading').content.text, 'Bienvenidos a Café Barva');
  assert.equal(nodos.find((n) => n.type === 'image').content.src, 'https://x.test/a.jpg');
  assert.equal(nodos.find((n) => n.type === 'button').content.href, 'https://wa.me/50688881111?text=Hola');
  assert.equal(nodos.find((n) => n.content?.reserva).content.reserva.numero, '50688881111');
  assert.equal(p.content.waFlotante, '50688881111');
});

await t('rellenar(): sin dato el hueco queda vacío; un WhatsApp malo deja el de la plantilla; la plantilla no se toca', () => {
  const base = plantilla();
  const p = rellenar(base, { nombre: 'X', whatsapp: 'no' });
  assert.equal(p.content.title, 'X en ');
  assert.equal(p.content.waFlotante, '50600000000');
  assert.equal(base.content.title, '{{nombre}} en {{ Ciudad }}');
});

await t('seguridad: lo que trae la hoja no se cuela en el HTML', () => {
  const hoja = leerCSV('nombre;foto\n<script>alert(1)</script>;javascript:alert(1)\n');
  const [pag] = generarPaginas(plantilla(), hoja);
  assert.ok(!pag.html.includes('<script>alert(1)'), 'el texto se escapa');
  assert.ok(pag.html.includes('&lt;script&gt;'), 'y se ve como texto');
  assert.ok(!/src="javascript:/i.test(pag.html), 'una foto con javascript: no pasa');
});

await t('nombres de archivo: de la columna archivo, si no de nombre, sin repetir', () => {
  assert.deepEqual(nombresDeArchivo(leerCSV('nombre;ciudad\nCafé Barva;a\nCafé Barva;b\n;c\n')), ['cafe-barva.html', 'cafe-barva-2.html', 'pagina-3.html']);
  assert.deepEqual(nombresDeArchivo(leerCSV('nombre;archivo\nA;sucursal-norte\n')), ['sucursal-norte.html']);
});

await t(`tope de ${MAX_FILAS} páginas por ZIP`, () => {
  const filas = Array.from({ length: MAX_FILAS + 3 }, (_, i) => `n${i}`).join('\n');
  const r = revisar(plantilla(), leerCSV(`nombre\n${filas}\n`));
  assert.equal(r.filas, MAX_FILAS);
  assert.equal(r.recortadas, 3);
});

await t('ZIP: se abre, nombres con tildes en UTF-8, cada página con sus datos y comprimido', async () => {
  const hoja = leerCSV('nombre;ciudad;archivo\nCafé Barva;San José;café-barva\nLa Esquina;Heredia;\n');
  const paginas = generarPaginas(plantilla(), hoja);
  const zip = await crearZip(paginas);
  const dentro = leerZip(zip);
  assert.deepEqual(Object.keys(dentro), ['cafe-barva.html', 'la-esquina.html']);
  assert.ok(dentro['cafe-barva.html'].includes('<title>Café Barva en San José</title>'));
  assert.ok(dentro['la-esquina.html'].includes('Bienvenidos a La Esquina'));
  const total = paginas.reduce((s, p) => s + Buffer.byteLength(p.html), 0);
  assert.ok(zip.length < total * 0.8, `comprimido (${zip.length} de ${total} bytes)`);
  const conTilde = leerZip(await crearZip([{ nombre: 'añejo.html', html: 'x' }]));
  assert.deepEqual(Object.keys(conTilde), ['añejo.html']);
});

console.log(`\n${ok} pruebas OK`);
