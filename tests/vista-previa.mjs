// Prueba: "Vista previa" del editor (capa con iframe = HTML exportado). Firefox real, editor compilado (dist/editor.html, file://).
// Ejecutar: npm run build && node tests/vista-previa.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By, Key } from 'selenium-webdriver';
import firefox from 'selenium-webdriver/firefox.js';
import { createNode as n } from '../src/core/tree.js';
import { createBlock } from '../src/blocks/index.js';
import { exportHTML } from '../src/export/exporter.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';

const FIREFOX = process.env.FIREFOX_BIN || 'C:/Program Files/Mozilla Firefox/firefox.exe';
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const pagina = n('page', { name: 'Página' });
pagina.children.push(createBlock('navbar', 'oscuro'), createBlock('hero'), createBlock('pricing'), createBlock('scene', 'textos'), createBlock('footer'));
// ancla de prueba en el pie para comprobar que un enlace # se queda dentro del iframe
const pie = pagina.children[pagina.children.length - 1];
pie.content = { ...(pie.content || {}), anchor: 'pie' };
pagina.children[0].children.push(n('button', { name: 'IrAlPie', content: { text: 'IrAlPie', href: '#pie' } }));
const panel = (name, anchor) => n('container', { children: [
  n('heading', { content: { text: name, level: 3 } }),
  n('text', { content: { text: name, ...(anchor ? { anchor } : {}) } }),
] });
const tabs = n('container', { children: [panel('Primera'), panel('Segunda', 'tab-target')] });
tabs.animation = { pestanas: { effect: 'linea', vel: 'medio' } };
pagina.children[0].children.push(n('button', { content: { text: 'IrATab', href: '#tab-target' } }));
pagina.children.splice(1, 0, n('section', { children: [tabs] }));

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  await d.manage().window().setRect({ width: 1300, height: 1000 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo');localStorage.setItem("editor-landings:pagina", arguments[0])`, JSON.stringify(pagina));
  await d.get(url);
  await esperar(800);
  await d.executeScript(`window.__err=[];addEventListener('error',e=>__err.push(e.message));`);

  const guardadoAntes = await d.executeScript(`return localStorage.getItem('editor-landings:pagina')`);
  const abierta = async () => (await d.findElements(By.css('#vista-previa'))).length === 1;
  const abrir = async () => { await d.findElement(By.css('#btn-vista-previa')).click(); await esperar(700); };
  const enFrame = async (fn) => { await d.switchTo().frame(await d.findElement(By.css('#vp-frame'))); try { return await fn(); } finally { await d.switchTo().defaultContent(); } };

  // 1. Abre y el iframe contiene el export actual (la página que guarda el editor)
  const paginaEditor = JSON.parse(guardadoAntes);
  await abrir();
  assert.ok(await abierta(), 'la capa no se abrió');
  const srcdoc = await d.executeScript(`return document.querySelector('#vp-frame').getAttribute('srcdoc')`);
  // Los <script> se comparan aparte: en el editor compilado van minificados (function.toString), en Node no; el resto (HTML y CSS) debe ser idéntico.
  // La vista previa añade un script PUENTE (Esc y anclas por postMessage, ver ui/vistaprevia.js) que el export no lleva: se comprueba y se quita.
  const PUENTE = /<script>\naddEventListener\('keydown'[\s\S]*?<\/script>/;
  assert.ok(PUENTE.test(srcdoc), 'falta el script puente de la vista previa');
  const srcdocSinPuente = srcdoc.replace(PUENTE, '');
  const sinScripts = (h) => h.replace(/\r\n/g, '\n').replace(/<script>[\s\S]*<\/script>/, '<script/>');
  const esperado = exportHTML(paginaEditor);
  assert.equal(sinScripts(srcdocSinPuente), sinScripts(esperado), 'el iframe no contiene el export actual');
  assert.equal((srcdocSinPuente.match(/<script>/g) || []).length, (esperado.match(/<script>/g) || []).length, 'distinto número de scripts');
  assert.equal(await enFrame(() => d.executeScript('return innerWidth')) > 1000, true, 'escritorio: el iframe debería ser ancho');

  // 2. Scroll normal dentro del iframe y ancla # sin salir del iframe
  await enFrame(async () => { await d.executeScript('scrollTo(0,300)'); await esperar(300); assert.ok(await d.executeScript('return scrollY') > 100, 'no hay scroll en el iframe'); });
  await enFrame(async () => {
    await d.executeScript('scrollTo(0,0)'); await esperar(200);
    const b = await d.findElement(By.xpath(`//a[normalize-space(text())='IrAlPie']`));
    await b.click(); await esperar(800);
    assert.ok(await d.executeScript('return scrollY') > 300, 'el ancla # no desplazó el iframe');
    assert.ok(/^about:srcdoc/.test(await d.executeScript('return location.href')), 'el ancla sacó al iframe de srcdoc: ' + await d.executeScript('return location.href'));
  });
  assert.ok(await abierta(), 'el ancla cerró la capa');
  await enFrame(async () => {
    await d.findElement(By.xpath(`//a[normalize-space(text())='IrATab']`)).click(); await esperar(600);
    assert.ok(await d.executeScript(`const t=document.getElementById('tab-target'),p=t.closest('[role=tabpanel]');
      return p && !p.classList.contains('tb-x') && document.getElementById(p.getAttribute('aria-labelledby')).getAttribute('aria-selected')==='true' && t.getBoundingClientRect().height>0`),
    'el enlace debe activar la pestaña que contiene el destino');
  });
  assert.ok(/editor\.html/.test(await d.getCurrentUrl()), 'el ancla navegó la ventana del editor');

  // 3. Móvil: 390px de ancho real dentro del iframe y alto de la ventana
  await d.findElement(By.css('#vp-mobile')).click(); await esperar(400);
  const m = await d.executeScript(`const r=document.querySelector('#vp-frame').getBoundingClientRect(),e=document.querySelector('.vp-escenario').getBoundingClientRect();return {w:r.width,h:r.height,hEsc:e.height,x:r.left+r.width/2,cx:innerWidth/2}`);
  assert.equal(m.w, 390, 'móvil: el iframe no mide 390px'); assert.ok(Math.abs(m.h - m.hEsc) < 1, 'móvil: no ocupa el alto'); assert.ok(Math.abs(m.x - m.cx) < 2, 'móvil: no está centrado');
  assert.equal(await enFrame(() => d.executeScript('return innerWidth')), 390, 'móvil: innerWidth dentro del iframe');
  await d.findElement(By.css('#vp-desktop')).click(); await esperar(300);
  assert.equal((await d.executeScript(`return document.querySelector('#vp-frame').getBoundingClientRect().width`)) > 1000, true, 'volver a escritorio');

  // 4a. La capa es modal para el teclado: el editor no recibe Tab/Mayús+Tab,
  // el iframe conserva su navegación y solo se restauran los estados inert propios de la capa.
  await d.findElement(By.css('#vp-ojo')).click(); await esperar(200);
  const foco = () => d.executeScript('return document.activeElement.id');
  // T no debe cambiar los tiradores desde la barra de Vista previa, ni siquiera en localStorage.
  const tiradores = () => d.executeScript(`return [
    document.querySelector('#btn-tiradores').getAttribute('aria-pressed'),
    localStorage.getItem('editor-landings:tiradores')
  ]`);
  for (const cerrar of [Key.ESCAPE, Key.ENTER]) {
    const antes = await tiradores();
    await d.findElement(By.css('#btn-vista-previa')).sendKeys(Key.ENTER);
    assert.equal(await foco(), 'vp-ojo');
    await d.actions().sendKeys('t').perform();
    assert.deepEqual(await tiradores(), antes, 'T cambió los tiradores durante la vista previa');
    await d.actions().sendKeys(cerrar).perform();
    assert.equal(await foco(), 'btn-vista-previa');
    assert.deepEqual(await tiradores(), antes, 'cambió la preferencia al cerrar');
    // En el editor T vuelve a funcionar y deja el estado contrario para la segunda vuelta.
    await d.actions().sendKeys('t').perform();
    assert.deepEqual(await tiradores(), antes[0] === 'true' ? ['false', '0'] : ['true', '1']);
  }

  // Delete y Alt+Up/Down no deben borrar ni reordenar la sección seleccionada durante la vista previa.
  const idsPagina = () => d.executeScript(`return JSON.parse(localStorage.getItem('editor-landings:pagina')).children.map(c => c.id)`);
  const idsAntes = await idsPagina();
  const primerId = idsAntes[0];
  const segundoId = idsAntes[1];
  const seleccionar = async (id) => {
    await d.executeScript(`document.querySelector('[data-layer-id="${id}"]')?.click()`);
    await esperar(150);
  };
  await seleccionar(primerId);
  await d.findElement(By.css('#btn-vista-previa')).sendKeys(Key.ENTER); await esperar(400);
  assert.equal(await foco(), 'vp-ojo');
  await d.actions().sendKeys(Key.DELETE).perform();
  await d.actions().keyDown(Key.ALT).sendKeys(Key.ARROW_DOWN).keyUp(Key.ALT).perform();
  await esperar(250);
  await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(200);
  assert.deepEqual(await idsPagina(), idsAntes, 'Delete o Alt+Down modificó la página durante Vista previa');

  await seleccionar(segundoId);
  await d.findElement(By.css('#btn-vista-previa')).sendKeys(Key.ENTER); await esperar(400);
  await d.actions().keyDown(Key.ALT).sendKeys(Key.ARROW_UP).keyUp(Key.ALT).perform();
  await esperar(250);
  await d.actions().sendKeys(Key.ESCAPE).perform(); await esperar(200);
  assert.deepEqual(await idsPagina(), idsAntes, 'Alt+Up modificó la página durante Vista previa');

  await d.executeScript(`const previo = document.createElement('button'); previo.id='vp-inerte-previo'; previo.inert=true; document.body.append(previo);`);
  await d.findElement(By.css('#btn-vista-previa')).sendKeys(Key.ENTER); await esperar(700);
  assert.equal(await foco(), 'vp-ojo', 'el foco inicial no está en Volver');
  assert.equal(await d.executeScript(`return document.querySelector('#app').inert`), true, 'el editor sigue activo debajo de la capa');
  assert.equal(await d.executeScript(`return document.querySelector('#vista-previa').getAttribute('aria-modal')`), 'true', 'falta semántica modal');
  const sinFondo = () => d.executeScript(`const a=document.activeElement; return a===document.body || document.querySelector('#vista-previa').contains(a)`);
  await d.actions().keyDown(Key.SHIFT).sendKeys(Key.TAB).keyUp(Key.SHIFT).perform();
  assert.equal(await foco(), 'vp-mobile', 'Mayús+Tab no va a Móvil');
  await d.actions().keyDown(Key.SHIFT).sendKeys(Key.TAB).keyUp(Key.SHIFT).perform();
  assert.equal(await foco(), 'vp-desktop', 'Mayús+Tab no va a Escritorio');
  await d.actions().keyDown(Key.SHIFT).sendKeys(Key.TAB).keyUp(Key.SHIFT).perform();
  assert.ok(await sinFondo(), 'Mayús+Tab escapó al editor');
  await d.executeScript(`document.querySelector('#btn-vista-previa').focus()`);
  assert.ok(await sinFondo(), 'el control inerte del editor recibió foco');
  await d.executeScript(`document.querySelector('#vp-desktop').focus()`);
  for (const id of ['vp-mobile', 'vp-ojo', 'vp-reiniciar']) {
    await d.actions().sendKeys(Key.TAB).perform();
    assert.equal(await foco(), id, 'Tab no sigue los controles de la capa');
  }
  await d.actions().sendKeys(Key.TAB).perform();
  assert.equal(await foco(), 'vp-frame', 'Tab no entra en el iframe');
  await enFrame(async () => {
    // Recorrer con Tab hasta el enlace de prueba y activarlo con Intro.
    let enlace = false;
    for (let i=0; i<25; i++) {
      enlace = await d.executeScript(`return document.activeElement.matches('a') && document.activeElement.textContent.trim()==='IrAlPie'`);
      if (enlace) break;
      await d.actions().sendKeys(Key.TAB).perform();
    }
    assert.ok(enlace, 'el enlace del iframe no es alcanzable con Tab');
    await d.actions().sendKeys(Key.ENTER).perform(); await esperar(800);
    assert.ok(await d.executeScript('return scrollY') > 300, 'Intro no activó el enlace del iframe');
    try {
      await d.actions().sendKeys(Key.ESCAPE).perform();
    } catch (e) {
      // Firefox puede perder el contexto del iframe durante Esc porque la capa se elimina.
      // Se comprueba abajo, desde el documento principal, que realmente se cerró y volvió el foco.
      if (e.name !== 'NoSuchWindowError') throw e;
    }
  });
  await esperar(300);
  assert.equal(await abierta(), false, 'Esc desde el enlace no cerró la capa');
  assert.equal(await foco(), 'btn-vista-previa', 'el foco no volvió al editor');
  assert.equal(await d.executeScript(`return document.querySelector('#app').inert`), false, 'el editor sigue inerte después de cerrar');
  assert.equal(await d.executeScript(`return document.querySelector('#vp-inerte-previo').inert`), true, 'se perdió un estado inert anterior');
  await d.executeScript(`document.querySelector('#vp-inerte-previo').remove()`);
  await abrir();
  await d.executeScript(`const tardio=document.createElement('button'); tardio.id='vp-control-tardio'; document.body.append(tardio);`);
  assert.equal(await d.executeScript(`return document.querySelector('#vp-control-tardio').inert`), true, 'un control recién añadido al editor sigue activo');

  // 4. Esc cierra con el foco en el editor...
  await d.findElement(By.css('body')).sendKeys(Key.ESCAPE); await esperar(300);
  assert.equal(await abierta(), false, 'Esc no cerró (foco en el editor)');
  assert.equal(await d.executeScript(`return document.querySelector('#vp-control-tardio').inert`), false, 'el control nuevo no recuperó su estado');
  await d.executeScript(`document.querySelector('#vp-control-tardio').remove()`);
  // ...y con el foco dentro del iframe
  await abrir();
  await enFrame(async () => { await d.findElement(By.css('body')).sendKeys(Key.ESCAPE); });
  await esperar(300);
  assert.equal(await abierta(), false, 'Esc no cerró (foco en el iframe)');
  // ...y el ojo del overlay cierra, ya no existe la X, y el foco vuelve al ojo del editor
  await abrir();
  assert.equal((await d.findElements(By.css('#vp-cerrar'))).length, 0, 'sigue existiendo el botón X');
  assert.equal(await d.executeScript(`return document.querySelector('#vp-ojo').getAttribute('aria-pressed')+'|'+document.querySelector('#vp-ojo').getAttribute('aria-label')`), 'true|Salir de la vista previa (Esc)', 'ojo del overlay sin aria correcto');
  // 6. El ojo del overlay cae sobre el del editor (tolerancia 2px) en dos tamaños de ventana, también al redimensionar con la capa abierta
  const rect = (sel) => d.executeScript(`const r=document.querySelector(arguments[0]).getBoundingClientRect();return [r.left,r.top,r.width,r.height]`, sel);
  const cerca = async (msg) => { const a = await rect('#btn-vista-previa'), b = await rect('#vp-ojo'); a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= 2, `${msg}: ojo desalineado ${a} vs ${b}`)); };
  await cerca('1300x1000');
  await d.manage().window().setRect({ width: 900, height: 700 }); await esperar(500);
  await cerca('redimensionado a 900x700 con la capa abierta');
  await d.findElement(By.css('#vp-ojo')).click(); await esperar(200);
  assert.equal(await abierta(), false, 'el ojo no cerró');
  assert.equal(await d.executeScript(`return document.activeElement.id`), 'btn-vista-previa', 'el foco no volvió al ojo del editor');
  assert.equal(await d.executeScript(`return document.querySelector('#app').inert`), false, 'Volver no reactivó el editor');
  await abrir(); await cerca('abierta a 900x700');
  const der = await rect('#vp-reiniciar'), ojo = await rect('#vp-ojo'), izq = await rect('#vp-mobile');
  assert.ok(der[0] > ojo[0] + ojo[2] && izq[0] + izq[2] <= ojo[0], 'Reiniciar a la derecha del ojo y Escritorio/Móvil a la izquierda');
  assert.ok(der[0] + der[2] <= 900, 'los botones de la derecha caben en la ventana');
  await d.findElement(By.css('body')).sendKeys(Key.ESCAPE); await esperar(200);
  assert.equal(await abierta(), false, 'Esc no cerró');
  await d.manage().window().setRect({ width: 1300, height: 1000 }); await esperar(300);

  // 5. ↻ Reiniciar: recarga el iframe desde el inicio (scroll 0), conserva el modo Móvil, y el editor queda tal cual
  assert.equal(await d.executeScript(`return localStorage.getItem('editor-landings:pagina')`), guardadoAntes, 'la página del editor cambió');
  assert.equal(await d.executeScript(`return !document.querySelector('#btn-play')&&!document.querySelector('#etiqueta-play')`), true, 'el botón ▶ Reproducir no debería existir');
  await abrir();
  await enFrame(async () => { await d.executeScript('window.__marca=1;scrollTo(0,600)'); await esperar(300); assert.ok(await d.executeScript('return scrollY') > 100, 'sin scroll antes de reiniciar'); });
  await d.findElement(By.css('#vp-reiniciar')).click(); await esperar(900);
  await enFrame(async () => {
    assert.equal(await d.executeScript('return window.__marca||0'), 0, '↻ no recargó el iframe');
    assert.equal(await d.executeScript('return scrollY'), 0, '↻ no volvió a scroll 0');
  });
  assert.ok(await abierta(), '↻ cerró la capa');
  // en Móvil: reinicia y sigue en 390px
  await d.findElement(By.css('#vp-mobile')).click(); await esperar(300);
  await d.findElement(By.css('#vp-reiniciar')).click(); await esperar(900);
  assert.equal(await enFrame(() => d.executeScript('return innerWidth')), 390, '↻ perdió el modo Móvil');
  assert.equal(await d.executeScript(`return document.querySelector('#vp-mobile').getAttribute('aria-pressed')`), 'true', '↻ cambió el botón de modo');
  await d.findElement(By.css('#vp-ojo')).click(); await esperar(200);
  // 7. Fondo oscuro al cargar. Una vez visible, las zonas transparentes descansan sobre blanco como en el lienzo.
  await d.executeScript(`window.__rastro=[];const reg=(et)=>{const f=document.querySelector('#vp-frame');const c=document.querySelector('#vista-previa');const cs=getComputedStyle(f);__rastro.push({et,op:cs.opacity,listo:f.classList.contains('listo'),bgF:cs.backgroundColor,bgC:getComputedStyle(c).backgroundColor,rs:f.contentDocument&&f.contentDocument.readyState});};
    new MutationObserver((m)=>{for(const x of m)for(const nd of x.addedNodes)if(nd.id==='vista-previa'){reg('abre');const f=nd.querySelector('#vp-frame');f.addEventListener('load',()=>reg('load'));new MutationObserver(()=>reg('clase')).observe(f,{attributes:true,attributeFilter:['class']});}}).observe(document.body,{childList:true});`);
  const fondos = (r, que) => {
    for (const x of r) {
      assert.equal(x.bgC, 'rgb(20, 20, 26)', que + ': el overlay no es oscuro');
      assert.equal(x.bgF, x.listo ? 'rgb(255, 255, 255)' : 'rgba(0, 0, 0, 0)', que + ': fondo del iframe en ' + x.et);
    }
  };
  const sinBlanco = (r, que) => {
    assert.ok(r.length >= 2, que + ': sin rastro');
    assert.equal(r[0].op, '0', que + ': el iframe no empieza con opacity 0');
    assert.equal(r[0].listo, false, que + ': empieza ya visible');
    fondos(r, que);
    const li = r.findIndex((x) => x.et === 'load'), vi = r.findIndex((x) => x.listo);
    assert.ok(li >= 0 && vi >= li, que + ': se mostró antes del load');
  };
  await abrir(); await esperar(300);
  const opF = () => d.executeScript(`return getComputedStyle(document.querySelector('#vp-frame')).opacity`);
  sinBlanco(await d.executeScript('return __rastro'), 'abrir');
  assert.equal(await opF(), '1', 'abrir: el iframe no quedó visible');
  await d.executeScript('__rastro.length=0;document.querySelector("#vp-frame").classList.remove("listo");'); // re-armar: el rastro de Reiniciar se mide desde su clic
  await d.executeScript('__rastro.length=0');
  await d.findElement(By.css('#vp-reiniciar')).click();
  await esperar(900);
  const r2 = await d.executeScript('return __rastro');
  assert.ok(r2.some((x) => x.et === 'load') && r2.some((x) => x.listo), 'Reiniciar: no hubo load/visible');
  fondos(r2, 'Reiniciar');
  assert.equal(await opF(), '1', 'Reiniciar: no quedó visible');
  await d.findElement(By.css('#vp-ojo')).click(); await esperar(200);

  const errs = await d.executeScript('return __err');
  assert.deepEqual(errs, [], 'errores: ' + errs.join(' | '));
  console.log('OK vista previa: export idéntico en srcdoc, scroll y ancla # dentro del iframe, móvil 390px, Esc (editor e iframe), ojo que cierra y cae sobre el del editor, foco de vuelta, ↻ Reiniciar (recarga, scroll 0, conserva Móvil) y editor intacto');
} finally { await d.quit(); }
