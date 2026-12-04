// Contexto del inspector (core/contexto.js, P1 de docs/ronda-panel-derecho.html): qué grupos se ofrecen según lo que la pieza
// ES. Se prueba con los bloques reales del editor (sin navegador). La parte del panel (lo puesto se ve siempre) la cubren
// tests/inspector-inventario.mjs (Completo) y tests/modo-esencial.mjs (Esencial).
// Ejecutar: node tests/contexto.mjs
import assert from 'node:assert/strict';
import { BLOCKS, createBlock } from '../src/blocks/index.js';
import { walk } from '../src/core/tree.js';
import { esLista, pareceBarra, pareceTarjeta, ofreceAnim, ofreceEstilo, EFECTOS_LISTA } from '../src/core/contexto.js';

let ok = 0;
const t = (nombre, fn) => { fn(); ok++; console.log('OK  ', nombre); };
const buscar = (raiz, f) => { let r = null; walk(raiz, (n) => { if (!r && f(n)) r = n; }); return r; };
const padreDe = (raiz, hijo) => buscar(raiz, (n) => (n.children ?? []).includes(hijo));
const E = { esencial: true }, C = { esencial: false };

t('listas: la galería, las preguntas, las pestañas y los pasos son listas; una tarjeta suelta no', () => {
  const gal = createBlock('gallery', 'filtro');
  assert.ok(esLista(buscar(gal, (n) => n.animation?.filtro)));
  assert.ok(esLista(buscar(createBlock('faq'), (n) => n.animation?.acordeon)));
  assert.ok(esLista(buscar(createBlock('tabs'), (n) => n.animation?.pestanas)));
  assert.ok(esLista(buscar(createBlock('scene', 'fija'), (n) => n.animation?.historia)));
  const serv = createBlock('services');
  const tarjeta = buscar(serv, (n) => n.type === 'container' && /Tarjeta/.test(n.name));
  assert.ok(tarjeta && !esLista(tarjeta), 'una tarjeta (título + texto) no es una lista');
  assert.ok(esLista(padreDe(serv, tarjeta)), 'la caja de las tarjetas sí');
});

t('efectos de lista: solo en cajas con lista, uno a la vez, y esa caja no se arrastra ni se inclina entera (en los dos modos)', () => {
  const serv = createBlock('services');
  const tarjeta = buscar(serv, (n) => n.type === 'container' && /Tarjeta/.test(n.name));
  for (const id of EFECTOS_LISTA) {
    assert.equal(ofreceAnim(id, tarjeta, C), false, `${id} en una tarjeta`);
    assert.equal(ofreceAnim(id, padreDe(serv, tarjeta), C), true, `${id} en la caja de tarjetas`);
  }
  const fotos = buscar(createBlock('gallery', 'filtro'), (n) => n.animation?.filtro);
  assert.equal(ofreceAnim('carrusel', fotos, C), false, 'ya la organiza el filtro');
  assert.equal(ofreceAnim('mazo', fotos, E), false);
  const historia = buscar(createBlock('scene', 'fija'), (n) => n.animation?.historia);
  for (const id of ['drag', 'press', 'hover', 'tresd']) assert.equal(ofreceAnim(id, historia, C), false, `${id} en la caja de una historia`);
  assert.equal(ofreceAnim('tresd', buscar(fotos, (n) => n.type === 'image'), E), true, 'sus fotos sí');
});

t('la escena vieja ya no se ofrece en ninguna sección nueva', () => {
  for (const b of BLOCKS) assert.equal(ofreceAnim('scene', createBlock(b.id), C), false, b.id);
});

t('"Fijo al hacer scroll": en Esencial solo la barra; en Completo secciones y cajas; lo puesto siempre', () => {
  const nav = createBlock('navbar');
  assert.ok(pareceBarra(nav));
  assert.equal(ofreceEstilo('pegado', nav, { ...E, arriba: true }), true);
  assert.equal(ofreceEstilo('pegado', nav, E), false, 'una barra abajo (el pie) no se ofrece fija');
  const hero = createBlock('hero');
  assert.equal(ofreceEstilo('pegado', hero, E), false, 'el hero no es una barra');
  assert.equal(ofreceEstilo('pegado', hero, C), true, 'en Completo sí (una columna lateral fija, por ejemplo)');
  const titulo = buscar(hero, (n) => n.type === 'heading');
  assert.equal(ofreceEstilo('pegado', titulo, C), false, 'un título no se fija ni en Completo');
  assert.equal(ofreceEstilo('pegado', titulo, { ...E, enUso: true }), true, 'si ya está fijo, se ve');
  // en toda la colección de bloques
  // página típica: aviso, navbar, el resto y el pie. En Esencial "Fijo" solo en la franja de aviso y el navbar
  const orden = ['aviso', 'navbar', ...BLOCKS.map((b) => b.id).filter((id) => !['aviso', 'navbar', 'footer'].includes(id)), 'footer'];
  const conFijo = orden.filter((id, i) => ofreceEstilo('pegado', createBlock(id), { ...E, arriba: i < 2 }));
  assert.deepEqual(conFijo, ['aviso', 'navbar']);
});

t('raro en Esencial: parallax solo en fotos y fondos con imagen; arrastrar y presionar fuera de títulos y párrafos', () => {
  const hero = createBlock('hero', 'foto');
  const titulo = buscar(hero, (n) => n.type === 'heading');
  const boton = buscar(hero, (n) => n.type === 'button');
  assert.equal(ofreceAnim('parallax', titulo, E), false);
  assert.equal(ofreceAnim('parallax', titulo, C), true, 'en Completo sigue');
  assert.equal(ofreceAnim('parallax', boton, E), false);
  const foto = buscar(createBlock('gallery'), (n) => n.type === 'image');
  assert.equal(ofreceAnim('parallax', foto, E), true);
  assert.equal(ofreceAnim('drag', titulo, E), false);
  assert.equal(ofreceAnim('press', titulo, E), false);
  assert.equal(ofreceAnim('drag', foto, E), true);
  assert.equal(ofreceAnim('press', boton, E), true);
});

t('imagen de fondo y ancla en Esencial: secciones y tarjetas / solo secciones', () => {
  const serv = createBlock('services');
  const tarjeta = buscar(serv, (n) => n.type === 'container' && /Tarjeta/.test(n.name));
  const cajaTarjetas = padreDe(serv, tarjeta);
  assert.ok(pareceTarjeta(tarjeta, cajaTarjetas));
  assert.equal(ofreceEstilo('fondoImagen', serv, E), true);
  assert.equal(ofreceEstilo('fondoImagen', tarjeta, { ...E, padre: cajaTarjetas }), true);
  const cabecera = buscar(serv, (n) => n.type === 'container' && n !== cajaTarjetas && !pareceTarjeta(n, padreDe(serv, n)));
  if (cabecera) assert.equal(ofreceEstilo('fondoImagen', cabecera, { ...E, padre: padreDe(serv, cabecera) }), false, `${cabecera.name}: caja sin aspecto de tarjeta`);
  assert.equal(ofreceEstilo('ancla', serv, E), true);
  assert.equal(ofreceEstilo('ancla', tarjeta, E), false);
  assert.equal(ofreceEstilo('ancla', tarjeta, { ...E, enUso: true }), true);
  assert.equal(ofreceEstilo('ancla', tarjeta, C), true);
});

console.log(`\n${ok} pruebas OK`);
