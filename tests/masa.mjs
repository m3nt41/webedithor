// Prueba de la lógica de PÁGINAS EN MASA (core/masa.js): casillas, columnas conectadas (con tipo, límite y ejemplo),
// las que se proponen solas, emparejar una hoja ajena, CSV, revisión celda a celda, rellenar (celda vacía = plantilla),
// seguridad, nombres de archivo, instrucción para la IA y ZIP. Node, sin navegador. Ejecutar: node tests/masa.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { createPage, createNode, normalizePage, walk } from '../src/core/tree.js';
import {
  clave, casillasDe, ponerCasilla, limiteDe, sugerirColumna, columnasDe, columnasAuto, lotesDe, usaWhatsapp, emparejar,
  leerCSV, celdasDe, extraerCSV, escribirCSV, problemaCelda, revisarHoja, rellenar, filaLimpia, filaVacia,
  nombresDeArchivo, paginaDeFila, generarPaginas, instruccionIA, crearZip, MAX_FILAS, MAX_DEMO, esDemo, topeDescarga, indicesDePagina,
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

/** Plantilla de prueba: logo, título, texto, horario, foto, botón con enlace, botón de WhatsApp, reserva y flotante. */
function plantilla() {
  const p = createPage();
  p.content.title = 'Café Barva';
  p.content.waFlotante = '50600000000';
  const s = createNode('section', { name: 'Hero' });
  s.children.push(
    createNode('text', { name: 'Logo', content: { text: 'Barva' } }),
    createNode('heading', { name: 'Título', content: { text: 'Café de Barva', level: 1 } }),
    createNode('text', { name: 'Texto', content: { text: 'Granos de seis fincas de Heredia, tostados cada martes.' } }),
    createNode('text', { name: 'Horario', content: { text: 'De lunes a sábado, 7:00 a 19:00' } }),
    createNode('image', { name: 'Foto', content: { src: 'https://x.test/plantilla.jpg', alt: 'El café' } }),
    createNode('button', { name: 'Ver carta', content: { text: 'Ver la carta', href: 'https://x.test/carta' } }),
    createNode('button', { name: 'Escribir', content: { text: 'Escríbenos', href: 'https://wa.me/50600000000?text=Hola' } }),
    createNode('container', { name: 'Reserva', content: { reserva: { numero: '50600000000', mensaje: 'Hola, quiero reservar:' } }, children: [
      createNode('container', { name: 'Campo', children: [createNode('text', { name: 'Etiqueta', content: { text: 'Día' } }), createNode('text', { name: 'Opciones', content: { text: 'Hoy, Mañana' } })] }),
      createNode('button', { name: 'Reservar', content: { text: 'Reservar' } }),
    ] }),
  );
  p.children.push(s);
  return normalizePage(p);
}
const demo = () => normalizePage(JSON.parse(readFileSync('docs/demo-cafe.json', 'utf8')).page);
/** La casilla de un nodo por su nombre (y campo o tipo). */
const casilla = (page, nombre, campo = 'text') => casillasDe(page).find((c) => c.nombre === nombre && (c.campo === campo || c.tipo === campo));
/** Página con conexiones: { col: [nombre de casilla | [nombre, campo] | 'whatsapp', …] }. */
function conectada(page, mapa) {
  page.content.lotes = { columnas: Object.entries(mapa).map(([col, nombres]) => ({ col, en: nombres.map((n) => (n === 'whatsapp' ? 'whatsapp' : (Array.isArray(n) ? casilla(page, ...n) : casilla(page, n)).k)) })) };
  return page;
}

await t('clave(): mayúsculas, tildes y espacios no importan', () => {
  assert.equal(clave(' Teléfono fijo '), 'telefono_fijo');
  assert.equal(clave('NOMBRE'), 'nombre');
  assert.equal(clave('Dirección (calle)'), 'direccion_calle');
});

await t('casillas de la demo: título, descripción, WhatsApp, fotos de fondo, textos; sin adornos ni el enlace de WhatsApp', () => {
  const cs = casillasDe(demo());
  assert.deepEqual(cs.slice(0, 3).map((c) => c.tipo), ['titulo', 'desc', 'whatsapp']);
  assert.equal(cs[2].valor, '50600000000');
  assert.equal(new Set(cs.map((c) => c.k)).size, cs.length, 'cada casilla tiene su clave');
  assert.ok(cs.some((c) => c.tipo === 'h1' && c.valor === 'Café de Barva'));
  assert.ok(cs.some((c) => c.tipo === 'fondo' && c.seccion === 'Hero'));
  assert.ok(!cs.some((c) => c.tipo === 'enlace' && /wa\.me/.test(c.valor)), 'el destino de WhatsApp va con el número');
  assert.ok(!cs.some((c) => c.tipo === 'texto' && !/[\p{L}\p{N}]/u.test(c.valor) && c.valor.trim()), 'sin adornos (✦, ·)');
});

await t('límite de caracteres: sale del texto de la plantilla, con tope por tipo', () => {
  assert.equal(limiteDe('h1', 'Café de Barva'), 25);
  assert.equal(limiteDe('h1', 'x'.repeat(60)), 70);
  assert.equal(limiteDe('h1', ''), 70);
  assert.equal(limiteDe('boton', 'Reservar'), 16);
  assert.equal(limiteDe('texto', 'x'.repeat(40)), 60);
  assert.equal(limiteDe('titulo', 'lo que sea'), 60);
  assert.equal(limiteDe('desc', ''), 160);
  assert.equal(limiteDe('foto', 'https://x'), null);
  assert.equal(limiteDe('whatsapp', '506'), null);
});

await t('sugerirColumna(): nombres que se entienden y sin repetir', () => {
  const p = plantilla();
  assert.equal(sugerirColumna(casilla(p, 'Título'), []), 'titulo');
  assert.equal(sugerirColumna(casilla(p, 'Título'), ['titulo']), 'hero_titulo');
  assert.equal(sugerirColumna(casilla(p, 'Título'), ['titulo', 'hero_titulo']), 'hero_titulo_2');
  assert.equal(sugerirColumna(casilla(p, 'Ver carta', 'href'), []), 'ver_carta_enlace');
  assert.equal(sugerirColumna(casillasDe(p)[0], []), 'titulo_pagina');
  assert.equal(sugerirColumna(casillasDe(p).find((c) => c.tipo === 'whatsapp'), []), 'whatsapp');
});

await t('columnas que se proponen solas: nombre, titulo, subtitulo, foto y whatsapp', () => {
  const p = plantilla();
  const auto = columnasAuto(p);
  assert.deepEqual(auto.map((c) => c.col), ['nombre', 'titulo', 'subtitulo', 'foto', 'whatsapp']);
  p.content.lotes = { columnas: auto };
  assert.deepEqual(columnasDe(p).map((c) => c.ejemplo), ['Barva', 'Café de Barva', 'Granos de seis fincas de Heredia, tostados cada martes.', 'https://x.test/plantilla.jpg', '50600000000']);
  assert.deepEqual(columnasAuto(demo()).map((c) => c.col), ['nombre', 'titulo', 'subtitulo', 'foto', 'whatsapp'], 'en la demo del café también');
  assert.deepEqual(columnasAuto(normalizePage(createPage())), [], 'página vacía: nada');
});

await t('lotesDe(): limpia lo que trae un .json (basura, formato viejo, repetidas, «archivo»)', () => {
  assert.deepEqual(lotesDe({ content: {} }), []);
  assert.deepEqual(lotesDe({ content: { lotes: { columnas: { nombre: { ejemplo: 'x' } } } } }), [], 'el formato viejo del prototipo no se lee');
  const l = lotesDe({ content: { lotes: { columnas: [{ col: 'Teléfono', en: ['a:text', 'a:text', 5] }, { col: 'telefono', en: [] }, { col: 'archivo', en: [] }, null, { col: '', en: [] }, { col: 'x' }] } } });
  assert.deepEqual(l, [{ col: 'telefono', en: ['a:text'] }, { col: 'x', en: [] }]);
});

await t('columnasDe(): tipo, límite (el menor), ejemplo, dónde sale; borrado → sin conectar; no mezcla tipos; extras detrás', () => {
  const p = conectada(plantilla(), { nombre: ['Logo', 'Título'], foto: [['Foto', 'src'], 'Logo'], wa: ['whatsapp'], perdida: [] });
  p.content.lotes.columnas.push({ col: 'borrada', en: ['no-existe:text'] });
  const cols = columnasDe(p, ['notas', 'nombre', 'archivo']);
  const c = Object.fromEntries(cols.map((x) => [x.col, x]));
  assert.deepEqual(cols.map((x) => x.col), ['nombre', 'foto', 'wa', 'perdida', 'borrada', 'notas', 'archivo']);
  assert.equal(c.nombre.tipo, 'texto');
  assert.equal(c.nombre.limite, Math.min(limiteDe('texto', 'Barva'), limiteDe('h1', 'Café de Barva')));
  assert.deepEqual(c.nombre.usos, ['Hero › Logo', 'Hero › Título']);
  assert.equal(c.foto.tipo, 'foto');
  assert.equal(c.foto.casillas.length, 1, 'el Logo (texto) no entra en una columna de foto');
  assert.equal(c.wa.tipo, 'whatsapp');
  assert.equal(c.borrada.conectada, false);
  assert.equal(c.perdida.tipo, 'libre');
  assert.equal(c.notas.conectada, false);
  assert.equal(c.archivo.tipo, 'archivo');
});

await t('emparejar(): por nombre, por parecido (Teléfono → whatsapp) y con sitios de la página («Horario»); el resto, suelto', () => {
  const p = conectada(plantilla(), { nombre: ['Logo'], titulo: ['Título'], whatsapp: ['whatsapp'] });
  const r = emparejar(['Nombre del negocio', 'Teléfono', 'TITULO', 'Horario', 'Notas', 'archivo', 'celular'], p);
  assert.equal(r.mapa.nombre_del_negocio, 'nombre');
  assert.equal(r.mapa.telefono, 'whatsapp');
  assert.equal(r.mapa.titulo, 'titulo');
  assert.equal(r.mapa.horario, 'horario');
  assert.deepEqual(r.nuevas, [{ col: 'horario', en: [casilla(p, 'Horario').k] }]);
  assert.deepEqual(r.sueltas, ['notas', 'archivo', 'celular'], 'celular también es WhatsApp, pero ya lo tomó Teléfono');
  // sin columna de WhatsApp conectada, "telefono" se conecta solo al WhatsApp de la página
  const r2 = emparejar(['telefono'], conectada(plantilla(), { nombre: ['Logo'] }));
  assert.deepEqual(r2.nuevas, [{ col: 'telefono', en: ['whatsapp'] }]);
});

await t('emparejar(): la cabecera exacta conserva su conexión aunque un sinónimo aparezca primero', () => {
  const p = conectada(plantilla(), { titulo: ['Título'] });
  const r = emparejar(['Titular', 'Título'], p);
  assert.deepEqual(r.mapa, { titular: 'titular', titulo: 'titulo' });
  assert.deepEqual(r.sueltas, ['titular']);
});

await t('leerCSV(): Excel en español (;), comas, tabuladores (copiado de Sheets), comillas, saltos dentro y BOM', () => {
  const a = leerCSV('﻿Nombre;Ciudad\r\nCafé Barva;"San José; centro"\r\n\r\n"La ""Esquina""";Heredia\r\n');
  assert.deepEqual(a.columnas, ['nombre', 'ciudad']);
  assert.deepEqual(a.filas, [{ nombre: 'Café Barva', ciudad: 'San José; centro' }, { nombre: 'La "Esquina"', ciudad: 'Heredia' }]);
  const b = leerCSV('nombre,texto\nX,"línea 1\nlínea 2"');
  assert.equal(b.filas[0].texto, 'línea 1\nlínea 2');
  assert.deepEqual(celdasDe('Barva\tCafé de Barva\nRosa\tSoda Rosa\n'), [['Barva', 'Café de Barva'], ['Rosa', 'Soda Rosa']]);
  assert.deepEqual(leerCSV(''), { columnas: [], titulos: [], filas: [] });
});

await t('leerCSV(): comas entre comillas y encabezados que normalizan igual conservan todas las celdas', () => {
  const separador = leerCSV('Nombre;"Título, meta, web"\nNiebla;"Acá, o allá"');
  assert.deepEqual(separador.filas, [{ nombre: 'Niebla', titulo_meta_web: 'Acá, o allá' }]);
  const hoja = leerCSV('Nombre;"Título, meta, web";Título;Titulo;Titulo_2\nNiebla;"Acá, o allá";Visible;Navegador;Reservado');
  assert.deepEqual(hoja.columnas, ['nombre', 'titulo_meta_web', 'titulo', 'titulo_3', 'titulo_2']);
  assert.deepEqual(hoja.filas, [{
    nombre: 'Niebla', titulo_meta_web: 'Acá, o allá', titulo: 'Visible', titulo_3: 'Navegador', titulo_2: 'Reservado',
  }]);
});

await t('extraerCSV(): la respuesta de una IA con ``` y frases alrededor', () => {
  assert.equal(extraerCSV('¡Claro! Aquí tienes:\n```csv\nnombre;titulo\nA;B\n```\nEspero que sirva.', ['nombre', 'titulo']), 'nombre;titulo\nA;B');
  assert.equal(extraerCSV('Te paso la tabla:\nnombre;titulo\nA;B', ['nombre', 'titulo']), 'nombre;titulo\nA;B');
});

await t('escribirCSV(): punto y coma, BOM y comillas; se vuelve a leer igual', () => {
  const filas = [{ nombre: 'Café; Barva', texto: 'Dice "hola"' }, { nombre: 'X', texto: 'a\nb' }];
  const csv = escribirCSV(['nombre', 'texto'], filas);
  assert.ok(csv.startsWith('﻿nombre;texto\r\n'));
  assert.deepEqual(leerCSV(csv).filas, filas);
});

await t('problemaCelda(): vacía = aviso (con lo de la plantilla); larga, foto, enlace y WhatsApp = problema; sin conectar, nada', () => {
  const p = conectada(plantilla(), { titulo: ['Título'], foto: [['Foto', 'src']], carta: [['Ver carta', 'href']], whatsapp: ['whatsapp'] });
  const c = Object.fromEntries(columnasDe(p, ['notas']).map((x) => [x.col, x]));
  assert.deepEqual(problemaCelda(c.titulo, ''), { tipo: 'vacia', ejemplo: 'Café de Barva' });
  assert.deepEqual(problemaCelda(c.titulo, 'x'.repeat(30)), { tipo: 'larga', largo: 30, limite: 25 });
  assert.equal(problemaCelda(c.titulo, 'Soda Doña Rosa'), null);
  assert.equal(problemaCelda(c.foto, 'nofoto').tipo, 'foto');
  assert.equal(problemaCelda(c.foto, 'https://x.test/a.jpg'), null);
  assert.equal(problemaCelda(c.carta, 'javascript:alert(1)').tipo, 'enlace');
  assert.equal(problemaCelda(c.whatsapp, '123').tipo, 'whatsapp');
  assert.equal(problemaCelda(c.whatsapp, '+506 8888-1111'), null);
  assert.equal(problemaCelda(c.notas, ''), null);
});

await t('revisarHoja(): estado por fila (bien, aviso, mal), las vacías no son páginas, y el tope', () => {
  const p = conectada(plantilla(), { nombre: ['Logo'], titulo: ['Título'] });
  const cols = columnasDe(p);
  const r = revisarHoja(cols, [{ nombre: 'A', titulo: 'B' }, { nombre: 'A' }, {}, { nombre: 'A', titulo: 'x'.repeat(40) }]);
  assert.deepEqual(r.estado, ['bien', 'aviso', null, 'mal']);
  assert.equal(r.paginas, 3);
  assert.equal(r.malas, 1);
  assert.equal(r.avisos, 1);
  assert.ok(filaVacia(cols, { otra: 'x' }), 'una fila con datos solo en columnas que no existen está vacía');
  const muchas = revisarHoja(cols, Array.from({ length: MAX_FILAS + 3 }, () => ({ nombre: 'x', titulo: 'y' })));
  assert.equal(muchas.paginas, MAX_FILAS);
  assert.equal(muchas.recortadas, 3);
});

await t('rellenar(): cambia sus casillas en una COPIA; vacía = plantilla; el WhatsApp cambia en todos lados; sin conexiones', () => {
  const p = conectada(plantilla(), { nombre: ['Logo'], titulo: ['Título'], whatsapp: ['whatsapp'], foto: [['Foto', 'src']] });
  p.content.lotes.columnas[0].en.push(casillasDe(p)[0].k); // el nombre también en el título de la pestaña
  const antes = JSON.stringify(p);
  const r = rellenar(p, columnasDe(p), { nombre: 'Doña Rosa', titulo: '', whatsapp: '+506 8888-1111' });
  assert.equal(JSON.stringify(p), antes, 'la plantilla no se toca');
  assert.equal(r.content.title, 'Doña Rosa');
  assert.equal(r.content.waFlotante, '50688881111');
  assert.equal(r.content.lotes, undefined, 'las conexiones no viajan a la página generada');
  const textos = []; let res, wa, img;
  walk(r, (n) => { if (n.type === 'text' || n.type === 'heading') textos.push(n.content.text); if (n.content?.reserva) res = n.content.reserva.numero; if (/wa\.me/.test(n.content?.href ?? '')) wa = n.content.href; if (n.type === 'image') img = n.content.src; });
  assert.ok(textos.includes('Doña Rosa'));
  assert.ok(textos.includes('Café de Barva'), 'título vacío → el de la plantilla');
  assert.equal(res, '50688881111');
  assert.equal(wa, 'https://wa.me/50688881111?text=Hola');
  assert.equal(img, 'https://x.test/plantilla.jpg');
});

await t('paginaDeFila(): lo que no vale usa lo de la plantilla y nada peligroso llega al HTML', () => {
  const p = conectada(plantilla(), { nombre: ['Logo'], foto: [['Foto', 'src']], carta: [['Ver carta', 'href']], whatsapp: ['whatsapp'] });
  const cols = columnasDe(p);
  const h = paginaDeFila(p, cols, { nombre: '<script>alert(1)</script>', foto: 'nofoto', carta: 'javascript:alert(1)', whatsapp: '12' });
  assert.ok(!h.includes('<script>alert(1)'), 'el texto se escapa');
  assert.ok(h.includes('&lt;script&gt;'));
  assert.ok(h.includes('https://x.test/plantilla.jpg'), 'foto mala → la de la plantilla');
  assert.ok(h.includes('https://x.test/carta') && !h.includes('javascript:alert'), 'enlace malo → el de la plantilla');
  assert.ok(h.includes('wa.me/50600000000'), 'WhatsApp malo → el de la plantilla');
  assert.deepEqual(filaLimpia(cols, { foto: 'nofoto', nombre: 'x' }), { foto: '', nombre: 'x' });
});

await t('nombres de archivo: número de fila delante; «archivo», si no «nombre»; sin tildes; filas vacías = null', () => {
  const p = conectada(plantilla(), { nombre: ['Logo'], titulo: ['Título'] });
  const cols = columnasDe(p, ['archivo']);
  assert.deepEqual(nombresDeArchivo(cols, [{ nombre: 'Café Barva' }, {}, { nombre: 'Café Barva' }, { archivo: 'Mi Página', nombre: 'X' }, { titulo: 'Solo título' }]),
    ['01-cafe-barva.html', null, '03-cafe-barva.html', '04-mi-pagina.html', '05-solo-titulo.html']);
  // el caso de m3nt41: nombre solo en la fila 1, las demás caen al título → el número dice cuál es cuál
  assert.deepEqual(nombresDeArchivo(cols, [{ nombre: 'hola', titulo: 'Lugar' }, { titulo: 'Lugar' }, { titulo: 'Lugar' }, {}]),
    ['01-hola.html', '02-lugar.html', '03-lugar.html', null]);
  // con 100 filas o más, tres cifras (se ordenan bien en la carpeta)
  const muchas = Array.from({ length: 120 }, (_, i) => ({ nombre: 'N' + i }));
  assert.equal(nombresDeArchivo(cols, muchas)[0], '001-n0.html');
  assert.equal(nombresDeArchivo(cols, [{ titulo: '¡!' }])[0], '01-pagina.html');
});

await t('la demo pública (build:demo) descarga solo las primeras páginas; el editor normal no tiene tope', () => {
  assert.equal(esDemo(), false); // fuera de Vite (y en el build normal) no es la demo
  assert.equal(topeDescarga(), MAX_FILAS);
  assert.equal(topeDescarga(true), MAX_DEMO);
  assert.equal(MAX_DEMO, 3);
  assert.deepEqual(indicesDePagina(['01-a.html', null, '03-b.html', '04-c.html']), [0, null, 1, 2]);
});

await t('generarPaginas(): una por fila con datos, en orden', () => {
  const p = conectada(plantilla(), { nombre: ['Logo'] });
  const paginas = generarPaginas(p, columnasDe(p), [{ nombre: 'Uno' }, {}, { nombre: 'Dos' }]);
  assert.deepEqual(paginas.map((x) => x.nombre), ['01-uno.html', '03-dos.html']);
  assert.ok(paginas[1].html.includes('Dos'));
});

await t('la demo solo renderiza las tres páginas que entrega en el ZIP', () => {
  const p = conectada(plantilla(), { nombre: ['Logo'] });
  let renderizadas = 0;
  p.toJSON = () => { renderizadas++; return { ...p, toJSON: undefined }; };
  const filas = [{ nombre: 'Uno' }, {}, { nombre: 'Dos' }, { nombre: 'Tres' }, { nombre: 'Cuatro' }];
  const paginas = generarPaginas(p, columnasDe(p), filas, MAX_DEMO);
  assert.deepEqual(paginas.map((x) => x.nombre), ['01-uno.html', '03-dos.html', '04-tres.html']);
  assert.equal(renderizadas, MAX_DEMO);
});

await t('la instrucción para la IA: solo las columnas conectadas, con sus máximos y el ejemplo', () => {
  const p = conectada(plantilla(), { nombre: ['Logo'], titulo: ['Título'], foto: [['Foto', 'src']], whatsapp: ['whatsapp'] });
  const txt = instruccionIA(columnasDe(p, ['notas']));
  assert.ok(txt.includes('nombre;titulo;foto;whatsapp\n'));
  assert.ok(!txt.includes('notas'));
  assert.match(txt, /- titulo: .*Máximo 25 caracteres.*Café de Barva/);
  assert.match(txt, /- whatsapp: /);
  assert.ok(usaWhatsapp(p));
});

await t('ponerCasilla(): la foto de fondo es un estilo; un nodo que ya no está devuelve false', () => {
  const d = demo();
  const fondo = casillasDe(d).find((c) => c.tipo === 'fondo');
  assert.ok(ponerCasilla(d, fondo, 'https://x.test/f.jpg'));
  let v; walk(d, (n) => { if (n.id === fondo.id) v = n.styles.base.fondoImagen; });
  assert.equal(v, 'https://x.test/f.jpg');
  assert.equal(ponerCasilla(d, { id: 'nada', campo: 'text', tipo: 'texto' }, 'x'), false);
});

await t('crearZip(): un ZIP válido, comprimido y con nombres en UTF-8', async () => {
  const p = conectada(plantilla(), { nombre: ['Logo'], titulo: ['Título'] });
  const paginas = generarPaginas(p, columnasDe(p), [{ nombre: 'Café Barva', titulo: 'Café de Barva' }, { nombre: 'Doña Rosa', titulo: 'Soda Doña Rosa' }]);
  const zip = await crearZip([...paginas, { nombre: 'ñandú.html', html: 'hola' }]);
  const dentro = leerZip(zip);
  assert.deepEqual(Object.keys(dentro), ['01-cafe-barva.html', '02-dona-rosa.html', 'ñandú.html']);
  assert.ok(dentro['02-dona-rosa.html'].includes('Soda Doña Rosa'));
  const total = paginas.reduce((s, x) => s + Buffer.byteLength(x.html), 0);
  assert.ok(zip.length < total * 0.8, `comprimido (${zip.length} de ${total} bytes)`);
});

console.log(`\n${ok} pruebas OK`);
