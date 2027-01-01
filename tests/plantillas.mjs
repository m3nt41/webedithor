// Prueba: plantillas de fábrica (src/plantillas/*.json, empaquetadas en plantillas-data.js) y la lógica de
// "Mis plantillas" / "Mis secciones" (core/plantillas.js). Node puro.
// Ejecutar: node tests/plantillas.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createBlock } from '../src/blocks/index.js';
import { huecosDe } from '../src/core/plan.js';
import { limite } from '../src/core/guiaia.js';
import { walk, createPage, normalizePage } from '../src/core/tree.js';
import { validarPagina } from '../src/core/validar.js';
import { traducirMuestras, recorrerTextos, esTextoDeMuestra } from '../src/i18n/muestras.js';
import { PLANTILLAS_GZ } from '../src/plantillas/plantillas-data.js';
import {
  leerMias, guardarPagina, guardarSeccion, quitar, paginaDesde, seccionesDesde, seccionDesde,
  exportarMias, importarMias, deFabrica, MAX_MIAS,
} from '../src/core/plantillas.js';

let ok = 0;
const t = (nombre, fn) => { fn(); ok++; console.log('OK  ', nombre); };
const sinNumero = (s) => String(s ?? '').replace(/\s*\d+$/, '');

const CARPETA = 'src/plantillas';
const archivos = readdirSync(CARPETA).filter((f) => f.endsWith('.json'));
const plantillas = archivos.map((f) => JSON.parse(readFileSync(`${CARPETA}/${f}`, 'utf8')));

t('plantillas-data.js está al día con los .json de la carpeta (si no: npm run gen:plantillas)', () => {
  const empaquetadas = PLANTILLAS_GZ.map((b) => JSON.parse(gunzipSync(Buffer.from(b, 'base64')).toString('utf8')));
  assert.equal(empaquetadas.length, plantillas.length);
  for (const p of plantillas) {
    const e = empaquetadas.find((x) => x.id === p.id);
    assert.ok(e, `${p.id} no está empaquetada`);
    assert.equal(JSON.stringify(e), JSON.stringify(p), `${p.id}: el paquete es viejo`);
  }
  // en orden ("orden"), la cafetería primero
  assert.equal(empaquetadas[0].id, 'cafeteria');
  const ordenes = empaquetadas.map((p) => p.orden ?? 99);
  assert.deepEqual(ordenes, [...ordenes].sort((a, b) => a - b));
});

t('las plantillas clásicas y las colecciones tienen nombre, descripción y página en ambos idiomas', () => {
  assert.ok(plantillas.length >= 4);
  for (const p of plantillas) {
    for (const l of ['es', 'en']) {
      assert.ok(p.nombre?.[l] && p.descripcion?.[l], `${p.id}: nombre/descripcion ${l}`);
      assert.equal(p.paginas[l]?.type, 'page', `${p.id}: página ${l}`);
      assert.equal(p.paginas[l].content.lang, l, `${p.id}: lang ${l}`);
    }
    assert.equal(p.paginas.es.children.length, p.paginas.en.children.length, `${p.id}: mismas secciones en los dos idiomas`);
  }
});

t('cada página pasa el validador sin errores y sin perder nada al normalizar', () => {
  for (const p of plantillas) for (const l of ['es', 'en']) {
    const v = validarPagina(p.paginas[l]);
    assert.deepEqual(v.errores, [], `${p.id}/${l}: ${v.errores.map((e) => e.mensaje).join(' | ')}`);
    const informe = {};
    normalizePage(structuredClone(p.paginas[l]), informe);
    assert.equal(informe.quitados, 0, `${p.id}/${l}`);
  }
});

t('textos dentro de los límites (los de muestra sin rellenar los vigila gen-plantillas), y los enlaces #ancla llevan a una sección', () => {
  const fallos = []; // se juntan todos para verlos de una vez
  for (const p of plantillas) for (const l of ['es', 'en']) {
    const pagina = p.paginas[l];
    const anclas = new Set(pagina.children.map((s) => s.content.anchor).filter(Boolean));
    walk(pagina, (n) => { if (n.content?.anchor) anclas.add(n.content.anchor); });
    for (const s of pagina.children) {
      const b = s.content.bloque;
      if (!b || b.id === 'marquesina') continue;
      const ref = huecosDe(traducirMuestras(createBlock(b.id, b.forma, b.estilo), l));
      const tope = new Map();
      ref.forEach((h) => { const k = `${h.type}|${sinNumero(h.name)}`; tope.set(k, Math.max(tope.get(k) ?? 0, limite(h))); });
      for (const h of huecosDe(s)) {
        if (h.type === 'image') continue;
        const ctx = `${p.id}/${l} · ${b.id}/${b.forma} · ${h.name}`;
        const txt = h.content.text;
        if (!(typeof txt === 'string' && txt.trim())) fallos.push(`${ctx}: vacío`);
        const max = tope.get(`${h.type}|${sinNumero(h.name)}`);
        if (max && txt.length > max) fallos.push(`${ctx}: «${txt}» (${txt.length}) pasa del límite ${max}`);
      }
    }
    walk(pagina, (n) => {
      const h = n.content?.href;
      if (typeof h === 'string' && h.length > 1 && h.startsWith('#') && !anclas.has(h.slice(1))) fallos.push(`${p.id}/${l}: «${n.content.text}» → ${h} no existe`);
    });
  }
  assert.deepEqual(fallos, []);
});

t('la versión en inglés no deja español (ni textos, ni anclas)', () => {
  for (const p of plantillas) {
    const textos = [];
    recorrerTextos(p.paginas.en, (x) => { if (esTextoDeMuestra(x)) textos.push(x); });
    const limpio = textos.join(' | ').replace(/Barrio \w+|San José|Tarrazú|Río Oro|Mónica|Andrés|Sonríe|Curridabat|Colón|colón|Amón|SINPE Móvil|Escalante|Calle \d+|Avenida \d+, calle \d+|Parque Francia|Los Yoses|Heredia|Barva|Navaja|Respira|Trazo/g, '');
    assert.ok(!/[¿¡ñ]|ción\b|\b(los|las|para|con|del|una)\b/i.test(limpio), `${p.id}: restos en español: ${limpio}`);
    walk(p.paginas.en, (n) => { assert.ok(!['servicios', 'precios', 'contacto', 'preguntas', 'carta', 'locales', 'inicio', 'tienda'].includes(n.content?.anchor), `${p.id}: ancla ${n.content?.anchor}`); });
  }
});

t('deFabrica: elige el idioma y, si falta, el español', () => {
  const p = plantillas.find((x) => x.id === 'barberia');
  assert.equal(deFabrica(p, 'en').nombre, 'Barbershop');
  assert.equal(deFabrica(p, 'es').page.content.lang, 'es');
  assert.equal(deFabrica({ id: 'x', nombre: { es: 'Solo' }, descripcion: { es: 'd' }, paginas: { es: createPage() } }, 'en').nombre, 'Solo');
});

// ---- Mis plantillas y Mis secciones ----
const pagina = () => {
  const p = createPage();
  p.content.title = 'La de Ana';
  p.children = [createBlock('hero', 'claro'), createBlock('services'), createBlock('contact')];
  return p;
};

t('guardar una página y una sección; leer lo guardado de vuelta', () => {
  let m = leerMias(null);
  assert.deepEqual(m, { paginas: [], secciones: [] });
  m = guardarPagina(m, pagina(), '  Cliente   Ana ');
  m = guardarSeccion(m, pagina().children[1], 'Servicios de la casa');
  assert.equal(m.paginas[0].nombre, 'Cliente Ana');
  assert.equal(m.secciones[0].nombre, 'Servicios de la casa');
  const otra = leerMias(JSON.stringify(m));
  assert.equal(otra.paginas.length, 1);
  assert.equal(otra.paginas[0].page.children.length, 3);
  assert.equal(otra.secciones[0].nodo.type, 'section');
  // sin nombre: el título de la página
  assert.equal(guardarPagina(leerMias(null), pagina(), '   ').paginas[0].nombre, 'La de Ana');
});

t('el límite protege cada lista sin desplazar entradas ni bloquear la otra', () => {
  let m = leerMias(null);
  const p = pagina();
  for (let i = 0; i < MAX_MIAS; i++) m = guardarPagina(m, createPage(), `P${i}`);
  assert.equal(m.paginas.length, MAX_MIAS);
  assert.equal(m.paginas[0].nombre, `P${MAX_MIAS - 1}`);
  assert.ok(guardarPagina(m, p, 'Otra') === m);
  assert.equal(m.paginas.at(-1).nombre, 'P0');
  for (let i = 0; i < MAX_MIAS; i++) m = guardarSeccion(m, p.children[0], `S${i}`);
  assert.equal(m.secciones.length, MAX_MIAS);
  assert.ok(guardarSeccion(m, p.children[0], 'Otra') === m);
  assert.equal(m.secciones.at(-1).nombre, 'S0');
});

t('importar descuenta IDs repetidos antes del límite y acepta o rechaza ambas listas juntas', () => {
  const p = pagina();
  const lote = (n) => ({
    paginas: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, page: p })),
    secciones: Array.from({ length: n }, (_, i) => ({ id: 's' + i, nodo: p.children[0] })),
  });
  const m = lote(MAX_MIAS - 1);
  const lleno = lote(MAX_MIAS);
  const archivo = exportarMias({ ...lleno, paginas: [...lleno.paginas, ...lleno.paginas] });
  const r = importarMias(m, archivo);
  assert.equal(r.nuevas, 2);
  assert.equal(r.mias.paginas.length, MAX_MIAS);
  assert.equal(r.mias.secciones.length, MAX_MIAS);
  assert.equal(importarMias(r.mias, archivo).nuevas, 0);
  for (const tipo of ['paginas', 'secciones']) {
    const grande = lote(MAX_MIAS + 1);
    const antes = JSON.stringify(m);
    const fallo = importarMias(m, exportarMias({ ...lleno, [tipo]: grande[tipo] }));
    assert.ok(fallo.error);
    assert.equal(fallo.nuevas, 0);
    assert.equal(fallo.faltan[tipo], 1);
    assert.ok(fallo.mias === m);
    assert.equal(JSON.stringify(m), antes);
  }
  const ambos = importarMias(leerMias(null), exportarMias(lote(MAX_MIAS + 2)));
  assert.deepEqual(ambos.faltan, { paginas: 2, secciones: 2 });
});

t('lo guardado roto o raro no rompe nada; solo secciones de verdad entran en Mis secciones', () => {
  for (const malo of ['{', 'null', '[]', '"x"', JSON.stringify({ paginas: 'no', secciones: [null, 3, {}] })]) {
    assert.deepEqual(leerMias(malo), { paginas: [], secciones: [] }, malo);
  }
  const conTitulo = guardarSeccion(leerMias(null), createBlock('hero').children[0], 'no es sección');
  assert.equal(conTitulo.secciones.length, 0);
});

t('SEGURIDAD: lo que entra pasa por normalizePage (enlaces javascript: fuera)', () => {
  const p = pagina();
  walk(p, (n) => { if (n.type === 'button') n.content.href = 'javascript:alert(1)'; });
  const m = leerMias(JSON.stringify({ paginas: [{ id: 'a', nombre: 'x', t: 1, page: p }], secciones: [{ id: 'b', nombre: 'y', t: 1, nodo: p.children[0] }] }));
  const todo = JSON.stringify(m);
  assert.ok(!todo.includes('javascript:'), 'se coló un javascript:');
  assert.equal(m.paginas.length, 1);
});

t('usar una plantilla: página con ids nuevos; añadir sus secciones: ids nuevos y anclas que no chocan', () => {
  const p = normalizePage(pagina());
  const nueva = paginaDesde(p);
  assert.notEqual(nueva.id, p.id);
  const ids = new Set(); walk(p, (n) => ids.add(n.id));
  walk(nueva, (n) => assert.ok(!ids.has(n.id), 'id repetido'));
  const extra = seccionesDesde(p, p);
  assert.equal(extra.length, 3);
  const anclas = [...p.children, ...extra].map((s) => s.content.anchor).filter(Boolean);
  assert.equal(new Set(anclas).size, anclas.length, `anclas repetidas: ${anclas}`);
  assert.ok(anclas.includes('servicios-2'));
  // los enlaces de lo añadido llevan a SUS secciones (el botón del hero apuntaba a #servicios -> ahora #servicios-2)
  const hrefs = []; extra.forEach((x) => walk(x, (n) => { if (n.content?.href?.startsWith('#')) hrefs.push(n.content.href); }));
  assert.ok(hrefs.includes('#servicios-2') && !hrefs.includes('#servicios'), hrefs.join());
  const s = seccionDesde(p.children[1]);
  assert.notEqual(s.id, p.children[1].id);
  assert.equal(seccionDesde({ type: 'heading' }), null);
});

t('exportar e importar: junta sin repetir, quita y rechaza archivos que no son de plantillas', () => {
  let a = guardarPagina(leerMias(null), pagina(), 'Uno');
  a = guardarSeccion(a, pagina().children[0], 'Portada');
  const archivo = exportarMias(a);
  // en otro navegador vacío
  const r = importarMias(leerMias(null), archivo);
  assert.equal(r.error, null);
  assert.equal(r.nuevas, 2);
  // otra vez lo mismo: nada nuevo
  const r2 = importarMias(r.mias, archivo);
  assert.equal(r2.nuevas, 0);
  assert.equal(r2.mias.paginas.length, 1);
  assert.equal(importarMias(a, '{"app":"otra"}').error, 'galeria.archivoRaro');
  assert.equal(importarMias(a, 'no es json').error, 'galeria.archivoRaro');
  // un .json de página normal tampoco es de plantillas
  assert.equal(importarMias(a, JSON.stringify({ app: 'editor-landings', version: 1, page: pagina() })).error, 'galeria.archivoRaro');
  const sin = quitar(a, 'paginas', a.paginas[0].id);
  assert.equal(sin.paginas.length, 0);
  assert.equal(sin.secciones.length, 1);
});

console.log(`\n${ok} comprobaciones OK`);
