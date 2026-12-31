// Contexto del inspector (core/contexto.js, P1 de docs/ronda-panel-derecho.html): qué grupos se ofrecen según lo que la pieza
// ES. Se prueba con los bloques reales del editor (sin navegador). La parte del panel (lo puesto se ve siempre) la cubren
// tests/inspector-inventario.mjs y tests/panel-animacion.mjs. Respuestas: true, false (no pinta) o 'mas' (raro: al final, con «+»).
// Ejecutar: node tests/contexto.mjs
import assert from 'node:assert/strict';
import { BLOCKS, createBlock } from '../src/blocks/index.js';
import { walk } from '../src/core/tree.js';
import { esLista, pareceBarra, pareceTarjeta, ofreceAnim, ofreceEstilo, EFECTOS_LISTA } from '../src/core/contexto.js';

let ok = 0;
const t = (nombre, fn) => { fn(); ok++; console.log('OK  ', nombre); };
const buscar = (raiz, f) => { let r = null; walk(raiz, (n) => { if (!r && f(n)) r = n; }); return r; };
const padreDe = (raiz, hijo) => buscar(raiz, (n) => (n.children ?? []).includes(hijo));
const C = {};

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

t('efectos de lista: solo en cajas con lista, uno a la vez, y esa caja no se arrastra ni se inclina entera ', () => {
  const serv = createBlock('services');
  const tarjeta = buscar(serv, (n) => n.type === 'container' && /Tarjeta/.test(n.name));
  for (const id of EFECTOS_LISTA) {
    assert.equal(ofreceAnim(id, tarjeta, C), false, `${id} en una tarjeta`);
    assert.equal(ofreceAnim(id, padreDe(serv, tarjeta), C), true, `${id} en la caja de tarjetas`);
  }
  const fotos = buscar(createBlock('gallery', 'filtro'), (n) => n.animation?.filtro);
  assert.equal(ofreceAnim('agrandar', fotos, C), true, 'el filtro permite ampliar una foto');
  assert.equal(ofreceAnim('carrusel', fotos, C), false, 'ya la organiza el filtro');
  assert.equal(ofreceAnim('mazo', fotos, C), false);
  const historia = buscar(createBlock('scene', 'fija'), (n) => n.animation?.historia);
  for (const id of ['drag', 'press', 'hover', 'tresd']) assert.equal(ofreceAnim(id, historia, C), false, `${id} en la caja de una historia`);
  assert.equal(ofreceAnim('tresd', buscar(fotos, (n) => n.type === 'image'), C), true, 'sus fotos sí');
});

t('la escena vieja ya no se ofrece en ninguna sección nueva', () => {
  for (const b of BLOCKS) assert.equal(ofreceAnim('scene', createBlock(b.id), C), false, b.id);
});

t('"Fijo al hacer scroll": la barra de arriba sí; otras secciones y cajas, al final (mas); lo puesto siempre', () => {
  const nav = createBlock('navbar');
  assert.ok(pareceBarra(nav));
  assert.equal(ofreceEstilo('pegado', nav, { arriba: true }), true);
  assert.equal(ofreceEstilo('pegado', nav, C), 'mas', 'una barra abajo (el pie) va al final');
  const hero = createBlock('hero');
  assert.equal(ofreceEstilo('pegado', hero, C), 'mas', 'el hero no es una barra: al final (una columna lateral fija, por ejemplo)');
  const titulo = buscar(hero, (n) => n.type === 'heading');
  assert.equal(ofreceEstilo('pegado', titulo, C), false, 'un título no se fija');
  assert.equal(ofreceEstilo('pegado', titulo, { enUso: true }), true, 'si ya está fijo, se ve');
  // página típica: aviso, navbar, el resto y el pie. "Fijo" a la vista solo en la franja de aviso y el navbar
  const orden = ['aviso', 'navbar', ...BLOCKS.map((b) => b.id).filter((id) => !['aviso', 'navbar', 'footer'].includes(id)), 'footer'];
  const conFijo = orden.filter((id, i) => ofreceEstilo('pegado', createBlock(id), { arriba: i < 2 }) === true);
  assert.deepEqual(conFijo, ['aviso', 'navbar']);
});

t('raro (al final): parallax fuera de fotos y fondos con imagen; arrastrar y presionar en títulos y párrafos', () => {
  const hero = createBlock('hero', 'foto');
  const titulo = buscar(hero, (n) => n.type === 'heading');
  const boton = buscar(hero, (n) => n.type === 'button');
  assert.equal(ofreceAnim('parallax', titulo, C), 'mas');
  assert.equal(ofreceAnim('parallax', boton, C), 'mas');
  const foto = buscar(createBlock('gallery'), (n) => n.type === 'image');
  assert.equal(ofreceAnim('parallax', foto, C), true);
  assert.equal(ofreceAnim('drag', titulo, C), 'mas');
  assert.equal(ofreceAnim('press', titulo, C), 'mas');
  assert.equal(ofreceAnim('drag', foto, C), true);
  assert.equal(ofreceAnim('press', boton, C), true);
});

t('imagen de fondo y ancla: secciones y tarjetas / secciones; en otras cajas, al final', () => {
  const serv = createBlock('services');
  const tarjeta = buscar(serv, (n) => n.type === 'container' && /Tarjeta/.test(n.name));
  const cajaTarjetas = padreDe(serv, tarjeta);
  assert.ok(pareceTarjeta(tarjeta, cajaTarjetas));
  assert.equal(ofreceEstilo('fondoImagen', serv, C), true);
  assert.equal(ofreceEstilo('fondoImagen', tarjeta, { padre: cajaTarjetas }), true);
  const cabecera = buscar(serv, (n) => n.type === 'container' && n !== cajaTarjetas && !pareceTarjeta(n, padreDe(serv, n)));
  if (cabecera) assert.equal(ofreceEstilo('fondoImagen', cabecera, { padre: padreDe(serv, cabecera) }), 'mas', `${cabecera.name}: caja sin aspecto de tarjeta`);
  assert.equal(ofreceEstilo('ancla', serv, C), true);
  assert.equal(ofreceEstilo('ancla', tarjeta, C), 'mas');
  assert.equal(ofreceEstilo('ancla', tarjeta, { enUso: true }), true);
});

console.log(`\n${ok} pruebas OK`);
