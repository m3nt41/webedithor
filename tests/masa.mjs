// Prueba de la lógica de PÁGINAS EN MASA (core/masa.js): casillas, columnas con tipo y límite, CSV, revisión celda a
// celda, rellenar (con respaldo de fotos y WhatsApp), seguridad, instrucción para la IA y ZIP.
// Node, sin navegador. Ejecutar: node tests/masa.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { createPage, createNode, normalizePage, walk } from '../src/core/tree.js';
import {
  clave, camposDe, casillasDe, leerCasilla, ponerCasilla, limiteDe, sugerirColumna, columnasDe, lotesDe, usaWhatsapp,
  leerCSV, extraerCSV, escribirCSV, problemaCelda, revisarHoja, rellenar, filaLimpia, nombresDeArchivo, paginaDeFila,
  generarPaginas, instruccionIA, crearZip, MAX_FILAS,
} from '../src/core/masa.js';

let ok = 0;
const t = async (nombre, fn) => { await fn(); ok++; console.log('OK  ', nombre); };

/** Lee un ZIP (el formato que escribe crearZip) → { nombre: texto }. */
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
  p.content.lotes = { columnas: { foto: { ejemplo: 'https://x.test/plantilla.jpg', limite: null }, nombre: { ejemplo: 'Café Barva', limite: 25 } }, whatsapp: true };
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
const demo = () => normalizePage(JSON.parse(readFileSync('docs/demo-cafe.json', 'utf8')).page);

await t('clave(): mayúsculas, tildes y espacios no importan', () => {
  assert.equal(clave(' Teléfono fijo '), 'telefono_fijo');
  assert.equal(clave('NOMBRE'), 'nombre');
  assert.equal(clave('Dirección (calle)'), 'direccion_calle');
});

await t('los huecos de la plantilla, sin repetir y en orden; el editor los guarda tal cual', () => {
  assert.deepEqual(camposDe(plantilla()), ['nombre', 'ciudad', 'horario', 'foto']);
  let img; walk(plantilla(), (n) => { if (n.type === 'image') img = n; });
  assert.equal(img.content.src, '{{foto}}');
});

await t('casillas de la demo: título y descripción de la página, textos, botones con su enlace, fotos de fondo; sin adornos', () => {
  const cs = casillasDe(demo());
  assert.equal(cs[0].tipo, 'titulo');
  assert.equal(cs[1].tipo, 'desc');
  assert.ok(cs.some((c) => c.tipo === 'h1' && c.valor === 'Café de Barva'));
  assert.ok(cs.some((c) => c.tipo === 'fondo' && c.seccion === 'Hero'), 'la foto de fondo del hero es una casilla');
  assert.ok(cs.some((c) => c.tipo === 'enlace'), 'los botones traen su enlace');
  assert.ok(!cs.some((c) => c.valor === '✦'), 'los separadores (sin letras) no son casillas');
  const enlaces = cs.filter((c) => c.seccion === 'Navbar' && c.tipo === 'boton').map((c) => c.nombre);
  assert.equal(new Set(enlaces).size, enlaces.length, `los enlaces repetidos se numeran: ${enlaces.join(', ')}`);
});

await t('ponerCasilla / leerCasilla: textos y la foto de fondo (que es un estilo)', () => {
  const p = demo();
  const cs = casillasDe(p);
  const h1 = cs.find((c) => c.tipo === 'h1'), fondo = cs.find((c) => c.tipo === 'fondo');
  ponerCasilla(p, h1, '{{titulo}}'); ponerCasilla(p, fondo, '{{foto_fondo}}');
  assert.equal(leerCasilla(p, h1), '{{titulo}}');
  assert.equal(leerCasilla(p, fondo), '{{foto_fondo}}');
  assert.equal(normalizePage(p).children.find((s) => s.name === 'Hero').styles.base.fondoImagen, '{{foto_fondo}}', 'el hueco sobrevive a normalizar');
});

await t('límites sacados del ejemplo: un título corto no admite 70 letras; sin ejemplo, holgados', () => {
  assert.equal(limiteDe('h1', 'Café de Barva'), 25);
  assert.equal(limiteDe('h1', ''), 70);
  assert.equal(limiteDe('boton', 'Ver la carta'), 20);
  assert.equal(limiteDe('texto', 'Granos de seis fincas de Heredia y Tarrazú.'), 70);
  assert.equal(limiteDe('foto', 'x'), null);
  assert.ok(limiteDe('h1', 'x'.repeat(200)) <= 70, 'con tope');
});

await t('nombre de columna propuesto: corto, sin repetir; los fijos para título, descripción y foto de fondo', () => {
  assert.equal(sugerirColumna({ nombre: 'Título', seccion: 'Hero', tipo: 'h1' }, []), 'titulo');
  assert.equal(sugerirColumna({ nombre: 'Título', seccion: 'Hero', tipo: 'h1' }, ['titulo']), 'hero_titulo');
  assert.equal(sugerirColumna({ nombre: 'Título', seccion: 'Hero', tipo: 'h1' }, ['titulo', 'hero_titulo']), 'hero_titulo_2');
  assert.equal(sugerirColumna({ nombre: 'Tarjeta 2 › Título', seccion: 'Servicios', tipo: 'h' }, []), 'titulo');
  assert.equal(sugerirColumna({ nombre: 'x', seccion: 'La página', tipo: 'titulo' }, []), 'titulo_pagina');
  assert.equal(sugerirColumna({ nombre: 'Foto de fondo', seccion: 'Hero', tipo: 'fondo' }, []), 'foto_fondo');
  assert.equal(sugerirColumna({ nombre: 'Botón', seccion: 'Hero', tipo: 'enlace' }, []), 'boton_enlace');
});

await t('columnas: tipo según dónde están, límite (menos lo fijo que las rodea) y la de WhatsApp', () => {
  const cols = columnasDe(plantilla());
  const de = (k) => cols.find((c) => c.col === k);
  assert.deepEqual(cols.map((c) => c.col), ['nombre', 'ciudad', 'horario', 'foto', 'whatsapp']);
  assert.equal(de('foto').tipo, 'foto');
  assert.equal(de('foto').limite, null);
  assert.equal(de('whatsapp').tipo, 'whatsapp');
  // nombre va mezclado con texto fijo: en cada sitio, el límite general de ese tipo menos lo fijo, repartido entre sus
  // huecos → el menor es el título de la pestaña: (60 - " en ".length) / 2 = 28
  assert.equal(de('nombre').limite, 28);
  // la casilla que es SOLO el hueco usa el límite de su ejemplo (el 25 guardado en page.content.lotes)
  const p = plantilla(); p.children[0].children.push(createNode('heading', { content: { text: '{{nombre}}', level: 2 } }));
  assert.equal(columnasDe(normalizePage(p)).find((c) => c.col === 'nombre').limite, 25);
  assert.ok(de('nombre').usos.length >= 2, 'dice dónde sale');
  assert.equal(de('nombre').ejemplo, 'Café Barva');
});

await t('lotesDe(): lo que trae un .json ajeno se limpia (tipos raros fuera)', () => {
  const l = lotesDe({ content: { lotes: { columnas: { 'Mi Col': { ejemplo: 5, limite: -3 }, x: 'no', '': {} }, whatsapp: 'si' } } });
  assert.deepEqual(l, { columnas: { mi_col: { ejemplo: '5', limite: null } }, whatsapp: false });
  assert.deepEqual(lotesDe({ content: {} }), { columnas: {}, whatsapp: false });
});

await t('sin WhatsApp en la página, no hay columna whatsapp', () => {
  const p = createPage(); p.content.lotes = { whatsapp: true };
  assert.equal(usaWhatsapp(normalizePage(p)), false);
  assert.deepEqual(columnasDe(normalizePage(p)), []);
});

await t('CSV de Excel en español: punto y coma, BOM, CRLF, comillas y filas vacías', () => {
  const h = leerCSV('﻿Nombre;Ciudad;WhatsApp\r\n"Café; Barva";San José;+506 8888-1111\r\n;;\r\n"La ""Esquina""";"Heredia\ncentro";\r\n');
  assert.deepEqual(h.columnas, ['nombre', 'ciudad', 'whatsapp']);
  assert.equal(h.filas.length, 2, 'la fila vacía no cuenta');
  assert.equal(h.filas[0].nombre, 'Café; Barva');
  assert.equal(h.filas[1].nombre, 'La "Esquina"');
  assert.equal(h.filas[1].ciudad, 'Heredia\ncentro');
});

await t('CSV con comas (Google Sheets) y con tabuladores (copiar y pegar desde una hoja)', () => {
  assert.equal(leerCSV('nombre,ciudad\nA,B\n').filas[0].ciudad, 'B');
  assert.equal(leerCSV('nombre\tciudad\nA\tB, C\n').filas[0].ciudad, 'B, C');
  assert.deepEqual(leerCSV('').filas, []);
});

await t('la respuesta de una IA: sin ``` ni la frase de antes', () => {
  const r = 'Claro, aquí tienes:\n```csv\nnombre;ciudad\nA;B\n```\n¿Algo más?';
  assert.equal(leerCSV(extraerCSV(r, ['nombre', 'ciudad'])).filas[0].ciudad, 'B');
  const sinValla = 'Aquí está la tabla:\n\nnombre;ciudad\nA;B';
  assert.deepEqual(leerCSV(extraerCSV(sinValla, ['nombre', 'ciudad'])).columnas, ['nombre', 'ciudad']);
});

await t('escribir el CSV y volverlo a leer da lo mismo (comillas, punto y coma, saltos de línea)', () => {
  const filas = [{ nombre: 'Café; "Barva"', ciudad: 'San José\ncentro' }, { nombre: 'B', ciudad: '' }];
  const h = leerCSV(escribirCSV(['nombre', 'ciudad'], filas));
  assert.deepEqual(h.filas, filas);
});

await t('problema de cada celda: larga, foto, enlace, WhatsApp; vacía solo en textos', () => {
  const txt = { tipo: 'texto', limite: 10 };
  assert.equal(problemaCelda(txt, 'corto'), null);
  assert.deepEqual(problemaCelda(txt, 'x'.repeat(11)), { tipo: 'larga', largo: 11, limite: 10 });
  assert.deepEqual(problemaCelda(txt, ''), { tipo: 'vacia' });
  assert.deepEqual(problemaCelda({ tipo: 'foto' }, 'nofoto'), { tipo: 'foto' });
  assert.equal(problemaCelda({ tipo: 'foto' }, ''), null);
  assert.equal(problemaCelda({ tipo: 'foto' }, 'https://x.test/a.jpg'), null);
  assert.deepEqual(problemaCelda({ tipo: 'enlace' }, 'javascript:alert(1)'), { tipo: 'enlace' });
  assert.deepEqual(problemaCelda({ tipo: 'whatsapp' }, '123'), { tipo: 'whatsapp' });
  assert.equal(problemaCelda({ tipo: 'whatsapp' }, '+506 8888-1111'), null);
});

await t('revisarHoja(): celda a celda, cuentas, columnas que faltan y que sobran', () => {
  const cols = columnasDe(plantilla());
  const r = revisarHoja(cols, leerCSV('nombre;ciudad;extra;whatsapp;archivo\nUn nombre larguísimo que no cabe en el diseño;;x;123;a\nB;C;y;50611112222;b\n'));
  assert.deepEqual(r.faltan, ['horario', 'foto']);
  assert.deepEqual(r.sobran, ['extra'], 'whatsapp y archivo son columnas especiales');
  assert.equal(r.problemas.get('0:nombre').tipo, 'larga');
  assert.equal(r.problemas.get('0:ciudad').tipo, 'vacia');
  assert.equal(r.problemas.get('0:whatsapp').tipo, 'whatsapp');
  assert.deepEqual(r.cuenta, { vacia: 1, larga: 1, foto: 0, enlace: 0, whatsapp: 1 });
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

await t('una foto vacía o que no vale usa la de la plantilla; un WhatsApp malo deja el de la plantilla', () => {
  const cols = columnasDe(plantilla());
  for (const foto of ['', 'nofoto']) {
    const html = paginaDeFila(plantilla(), { nombre: 'X', foto, whatsapp: '12' }, cols);
    assert.ok(html.includes('https://x.test/plantilla.jpg'), `foto «${foto}» → la de la plantilla`);
    assert.ok(html.includes('wa.me/50600000000'), 'WhatsApp de la plantilla');
  }
  assert.equal(filaLimpia(cols, { foto: 'nofoto', nombre: 'Y' }).foto, '');
  assert.equal(filaLimpia(cols, { foto: 'nofoto', nombre: 'Y' }).nombre, 'Y', 'los textos no se tocan');
});

await t('un texto sin dato queda vacío; la plantilla no se toca', () => {
  const base = plantilla();
  assert.equal(rellenar(base, { nombre: 'X' }).content.title, 'X en ');
  assert.equal(base.content.title, '{{nombre}} en {{ Ciudad }}');
});

await t('seguridad: lo que trae la hoja no se cuela en el HTML', () => {
  const hoja = leerCSV('nombre;foto\n<script>alert(1)</script>;javascript:alert(1)\n');
  const [pag] = generarPaginas(plantilla(), hoja, columnasDe(plantilla()));
  assert.ok(!pag.html.includes('<script>alert(1)'), 'el texto se escapa');
  assert.ok(pag.html.includes('&lt;script&gt;'), 'y se ve como texto');
  assert.ok(!/javascript:alert/i.test(pag.html), 'una foto con javascript: no pasa');
  assert.ok(!pag.html.includes('"lotes"') && !pag.html.includes('plantilla.jpg"lim'), 'lo de page.content.lotes no sale en el HTML');
});

await t('nombres de archivo: de la columna archivo, si no de nombre, sin repetir', () => {
  assert.deepEqual(nombresDeArchivo(leerCSV('nombre;ciudad\nCafé Barva;a\nCafé Barva;b\n;c\n')), ['cafe-barva.html', 'cafe-barva-2.html', 'pagina-3.html']);
  assert.deepEqual(nombresDeArchivo(leerCSV('nombre;archivo\nA;sucursal-norte\nB;\n')), ['sucursal-norte.html', 'b.html']);
});

await t(`tope de ${MAX_FILAS} páginas por ZIP`, () => {
  const filas = Array.from({ length: MAX_FILAS + 3 }, (_, i) => `n${i}`).join('\n');
  const r = revisarHoja(columnasDe(plantilla()), leerCSV(`nombre\n${filas}\n`));
  assert.equal(r.filas, MAX_FILAS);
  assert.equal(r.recortadas, 3);
});

await t('instrucción para la IA: la fila de títulos exacta, el máximo de cada columna, el ejemplo y que no invente', () => {
  const txt = instruccionIA(columnasDe(plantilla()));
  assert.ok(txt.includes('\nnombre;ciudad;horario;foto;whatsapp\n'), 'fila de títulos');
  assert.ok(/- nombre: .*Máximo 28 caracteres.*«Café Barva»/.test(txt), 'máximo y ejemplo del tono');
  assert.ok(/- foto: .*https/.test(txt) && /- whatsapp: .*código de país/.test(txt));
  assert.ok(/No inventes/.test(txt) && /punto y coma/.test(txt));
});

await t('ZIP: se abre, nombres con tildes en UTF-8, cada página con sus datos y comprimido', async () => {
  const hoja = leerCSV('nombre;ciudad;archivo\nCafé Barva;San José;café-barva\nLa Esquina;Heredia;\n');
  const paginas = generarPaginas(plantilla(), hoja, columnasDe(plantilla()));
  const zip = await crearZip(paginas);
  const dentro = leerZip(zip);
  assert.deepEqual(Object.keys(dentro), ['cafe-barva.html', 'la-esquina.html']);
  assert.ok(dentro['cafe-barva.html'].includes('<title>Café Barva en San José</title>'));
  assert.ok(dentro['la-esquina.html'].includes('Bienvenidos a La Esquina'));
  const total = paginas.reduce((s, p) => s + Buffer.byteLength(p.html), 0);
  assert.ok(zip.length < total * 0.8, `comprimido (${zip.length} de ${total} bytes)`);
  assert.deepEqual(Object.keys(leerZip(await crearZip([{ nombre: 'añejo.html', html: 'x' }]))), ['añejo.html']);
});

console.log(`\n${ok} pruebas OK`);
