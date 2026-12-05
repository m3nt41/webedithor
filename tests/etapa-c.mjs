// Prueba de la etapa C de versatilidad (2026-12-03): botón flotante de WhatsApp, texto en círculo y reserva rápida.
// Lógica en Node y, al final, la reserva exportada en un Firefox de prueba (elige opciones, envía y mira el mensaje)
// y la reserva en el lienzo del editor (necesita npm run build).
// Ejecutar: node tests/etapa-c.mjs
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder } from 'selenium-webdriver';
import { createPage, normalizePage, walk, fondoDeclaraciones } from '../src/core/tree.js';
import { createBlock } from '../src/blocks/index.js';
import { exportHTML } from '../src/export/exporter.js';
import { validarPagina } from '../src/core/validar.js';
import { numeroWa } from '../src/core/waflotante.js';
import { svgCurvo, limpiarCurvo, CURVA_MAX } from '../src/core/curva.js';
import { normalizarReserva, opcionesDe, rolesReserva, RSV_DEFECTO } from '../src/core/reserva.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';

let ok = 0;
const t = (nombre, fn) => { fn(); ok++; console.log('OK  ', nombre); };
const pagina = (content = {}, ...secciones) => normalizePage({ ...createPage(), content: { ...createPage().content, ...content }, children: secciones });

// ---- Botón flotante de WhatsApp ----
t('waFlotante: limpia el número, lo descarta si no vale, y sin él el export no cambia', () => {
  assert.equal(numeroWa('+506 0000-0000'), '50600000000');
  assert.equal(numeroWa('123'), null); assert.equal(numeroWa('abc'), null);
  assert.equal(pagina({ waFlotante: '+506 0000-0000' }).content.waFlotante, '50600000000');
  const mala = pagina({ waFlotante: 'llámame', waFlotanteDonde: 'siempre' });
  assert.ok(!('waFlotante' in mala.content) && !('waFlotanteDonde' in mala.content));
  assert.equal(pagina({ waFlotante: '50600000000', waFlotanteDonde: 'movil' }).content.waFlotanteDonde, undefined, '"movil" es lo de siempre: no se guarda');
  const sin = exportHTML(pagina({}, createBlock('hero', 'oscuro')));
  assert.ok(!sin.includes('wa-flota'));
  const con = exportHTML(pagina({ waFlotante: '50600000000' }, createBlock('hero', 'oscuro')));
  assert.match(con, /<a class="wa-flota" href="https:\/\/wa\.me\/50600000000"/);
  assert.match(con, /@media \(min-width:769px\)\{\.wa-flota\{display:none\}\}/, 'por defecto solo en el teléfono');
  assert.ok(!exportHTML(pagina({ waFlotante: '50600000000', waFlotanteDonde: 'siempre' })).includes('min-width:769px'));
  // solo en la página
  const s = createBlock('hero', 'oscuro'); s.content.waFlotante = '50600000000';
  assert.ok(!('waFlotante' in pagina({}, s).children[0].content));
});

// ---- Texto en círculo ----
t('textoCurvo: arco SVG de fondo, limpio y escapado; sin texto no hay capa; convive con una imagen de fondo', () => {
  assert.equal(limpiarCurvo('  Hola\n<b>&"mundo"  '), 'Hola b mundo', 'una línea, sin < > & " ni saltos');
  assert.ok(!/[<>&"]/.test(limpiarCurvo('a<b>&"c')), 'sin < > & "');
  assert.ok(limpiarCurvo('x'.repeat(200)).length === CURVA_MAX);
  assert.equal(svgCurvo('', '#fff'), '');
  const uri = svgCurvo('Pan de masa madre', '#faf6ef');
  const svg = decodeURIComponent(uri.split(',')[1]);
  assert.match(svg, /<textPath href="#c" startOffset="25%">PAN DE MASA MADRE<\/textPath>/);
  assert.match(svg, /fill="#faf6ef"/);
  assert.match(decodeURIComponent(svgCurvo('x', 'url(javascript:alert(1))').split(',')[1]), /fill="#1f1a14"/, 'color raro → el de respaldo');
  assert.deepEqual(fondoDeclaraciones({}), {});
  const solo = fondoDeclaraciones({ textoCurvo: 'Hola', color: '#000000' });
  assert.match(solo.backgroundImage, /^url\("data:image\/svg\+xml/); assert.equal(solo.backgroundSize, '100% 100%');
  const ambos = fondoDeclaraciones({ textoCurvo: 'Hola', fondoImagen: 'https://x.test/a.jpg', fondoCapa: 30 });
  assert.equal(ambos.backgroundImage.split('url(').length - 1, 2, 'el texto va encima de la imagen');
  // validación: texto vacío o no texto se descarta; el export lo pinta en el círculo del producto
  const prod = createBlock('producto', 'claro', 'calido');
  let circ; walk(prod, (x) => { if (x.name === 'Círculo') circ = x; });
  circ.styles.base.textoCurvo = 'Tostado en casa';
  const p = pagina({ estilo: 'calido' }, prod);
  assert.ok(exportHTML(p).includes('data:image/svg+xml'));
  assert.deepEqual(validarPagina(JSON.parse(JSON.stringify(p))).errores, []);
  circ.styles.base.textoCurvo = '   ';
  let c2; walk(pagina({}, prod), (x) => { if (x.name === 'Círculo') c2 = x; });
  assert.ok(!('textoCurvo' in c2.styles.base));
});

// ---- Reserva rápida ----
t('reserva: se valida, y el export la vuelve un formulario con desplegables y el script mínimo', () => {
  assert.deepEqual(normalizarReserva({}), RSV_DEFECTO);
  assert.equal(normalizarReserva({ numero: '+506 0000 0000', mensaje: '  Hola\n ' }).mensaje, 'Hola');
  assert.equal(normalizarReserva('no'), undefined);
  assert.deepEqual(opcionesDe('Hoy, Mañana , ,Sábado'), ['Hoy', 'Mañana', 'Sábado']);
  const hero = createBlock('hero', 'reserva', 'calido');
  const p = pagina({ estilo: 'calido' }, hero);
  const roles = [...rolesReserva(p).values()].map((r) => r.rol);
  assert.deepEqual([roles.filter((r) => r === 'form').length, roles.filter((r) => r === 'campo').length, roles.filter((r) => r === 'opciones').length, roles.filter((r) => r === 'enviar').length], [1, 3, 3, 1]);
  const h = exportHTML(p);
  assert.match(h, /<form class="n\d+" action="https:\/\/wa\.me\/50600000000" method="get" target="_blank" data-rsv="50600000000" data-msg="Hola, quiero reservar mesa:">/);
  assert.equal((h.match(/<select /g) || []).length, 3);
  assert.match(h, /<select class="n\d+" name="Día"><option>Hoy<\/option><option>Mañana<\/option>/);
  assert.match(h, /<button type="submit" class="n\d+">Reservar por WhatsApp<\/button>/);
  assert.ok(h.includes("querySelectorAll('form[data-rsv]')"), 'viaja el script');
  assert.ok(!exportHTML(pagina({}, createBlock('hero', 'foto'))).includes('data-rsv'), 'sin reserva no hay script ni formulario');
  // reserva fuera de un contenedor: se descarta
  const s = createBlock('hero', 'oscuro'); s.content.reserva = { numero: '50600000000' };
  assert.ok(!('reserva' in pagina({}, s).children[0].content));
  assert.deepEqual(validarPagina(JSON.parse(JSON.stringify(p))).errores, []);
});

// ---- En Firefox: elegir, enviar y ver el mensaje ----
const OUT = resolve('tests/out'); mkdirSync(OUT, { recursive: true });
const archivo = resolve(OUT, 'etapa-c-reserva.html');
writeFileSync(archivo, exportHTML(pagina({ estilo: 'calido', waFlotante: '50600000000' }, createBlock('hero', 'reserva', 'calido'))));
const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1280, height: 800 });
  await d.get(pathToFileURL(archivo).href);
  await d.executeScript("window.__u=null; window.open=(u)=>{window.__u=u};");
  await d.executeScript("const s=document.querySelectorAll('form[data-rsv] select'); s[0].value='Sábado'; s[1].value='11:00'; s[2].value='4'; document.querySelector('form[data-rsv] button').click()");
  const u = await d.executeScript('return window.__u');
  t('Firefox: el botón abre WhatsApp con el mensaje y lo elegido', () => {
    assert.equal(decodeURIComponent(u), 'https://wa.me/50600000000?text=Hola, quiero reservar mesa: Día: Sábado, Hora: 11:00, Personas: 4');
  });
  const est = await d.executeScript("const b=document.querySelector('form[data-rsv] button'); const c=getComputedStyle(b); return [c.color, c.backgroundColor, getComputedStyle(document.querySelector('.wa-flota')).display]");
  t('Firefox: el botón conserva su color (texto legible) y el flotante no sale en escritorio', () => {
    assert.notEqual(est[0], est[1], 'texto y fondo del botón distintos');
    assert.equal(est[2], 'none');
  });
  await d.manage().window().setRect({ width: 390, height: 844 });
  await d.sleep(300);
  const fl = await d.executeScript("return getComputedStyle(document.querySelector('.wa-flota')).display");
  t('Firefox: en el teléfono sí sale el botón flotante', () => assert.equal(fl, 'flex'));

  // ---- En el lienzo del editor: las opciones se ven como el desplegable del export (primera + ▾) ----
  const pr = pagina({ estilo: 'calido' }, createBlock('hero', 'reserva', 'calido'));
  const op = [...rolesReserva(pr)].filter(([, r]) => r.rol === 'opciones').map(([id]) => id);
  let lista; walk(pr, (x) => { if (x.id === op[0]) lista = x.content.text; });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.manage().window().setRect({ width: 1500, height: 900 });
  await d.get(url); await d.executeScript(`localStorage.setItem('editor-landings:pagina', arguments[0])`, JSON.stringify(pr)); await d.get(url); await d.sleep(900);
  const sel = `#preview [data-id="${op[0]}"]`;
  const visto = await d.executeScript(`return [...document.querySelectorAll('#preview [data-opciones]')].length + '|' + document.querySelector('${sel}').textContent`);
  t('lienzo: cada lista de la reserva se ve como desplegable (primera opción + ▾), no la lista entera', () => {
    assert.equal(visto, `3|${opcionesDe(lista)[0]} ▾`);
  });
  await d.executeScript(`document.querySelector('${sel}').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))`); await d.sleep(300);
  const editando = await d.executeScript(`return document.querySelector('${sel}').textContent`);
  await d.executeScript(`document.querySelector('${sel}').blur()`); await d.sleep(500);
  const guardado = await d.executeScript(`let r; JSON.stringify(JSON.parse(localStorage.getItem('editor-landings:pagina')), (k, v) => { if (v && v.id === '${op[0]}') r = v.content.text; return v; }); return [r, document.querySelector('${sel}').textContent]`);
  t('lienzo: con doble clic se edita la lista entera, y al salir se guarda entera y vuelve a verse como desplegable', () => {
    assert.equal(editando, lista);
    assert.deepEqual(guardado, [lista, `${opcionesDe(lista)[0]} ▾`]);
  });
} finally { await d.quit(); }

console.log(`\n${ok} pruebas OK`);
