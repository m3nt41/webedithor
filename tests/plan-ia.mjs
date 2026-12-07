// Prueba de la lógica de la IA de chat (plan 1 y plan 2, guía, extracción de JSON). Node, sin navegador.
// La guía enseña el plan 2 (fase C: listas de largo libre y efectos); el plan 1 se sigue leyendo al pegar.
// Ejecutar: node tests/plan-ia.mjs
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { BLOCKS, createBlock } from '../src/blocks/index.js';
import { huecosDe, construirPlan, variantesIA, leerEntrada, extraerJSON, enlaceValido, srcValido, fondoValido, avisosEnlaces } from '../src/core/plan.js';
import { guiaIA, catalogoHuecos, limite, URL_GUIA, sinEjemplos } from '../src/core/guiaia.js';
import { ejemplosPlan } from '../src/core/guiaia-ejemplos.js';
import { moldeDe, listaPrincipal, MAX_ITEMS } from '../src/core/molde.js';
import { EFECTOS, APARECER, admiteEfecto } from '../src/core/plan2.js';
import { normalizePage, createPage, walk } from '../src/core/tree.js';
import { validarPagina } from '../src/core/validar.js';
import { exportHTML } from '../src/export/exporter.js';

let ok = 0;
const t = (nombre, fn) => { fn(); ok++; console.log('OK  ', nombre); };
const heroClaro = (valores) => ({ plan: 1, titulo: 'X', secciones: [{ bloque: 'hero', variante: 'claro', valores }] });
const sinNumero = (s) => String(s ?? '').replace(/\s*\d+$/, '');
const plan2 = (...secciones) => construirPlan({ plan: 2, titulo: 'X', secciones });

t('la guía lista todos los bloques y variantes, con una línea por casilla del molde', () => {
  const g = guiaIA();
  for (const b of BLOCKS.filter((x) => !x.excluidoIA)) {
    assert.ok(g.includes(`### ${b.id} `), `falta el bloque ${b.id}`);
    for (const k of variantesIA(b)) { // las viejas con excluidoIA (escena textos/imagenes) no salen
      assert.ok(g.includes(`"${k}" (`), `falta ${b.id}/${k}`);
      const cat = catalogoHuecos().find((x) => x.bloque === b.id).variantes.find((x) => x.clave === k);
      assert.equal(cat.huecos.length, huecosDe(createBlock(b.id, k)).length, `${b.id}/${k}: huecos del catálogo`);
      assert.equal(cat.lineas.length, moldeDe(createBlock(b.id, k)).length, `${b.id}/${k}: una línea por casilla`);
      // las variantes con las mismas casillas van agrupadas con los ejemplos de la primera: se comparan sin ejemplos
      cat.lineas.forEach((l, i) => { assert.ok(sinEjemplos(g).includes(sinEjemplos(l)), `falta la línea ${b.id}/${k}/${i + 1}`); assert.ok(l.startsWith(`  ${i + 1} `)); });
    }
  }
  assert.ok(g.includes('"plan": 2') && !g.includes('"plan": 1') && g.includes('#contacto') && g.includes('H1') && /SOLO con un objeto JSON/.test(g));
  assert.ok(!g.includes('undefined') && !/\{\w+\}/.test(g.split('## Ejemplos')[0]), 'sin "undefined" ni {claves} sin rellenar');
});

t('las listas de la guía: tarjetas, fotos, enlaces, planes con sus ventajas, preguntas y pestañas (y los pasos de una historia, no los de la escena vieja)', () => {
  const g = guiaIA();
  for (const re of [/LISTA de «Tarjeta»/, /LISTA de «Foto», cada uno: Foto \(imagen\)/, /LISTA de «Enlace», cada uno: Enlace \(botón ≤24\)/, /LISTA de «Plan», cada uno: \[Nombre .*LISTA de «Ventaja», cada uno: Texto/, /LISTA de «Pregunta», cada uno: \[Pregunta \(H3/, /LISTA de «Pestaña»/]) assert.match(g, re);
  // las historias (escena apiladas/fija/destapa) sí son una lista de pasos de largo libre; la escena vieja, con sus pasos atados, ya no sale
  assert.match(g, /LISTA de «Paso», cada uno: \[Foto \(imagen\)/, 'las historias: lista de pasos con la foto primero');
  assert.ok(!/"textos" \(/.test(g), 'la escena vieja no está en la guía');
  assert.ok(!/LISTA de «Palabra»/.test(g), 'la marquesina no está en la guía');
  assert.match(g, new RegExp(`de 1 a ${MAX_ITEMS}`));
});

t('los ejemplos de la guía y docs/plan-ejemplo.json son planes 2 válidos sin errores ni avisos', () => {
  const g = guiaIA();
  const ejemplos = g.split('## Ejemplos completos')[1].split('\n').filter((l) => l.startsWith('{'));
  assert.equal(ejemplos.length, 2);
  for (const e of ejemplos) { const r = construirPlan(JSON.parse(e)); assert.deepEqual(r.errores, []); assert.deepEqual(r.avisos, [], r.avisos.join(' | ')); assert.ok(r.nodos.length >= 2); }
  assert.deepEqual(ejemplos.map((e) => JSON.parse(e)), ejemplosPlan(), 'la guía incluye los ejemplos de guiaia-ejemplos.js');
  assert.ok(ejemplosPlan().every((e) => e.plan === 2));
  const doc = JSON.parse(readFileSync('docs/plan-ejemplo.json', 'utf8'));
  assert.deepEqual(doc, ejemplosPlan()[0]);
  const r = construirPlan(doc);
  assert.deepEqual(r.errores, []); assert.deepEqual(r.avisos, []); assert.equal(r.nodos.length, doc.secciones.length);
});

t('ejemplos: rellenan TODOS los textos con texto propio, respetan los límites, sus enlaces #ancla existen y usan efectos', () => {
  const usados = new Set();
  for (const plan of ejemplosPlan()) {
    const entrada = leerEntrada(JSON.stringify(plan));
    assert.deepEqual(entrada.errores, [], plan.titulo);
    assert.deepEqual(entrada.avisos, [], `${plan.titulo}: ${entrada.avisos.join(' | ')}`); // incluye enlaces rotos
    plan.secciones.forEach((s, i) => {
      const ref = huecosDe(createBlock(s.bloque, s.variante));
      const defectos = new Set(ref.filter((h) => h.type !== 'image' && h.type !== 'button').map((h) => h.content.text).filter((x) => String(x).length > 3));
      const tope = new Map();
      ref.forEach((h) => { const k = `${h.type}|${sinNumero(h.name)}`; tope.set(k, Math.max(tope.get(k) ?? 0, limite(h))); });
      for (const h of huecosDe(entrada.secciones[i])) {
        if (h.type === 'image') continue; // las imágenes pueden ir a null
        const ctx = `${plan.titulo} · ${s.bloque}/${s.variante} · ${h.name}`;
        const txt = h.content.text;
        assert.ok(typeof txt === 'string' && txt.trim(), `${ctx}: vacío`);
        assert.ok(!defectos.has(txt), `${ctx}: conserva el texto de ejemplo «${txt}»`);
        assert.ok(txt.length <= tope.get(`${h.type}|${sinNumero(h.name)}`), `${ctx}: «${txt}» pasa del límite`);
      }
      if (s.efecto) usados.add(s.efecto);
      if (s.aparecer) usados.add(s.aparecer);
    });
    assert.ok(!JSON.stringify(plan).includes('Mi Marca') && !JSON.stringify(plan).includes('tumarca'), 'sin textos de marca de ejemplo');
    const anclas = new Set(entrada.secciones.map((x) => x.content.anchor).filter(Boolean));
    for (const sec of entrada.secciones.filter((x) => ['Navbar', 'Footer'].includes(x.name))) {
      walk(sec, (x) => { if (x.type === 'button') assert.ok(x.content.href.startsWith('#') && anclas.has(x.content.href.slice(1)), `${plan.titulo}: «${x.content.text}» → ${x.content.href} no existe`); });
    }
    // la página que sale pasa el validador sin errores
    const p = createPage(); p.children = entrada.secciones;
    assert.deepEqual(validarPagina(JSON.parse(JSON.stringify(p))).errores, [], plan.titulo);
  }
  for (const k of ['carrusel', '3d', 'cascada', 'fundido', 'palabras']) assert.ok(usados.has(k), `los ejemplos enseñan «${k}»`);
});

t('cada variante de la guía tiene etiqueta de tono y las marcas «admite fondo», «efecto» y «categorías» son las del código', () => {
  const g = guiaIA();
  let n = 0;
  for (const b of catalogoHuecos()) for (const v of b.variantes) {
    n++;
    assert.ok(['claro', 'oscuro', 'acento'].includes(v.tono), `${b.bloque}/${v.clave}: tono ${v.tono}`);
    const trozo = g.slice(g.indexOf(`### ${b.bloque} `)).split('\n### ')[0]; // solo las líneas de ESTE bloque
    // cabecera de la variante (sola o agrupada con las que tienen las mismas casillas): "clave" (Etiqueta, fondo tono)
    const linea = trozo.split('\n').find((l) => l.startsWith('- variante') && l.includes(`"${v.clave}" (`));
    assert.ok(linea, `${b.bloque}/${v.clave}: sin etiqueta en la guía`);
    assert.ok(new RegExp(`"${v.clave}" \\(.*?fondo ${v.tono}\\)`).test(linea), `${b.bloque}/${v.clave}: tono en la guía`);
    assert.equal(/· efecto/.test(linea), v.efecto, `${b.bloque}/${v.clave}: marca efecto`);
    assert.equal(/· categorías/.test(linea), v.categorias, `${b.bloque}/${v.clave}: marca categorías`);
  }
  assert.equal((g.match(/"[a-z0-9]+" \(.*?fondo (claro|oscuro|acento)\)/g) || []).length, n, 'todas las variantes llevan etiqueta de tono');
  const tono = (b, k) => catalogoHuecos().find((x) => x.bloque === b).variantes.find((x) => x.clave === k).tono;
  assert.deepEqual([tono('navbar', 'claro'), tono('navbar', 'oscuro'), tono('hero', 'claro')], ['claro', 'oscuro', 'claro']);
  const conFondo = g.split('\n').filter((l) => l.startsWith('- variante') && l.includes('admite fondo'));
  assert.equal(conFondo.length, 3); assert.match(conFondo[0], /variante "fondo"/); assert.match(conFondo[1], /variante "foto"/); assert.match(conFondo[2], /variante "reserva"/);
  // efecto: solo donde la lista es una caja de tarjetas o fotos sin otra animación que la coloque
  const ef = (b, k) => admiteEfecto(createBlock(b, k));
  assert.deepEqual([ef('services', 'tarjetas'), ef('gallery', 'cuadricula'), ef('testimonials', 'tarjetas'), ef('pricing', 'tres')], [true, true, true, true]);
  assert.deepEqual([ef('services', 'lista'), ef('navbar', 'claro'), ef('faq', 'claro'), ef('tabs', 'linea'), ef('gallery', 'filtro'), ef('hero', 'oscuro'), ef('scene', 'textos')], [false, false, false, false, false, false, false]);
});

t('la guía trae las reglas (todos los valores, enlaces en lista, cantidades libres, WhatsApp, fondos, efectos y aparecer)', () => {
  const g = guiaIA();
  for (const re of [/Rellena TODOS los valores de texto/, /Solo las imágenes pueden ser null/, /navbar y del footer son una LISTA/, /#inicio solo existe si hay hero/, /no copies el número del ejemplo/, /https:\/\/wa\.me\/506NÚMERO/, /no inventes uno/, /Alterna fondo claro y oscuro/, /"fondo" \(opcional/, /## Efectos y movimiento/, /"categorias"/, /Como mucho 3 secciones con "efecto"/]) assert.match(g, re);
  for (const e of [...EFECTOS, ...APARECER]) assert.ok(g.includes(`"${e}"`), `la guía explica «${e}»`);
  assert.equal((g.match(/enlace por defecto/g) || []).length, 1, 'el texto sobre el enlace por defecto va una sola vez, no en cada hueco');
  assert.equal((g.match(/\{"src":/g) || []).length, 1, 'el formato de imagen se explica una sola vez');
});

t('la guía es corta (≤17 900 caracteres, 30 % menos que los 25 582 de la primera)', () => {
  const g = guiaIA();
  assert.ok(g.length <= 17900, `la guía mide ${g.length} caracteres (máximo 17 900)`);
});

t('plan 2: las listas crecen y encogen; las copias salen del aspecto que más se repite (un plan normal, no el destacado)', () => {
  const r = plan2(
    { bloque: 'services', variante: 'tarjetas', valores: ['Hola', [['a', '1'], ['b', '2'], ['c', '3'], ['d', '4'], ['e', '5']]] },
    { bloque: 'pricing', variante: 'tres', valores: ['P', [['A', '1', ['x'], 'Va'], ['B', '2', ['y', 'z', 'w', 'v'], 'Vb'], ['C', '3', ['q'], 'Vc'], ['D', '4', ['r'], 'Vd']]] },
    { bloque: 'gallery', variante: 'cuadricula', valores: ['G', [null, null]] },
    { bloque: 'navbar', variante: 'claro', valores: ['M', [{ texto: 'Uno', enlace: '#inicio' }]] },
  );
  assert.deepEqual([r.errores, r.avisos], [[], []]);
  const [serv, prec, gal, nav] = r.nodos;
  assert.deepEqual(huecosDe(serv).map((h) => h.content.text), ['Hola', 'a', '1', 'b', '2', 'c', '3', 'd', '4', 'e', '5']);
  assert.equal(listaPrincipal(serv).items.length, 5);
  const planes = listaPrincipal(prec).items;
  assert.equal(planes.length, 4);
  assert.deepEqual(planes[3].styles, planes[0].styles, 'el 4.º plan copia uno normal');
  assert.notDeepEqual(planes[1].styles, planes[0].styles, 'el 2.º sigue siendo el destacado');
  assert.equal(planes[1].children.find((x) => x.name === 'Ventajas').children.length, 4, 'listas anidadas: 4 ventajas');
  assert.deepEqual(huecosDe(planes[1]).map((h) => h.content.text), ['B', '2', 'y', 'z', 'w', 'v', 'Vb']);
  assert.deepEqual(listaPrincipal(gal).items.map((x) => x.name), ['Foto 1', 'Foto 2']);
  assert.deepEqual(huecosDe(nav).map((h) => h.content.text), ['M', 'Uno', 'Contacto']);
  // ids únicos en todo lo copiado
  const ids = []; r.nodos.forEach((n) => walk(n, (x) => ids.push(x.id)));
  assert.equal(new Set(ids).size, ids.length);
  const crece = plan2({ bloque: 'gallery', variante: 'cuadricula', valores: ['G', Array(8).fill(null)] });
  assert.deepEqual(listaPrincipal(crece.nodos[0]).items.map((x) => x.name).slice(5), ['Foto 6', 'Foto 7', 'Foto 8'], 'el número del nombre sigue la cuenta');
});

t('plan 2: avisos claros (lista donde va un valor, valor donde va lista, lista vacía, tope, sobran, elemento sin corchetes)', () => {
  const r = plan2({ bloque: 'services', variante: 'tarjetas', valores: [['x'], 'no-lista', 'sobra'] });
  assert.deepEqual(r.errores, []);
  assert.ok(r.avisos.some((a) => /sobran valores \(hay 3 y el bloque tiene 2\)/.test(a)), r.avisos.join(' | '));
  assert.ok(r.avisos.some((a) => /valor 1: aquí va un solo valor/.test(a)));
  assert.ok(r.avisos.some((a) => /valor 2: aquí va una lista de «Tarjeta»/.test(a)));
  const v = plan2({ bloque: 'services', variante: 'tarjetas', valores: ['T', []] });
  assert.ok(v.avisos.some((a) => /la lista está vacía/.test(a)));
  assert.equal(listaPrincipal(v.nodos[0]).items.length, 3, 'se deja la de ejemplo');
  const tope = plan2({ bloque: 'gallery', valores: ['G', Array(MAX_ITEMS + 3).fill(null)] });
  assert.ok(tope.avisos.some((a) => new RegExp(`como mucho ${MAX_ITEMS}`).test(a)));
  assert.equal(listaPrincipal(tope.nodos[0]).items.length, MAX_ITEMS);
  const uno = plan2({ bloque: 'services', variante: 'tarjetas', valores: ['T', ['solo título']] });
  assert.ok(uno.avisos.some((a) => /elemento 1: este elemento tiene 2 huecos/.test(a)));
  assert.equal(huecosDe(uno.nodos[0])[1].content.text, 'solo título');
  const mal = plan2({ bloque: 'hero', valores: { 1: 'x' } });
  assert.equal(mal.errores.length, 1); assert.match(mal.errores[0], /"valores" es una lista/);
});

t('plan 2: efectos (carrusel, mazo, filtro con categorías, arrastrar, 3d) y dónde no se admiten', () => {
  const lista = (r) => listaPrincipal(r.nodos[0]);
  const car = plan2({ bloque: 'testimonials', valores: ['T', [['a', 'b', 'c'], ['d', 'e', 'f'], ['g', 'h', 'i'], ['j', 'k', 'l']]], efecto: 'carrusel' });
  assert.deepEqual(car.avisos, []);
  assert.deepEqual([lista(car).padre.animation.carrusel.effect, lista(car).padre.animation.carrusel.ver], ['tarjeta', '3']);
  const mazo = plan2({ bloque: 'gallery', variante: 'fila', efecto: 'mazo' });
  assert.equal(lista(mazo).padre.animation.mazo.effect, 'abajo');
  const fil = plan2({ bloque: 'gallery', valores: ['G', [null, null, null]], efecto: 'filtro', categorias: ['A', 'B', 'A'] });
  assert.deepEqual(fil.avisos, []);
  assert.equal(lista(fil).padre.animation.filtro.effect, 'fundido');
  assert.deepEqual(lista(fil).items.map((x) => x.animation.filtroitem.cats), ['A', 'B', 'A']);
  const arr = plan2({ bloque: 'services', efecto: 'arrastrar' });
  assert.ok(lista(arr).items.every((x) => x.animation.drag.effect === 'iman'));
  const tres = plan2({ bloque: 'gallery', variante: 'oscura', efecto: '3d' });
  assert.ok(lista(tres).items.every((x) => x.animation.tresd.effect === 'raton'));
  // galería con filtro de serie: categorías sin "efecto"
  const gf = plan2({ bloque: 'gallery', variante: 'filtro', valores: ['G', [null, null]], categorias: ['X', 'Y'] });
  assert.deepEqual(gf.avisos, []);
  assert.deepEqual(lista(gf).items.map((x) => x.animation.filtroitem.cats), ['X', 'Y']);
  // avisos
  const av = (s) => plan2(s).avisos.join(' | ');
  assert.match(av({ bloque: 'services', efecto: 'girar' }), /el efecto «girar» no existe/);
  assert.match(av({ bloque: 'faq', efecto: 'carrusel' }), /no admite "efecto"/);
  assert.match(av({ bloque: 'services', variante: 'lista', efecto: 'mazo' }), /no admite "efecto"/);
  assert.match(av({ bloque: 'gallery', efecto: 'filtro' }), /necesita "categorias"/);
  assert.match(av({ bloque: 'gallery', categorias: ['A'] }), /solo vale con "efecto": "filtro"/);
  assert.match(av({ bloque: 'gallery', categorias: 'A' }), /debe ser una lista de textos/);
  assert.match(av({ bloque: 'gallery', variante: 'filtro', categorias: ['A'] }), /hay 1 categorías para 6 elementos/);
  // todo pasa el validador y se exporta con su efecto
  const p = createPage(); p.children = [...car.nodos, ...mazo.nodos, ...fil.nodos, ...arr.nodos, ...tres.nodos, ...gf.nodos];
  const v = validarPagina(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(v.errores, [], JSON.stringify(v.errores));
  const html = exportHTML(normalizePage(JSON.parse(JSON.stringify(p))));
  for (const marca of ['data-cr=', 'data-mz=', 'data-fl=', 'data-dg=']) assert.ok(html.includes(marca), `el export lleva ${marca}`);
});

t('plan 2: "aparecer" nunca escala ni mueve texto suelto (fundido, cascada de cajas, palabras con fundido)', () => {
  const r = plan2(
    { bloque: 'hero', variante: 'oscuro', aparecer: 'fundido' },
    { bloque: 'services', aparecer: 'cascada' },
    { bloque: 'navbar', aparecer: 'cascada' },
    { bloque: 'services', efecto: 'carrusel', aparecer: 'cascada' },
    { bloque: 'services', efecto: '3d', aparecer: 'cascada' },
    { bloque: 'faq', aparecer: 'palabras' },
  );
  assert.deepEqual([r.errores, r.avisos], [[], []]);
  const [hero, serv, nav, car, tres, faq] = r.nodos;
  assert.equal(hero.animation.appear.effect, 'fade');
  assert.equal(listaPrincipal(serv).padre.animation.stagger.effect, 'up', 'suben las tarjetas (cajas enteras)');
  assert.equal(nav.animation.stagger.effect, 'fade', 'los enlaces (texto) solo se funden');
  assert.equal(car.animation.stagger.effect, 'fade', 'con carrusel, la cascada va en la sección y es de fundido');
  assert.equal(listaPrincipal(tres).padre.animation.stagger.effect, 'fade', 'con 3D, solo fundido');
  const h = huecosDe(faq)[0];
  assert.deepEqual([h.animation.text.mode, h.animation.text.effect], ['words', 'fade']);
  // nada usa efectos que escalen o giren
  const prohibidos = /"(zoom|flip|rotate|blur|grow)"/;
  r.nodos.forEach((n) => walk(n, (x) => assert.ok(!prohibidos.test(JSON.stringify(x.animation ?? {})), `${x.name}: ${JSON.stringify(x.animation)}`)));
  assert.match(plan2({ bloque: 'scene', aparecer: 'fundido' }).avisos.join(), /una escena ya se anima/);
  assert.match(plan2({ bloque: 'hero', aparecer: 'rebote' }).avisos.join(), /«rebote» no existe/);
});

t('instrucción con enlace: apunta a la guía del repo en texto plano, en los dos idiomas, y esos archivos existen', () => {
  assert.equal(URL_GUIA.es, 'https://webedithor.m3nt41.com/guia-ia.md');
  assert.equal(URL_GUIA.en, 'https://webedithor.m3nt41.com/guia-ia.en.md');
  assert.ok(existsSync('docs/guia-ia.md') && existsSync('docs/guia-ia.en.md'));
  const en = readFileSync('docs/guia-ia.en.md', 'utf8');
  assert.ok(en.startsWith('# Guide to building') && en.length <= 17900 && en.includes('"plan": 2'));
});

t('"fondo" en una sección del plan: solo http(s) o ruta; ajuste y capa de la variante no se tocan; lo demás se descarta con aviso', () => {
  const ref = createBlock('hero', 'fondo').styles.base;
  const r = construirPlan({ plan: 1, secciones: [{ bloque: 'hero', variante: 'fondo', fondo: ' https://x.test/f.jpg ' }, { bloque: 'hero', variante: 'oscuro', fondo: '/img/f.jpg' }] });
  assert.deepEqual([r.errores, r.avisos], [[], []]);
  const b0 = r.nodos[0].styles.base;
  assert.equal(b0.fondoImagen, 'https://x.test/f.jpg');
  assert.deepEqual([b0.fondoAjuste, b0.fondoPosicion, b0.fondoCapa], [ref.fondoAjuste, ref.fondoPosicion, ref.fondoCapa]);
  assert.equal(r.nodos[1].styles.base.fondoImagen, '/img/f.jpg');
  assert.equal(r.nodos[1].styles.base.fondoCapa, undefined, 'no se inventa capa en variantes sin ella');
  const pag = createPage(); pag.children = r.nodos;
  assert.ok(exportHTML(pag).includes('https://x.test/f.jpg'));
  for (const malo of ['javascript:alert(1)', 'data:image/png;base64,AA', 'ftp://x.test/a', '', 5, null, 'foto.jpg', '//x.com/a.jpg']) {
    const x = construirPlan({ plan: 1, secciones: [{ bloque: 'hero', variante: 'fondo', fondo: malo }] });
    assert.deepEqual(x.errores, []); assert.equal(x.avisos.length, 1, String(malo)); assert.match(x.avisos[0], /"fondo" debe ser/);
    assert.equal(x.nodos[0].styles.base.fondoImagen, ref.fondoImagen, 'se conserva el fondo de la variante');
  }
  assert.equal(fondoValido('https://a.com/x.png') && fondoValido('/a/b.jpg'), true);
});

t('enlaces rotos: aviso por cada botón #ancla sin sección con ese ancla (plan y página; "añadir" cuenta las existentes)', () => {
  const e = leerEntrada(JSON.stringify({ plan: 1, secciones: [{ bloque: 'navbar' }, { bloque: 'hero', variante: 'claro' }] }));
  assert.deepEqual(e.errores, []);
  const rotos = e.avisos.filter((a) => /apunta a/.test(a));
  assert.ok(rotos.includes('El enlace «Servicios» apunta a #servicios y no hay sección con ese ancla.'), e.avisos.join(' | '));
  assert.ok(rotos.some((a) => /«Precios» apunta a #precios/.test(a)) && rotos.some((a) => /«Contacto» apunta a #contacto/.test(a)));
  assert.ok(!rotos.some((a) => /#inicio/.test(a)), 'hay hero, así que #inicio existe');
  // con las secciones que faltan no hay avisos de enlaces
  const completo = leerEntrada(JSON.stringify({ plan: 1, secciones: ['navbar', 'hero', 'services', 'pricing', 'contact'].map((bloque) => ({ bloque })) }));
  assert.deepEqual(completo.avisos, []);
  // "añadir": el destino puede estar en lo que ya había
  const sueltas = JSON.stringify({ plan: 1, secciones: [{ bloque: 'hero', variante: 'oscuro' }] });
  assert.equal(leerEntrada(sueltas).avisos.length, 1);
  assert.deepEqual(leerEntrada(sueltas, [createBlock('contact', 'simple')]).avisos, []);
  // página completa (el mismo JSON de "Abrir JSON")
  const p = createPage(); p.children = [createBlock('hero', 'oscuro'), createBlock('footer', 'columnas')];
  const ep = leerEntrada(JSON.stringify(p));
  assert.equal(ep.tipo, 'pagina'); assert.ok(ep.avisos.some((a) => /«Servicios» apunta a #servicios/.test(a)));
  assert.deepEqual(avisosEnlaces([createBlock('hero', 'oscuro'), createBlock('contact', 'simple')]), []);
  // "#" suelto no es un ancla que comprobar
  const b = createBlock('hero', 'oscuro'); huecosDe(b)[2].content.href = '#';
  assert.deepEqual(avisosEnlaces([b]), []);
});

t('el script tools/gen-guia-ia.mjs genera docs/guia-ia.md igual que guiaIA()', () => {
  const r = spawnSync(process.execPath, ['tools/gen-guia-ia.mjs'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync('docs/guia-ia.md') && existsSync('docs/plan-ejemplo.json'));
  assert.equal(readFileSync('docs/guia-ia.md', 'utf8'), guiaIA());
});

t('un plan válido produce el árbol esperado (textos, botón con enlace, orden, título)', () => {
  const r = construirPlan({ plan: 1, titulo: 'Mi Café', secciones: [
    { bloque: 'hero', variante: 'claro', valores: { 1: 'Nuevo', 2: 'Café bueno', 4: { texto: 'Reservar', enlace: '#precios' } } },
    { bloque: 'footer' },
  ] });
  assert.deepEqual([r.errores, r.avisos], [[], []]);
  assert.equal(r.titulo, 'Mi Café');
  assert.equal(r.nodos.length, 2);
  const [h] = r.nodos;
  assert.equal(h.name, 'Hero'); assert.equal(h.content.anchor, 'inicio');
  const hu = huecosDe(h);
  assert.equal(hu[0].content.text, 'Nuevo'); assert.equal(hu[1].content.text, 'Café bueno'); assert.equal(hu[1].content.level, 1);
  assert.equal(hu[2].content.text.length > 10, true, 'hueco 3 no mencionado conserva su texto por defecto');
  assert.deepEqual([hu[3].content.text, hu[3].content.href], ['Reservar', '#precios']);
  assert.equal(hu[4].content.href, '#servicios', 'botón no mencionado conserva su enlace');
  assert.equal(r.nodos[1].name.toLowerCase().includes('foot') || r.nodos[1].type === 'section', true);
  // el resultado es una página válida que se exporta
  const p = createPage(); p.children = r.nodos;
  assert.doesNotThrow(() => normalizePage(JSON.parse(JSON.stringify(p))));
  assert.ok(exportHTML(p).includes('Café bueno'));
});

t('un valor de botón como texto va a content.text; imágenes con src/alt; iconos y estilos no se tocan', () => {
  const r = construirPlan(heroClaro({ 4: 'Quiero' }));
  assert.equal(huecosDe(r.nodos[0])[3].content.text, 'Quiero');
  const ref = createBlock('hero', 'dividido');
  const r2 = construirPlan({ plan: 1, secciones: [{ bloque: 'hero', variante: 'dividido', valores: { 4: { src: 'https://x.test/a.jpg', alt: 'Foto' } } }] });
  assert.deepEqual(r2.avisos, []);
  const img = huecosDe(r2.nodos[0])[3];
  assert.deepEqual([img.type, img.content.src, img.content.alt], ['image', 'https://x.test/a.jpg', 'Foto']);
  assert.deepEqual(r2.nodos[0].styles.base, ref.styles.base);
  const sinIds = (n) => { const c = structuredClone(n); walk(c, (x) => { x.id = '_'; if (x.type === 'image') x.content = {}; if (x.type === 'heading' || x.type === 'text' || x.type === 'button') x.content = {}; }); return c; };
  assert.deepEqual(sinIds(r2.nodos[0]), sinIds(ref), 'estilos, animación y estructura intactos');
});

t('huecos inexistentes dan aviso (no fallan) y el resto se aplica', () => {
  const r = construirPlan(heroClaro({ 2: 'Hola', 99: 'x', 0: 'y', abc: 'z' }));
  assert.deepEqual(r.errores, []);
  assert.equal(r.avisos.length, 3);
  assert.ok(r.avisos.every((a) => /Sección 1/.test(a) && /no existe/.test(a)));
  assert.equal(huecosDe(r.nodos[0])[1].content.text, 'Hola');
});

t('valores raros dan aviso: tipo equivocado, enlace javascript:, src inválido, objeto en título', () => {
  const r = construirPlan(heroClaro({ 4: { texto: 'Ok', enlace: 'javascript:alert(1)' }, 2: { enlace: '#a' }, 1: 5 }));
  assert.deepEqual(r.errores, []);
  const hu = huecosDe(r.nodos[0]);
  assert.equal(hu[3].content.text, 'Ok'); assert.equal(hu[3].content.href, '#contacto', 'el enlace peligroso se descarta');
  assert.ok(r.avisos.some((a) => /hueco 4/.test(a) && /no es válido/.test(a)));
  assert.ok(r.avisos.some((a) => /hueco 2/.test(a) && /solo vale en botones/.test(a)));
  assert.ok(r.avisos.some((a) => /hueco 1/.test(a) && /texto o un objeto/.test(a)));
  assert.equal(enlaceValido('#x') && enlaceValido('https://a.com/x') && enlaceValido('mailto:a@b.c') && enlaceValido('tel:+506'), true);
  assert.equal(enlaceValido('javascript:x') || enlaceValido('data:text/html,x') || enlaceValido(''), false);
  assert.equal(srcValido('https://a.com/i.png') && srcValido('data:image/png;base64,AA'), true);
  assert.equal(srcValido('javascript:x') || srcValido('data:text/html,x'), false);
});

t('bloque o variante inválidos dan error claro y no se construye nada', () => {
  let r = construirPlan({ plan: 1, secciones: [{ bloque: 'hero' }, { bloque: 'inventado' }, { bloque: 'footer', variante: 'zzz' }] });
  assert.equal(r.nodos.length, 0);
  assert.equal(r.errores.length, 2);
  assert.match(r.errores[0], /Sección 2: el bloque "inventado" no existe\. Bloques válidos: aviso, navbar,/);
  assert.match(r.errores[1], /Sección 3 \(footer\): la variante "zzz" no existe\. Variantes válidas: /);
  assert.match(construirPlan({ plan: 1, secciones: [] }).errores[0], /secciones/);
  assert.match(construirPlan({ plan: 3 }).errores[0], /"plan": 2/); // ni 1 ni 2: no es un plan
  assert.match(construirPlan({ plan: 2 }).errores[0], /secciones/);
  assert.match(construirPlan({ plan: 1, secciones: [{ bloque: 'hero', valores: [1] }] }).errores[0], /"valores" debe ser un objeto/);
});

t('extraerJSON tolera ``` y texto antes/después, y llaves dentro de strings', () => {
  const plan = { plan: 1, titulo: 'A } { B', secciones: [{ bloque: 'hero', variante: 'oscuro' }] };
  const j = JSON.stringify(plan);
  for (const txt of [j, '```json\n' + j + '\n```', 'Claro, aquí está:\n```\n' + j + '\n```\n¿Algo más?', 'Hola {no json} luego ' + j + ' fin', '  \n' + JSON.stringify(plan, null, 2)]) {
    assert.deepEqual(extraerJSON(txt), plan, txt.slice(0, 30));
  }
  assert.equal(extraerJSON('sin json'), null);
  assert.equal(extraerJSON('{ roto'), null);
  assert.equal(extraerJSON(null), null);
  const e = leerEntrada('```json\n' + j + '\n```');
  assert.equal(e.tipo, 'plan'); assert.equal(e.titulo, 'A } { B'); assert.equal(e.secciones.length, 1);
});

t('pegado estropeado por el copiar del chat (&#x20; al empezar y \\ al final de cada línea): se limpia y se lee', () => {
  // caso real de m3nt41 (2026-12-03): el editor cogía un botón de dentro y decía "no es un plan"
  const bueno = JSON.stringify(ejemplosPlan()[0], null, 2);
  const malo = bueno.split('\n').map((l) => '&#x20;' + l + '\\').join('\n');
  const r = leerEntrada('Aquí tienes:\n' + malo);
  assert.deepEqual([r.tipo, r.errores, r.avisos], ['plan', [], []]);
  assert.equal(r.secciones.length, ejemplosPlan()[0].secciones.length);
  assert.deepEqual(extraerJSON(malo), ejemplosPlan()[0]);
  // &nbsp; y escapes de Markdown (\[ \]) también
  assert.deepEqual(extraerJSON(bueno.replace(/\[/g, '\\[').replace(/\]/g, '\\]').replace(/ {2}/g, '&nbsp; ')), ejemplosPlan()[0]);
  // si hay un plan que se lee, va antes que cualquier otro objeto suelto del texto
  assert.equal(extraerJSON('Botón: { "texto": "Inicio" } y el plan: ' + JSON.stringify(ejemplosPlan()[1])).plan, 2);
  // cortado o roto de verdad: mensaje claro, no "no es un plan"
  assert.match(leerEntrada(bueno.slice(0, -40)).errores[0], /Parece un plan, pero su JSON está roto/);
  assert.match(leerEntrada('{ "plan": 2, "secciones": [ { "bloque": "hero" }, ] } { "texto": "Inicio" }').errores[0], /JSON está roto/);
  // lo que no parece un plan sigue con sus mensajes de siempre
  assert.match(leerEntrada('{"type":"section"}').errores[0], /no es un plan/);
  assert.match(leerEntrada('hola').errores[0], /No encontré ningún JSON/);
  // un JSON bueno con barras de verdad dentro de un texto no se toca
  const conBarra = { plan: 2, titulo: 'A\\B [x]', secciones: [{ bloque: 'hero', variante: 'oscuro' }] };
  assert.deepEqual(extraerJSON(JSON.stringify(conBarra)), conBarra);
});

t('el formato de página completa (el mismo de Abrir JSON) sigue funcionando', () => {
  const p = createPage(); p.content.title = 'Completa'; p.children = [createBlock('hero', 'oscuro'), createBlock('footer')];
  const e = leerEntrada('Aquí va:\n```json\n' + JSON.stringify(p) + '\n```');
  assert.equal(e.tipo, 'pagina'); assert.deepEqual(e.errores, []);
  assert.equal(e.secciones.length, 2); assert.equal(e.titulo, 'Completa'); assert.equal(e.pagina.type, 'page');
  const mala = leerEntrada(JSON.stringify({ type: 'page', id: 'x', children: [{ type: 'heading' }] }));
  assert.equal(mala.tipo, 'pagina'); assert.match(mala.errores[0], /Anidado inválido/);
  const nada = leerEntrada('{"hola": 1}'); assert.match(nada.errores[0], /ni una página/);
  assert.match(leerEntrada('nada de json').errores[0], /ningún JSON/);
});

t('estilo: el plan lo pide ("estilo": "calido"), si no usa el de la página, y uno raro avisa sin romper', () => {
  const base = { ...ejemplosPlan()[1] }; // el de masajes: no trae "estilo"
  assert.equal(base.estilo, undefined);
  assert.equal(ejemplosPlan()[0].estilo, 'calido', 'el ejemplo grande de la guía enseña el estilo');
  // letra de los títulos H2 (el H1 de la portada con foto va en sans gruesa a propósito)
  const fuente = (secs) => { let f = null; for (const s of secs) walk(s, (x) => { if (!f && x.type === 'heading' && x.content.level === 2) f = x.styles.base.fontFamily; }); return f; };
  const conCalido = leerEntrada(JSON.stringify({ ...base, estilo: 'calido' }));
  assert.equal(conCalido.estilo, 'calido'); assert.deepEqual(conCalido.avisos, []);
  assert.match(fuente(conCalido.secciones), /Instrument Serif/, 'títulos con la letra de Cálido');
  assert.equal(leerEntrada(JSON.stringify(base)).estilo, 'editorial', 'sin estilo y página Editorial');
  assert.equal(leerEntrada(JSON.stringify(base), [], 'calido').estilo, 'calido', 'sin estilo: el de la página');
  assert.equal(leerEntrada(JSON.stringify({ ...base, estilo: 'editorial' }), [], 'calido').estilo, 'editorial', 'el plan manda');
  const raro = leerEntrada(JSON.stringify({ ...base, estilo: 'neon' }), [], 'calido');
  assert.equal(raro.estilo, 'calido'); assert.equal(raro.errores.length, 0); assert.match(raro.avisos[0], /neon/);
  const p1 = construirPlan({ plan: 1, estilo: 'calido', secciones: [{ bloque: 'services' }] });
  assert.equal(p1.estilo, 'calido'); assert.match(fuente(p1.nodos), /Instrument Serif/, 'el plan 1 también');
});

t('locales: «Cómo llegar» abre el mapa de la dirección del plan, no la de muestra (y respeta un enlace propio)', () => {
  const r = leerEntrada(JSON.stringify({ plan: 2, secciones: [{ bloque: 'locales', variante: 'claro', valores: ['Dónde', 'Locales', [
    [null, 'Barrio Amón', 'Avenida 9, calle 3', [['Lunes', '9 – 18']], 'Cómo llegar', 'Escribir'],
    [null, 'Lindora', 'Plaza Lindora, local 2', [['Lunes', '9 – 18']], { texto: 'Cómo llegar', enlace: 'https://maps.app.goo.gl/abc' }, 'Escribir']]] }] }));
  const mapas = [];
  walk(r.secciones[0], (n) => { if (n.type === 'button' && n.content.text === 'Cómo llegar') mapas.push(n.content.href); });
  assert.equal(mapas.length, 2);
  assert.equal(mapas[0], 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Barrio Amón Avenida 9, calle 3'));
  assert.equal(mapas[1], 'https://maps.app.goo.gl/abc');
});

console.log(`\n${ok} pruebas OK`);
