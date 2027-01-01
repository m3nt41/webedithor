// En el lienzo, `vw` se mide sobre el lienzo (no sobre la ventana con los paneles): lo hecho con vw se ve como en el export.
// Y la landing Candela (docs/landing-candela.json) se abre sin perder nada. Ejecutar: npm run build && node tests/lienzo-vw.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, By, Key, Origin } from 'selenium-webdriver';
import { createNode as n, normalizePage } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';
import { vwDeLienzo } from '../src/render/renderer.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
let ok = 0; const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const v = (c, m) => igual(Boolean(c), true, m);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const L = (x) => `calc(${x} * var(--lw, 1vw))`;
igual(['21vw', 'min(21vw, 33svh)', '0 6vw 0 0', '-2.5vw', 'calc(100vw - 20px)', '.5svw'].map(vwDeLienzo), [L(21), `min(${L(21)}, calc(33 * var(--lh, 1svh)))`, `0 ${L(6)} 0 0`, L(-2.5), `calc(${L(100)} - 20px)`, L('.5')], 'cambia vw dentro de cualquier valor');
igual(['100%', '2rem', '30vh', 'url("a-3vw.png")', '#12vw', 12, undefined].map(vwDeLienzo), ['100%', '2rem', 'calc(30 * var(--lh, 1vh))', 'url("a-3vw.png")', '#12vw', 12, undefined], 'cambia vh y respeta los demás valores');

const p = n('page', { name: 'P', content: { title: 'T' } });
p.children.push(n('section', { name: 'S', styles: { padding: '0' }, children: [n('container', { name: 'C', styles: { width: '50vw', height: '10vw', margin: '0 0 2vw', background: '#c00' } })] }));
const id = p.children[0].children[0].id;
v(/width:50vw/.test(exportHTML(p)), 'el export conserva vw tal cual');

const informe = {};
const candela = JSON.parse(readFileSync('docs/landing-candela.json', 'utf8')).page;
igual(JSON.stringify(normalizePage(candela, informe)) === JSON.stringify(candela) && informe.quitados, 0, 'Candela: se abre sin descartar ni cambiar nada');
igual(exportHTML(candela), readFileSync('docs/landing-candela.html', 'utf8').replace(/\r\n/g, '\n'), 'Candela: el .html es el export de su .json');

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();

async function soltarEnGuia() {
  const boton = await d.findElement(By.css('.stage .sel.movible'));
  await d.actions({ async: true }).move({ origin: boton }).press().move({ origin: Origin.POINTER, x: 10, duration: 100 }).perform();
  const guia = await d.findElement(By.css('.guia-fila'));
  await d.actions({ async: true }).move({ origin: guia, duration: 180 }).release().perform();
}

async function probarFila() {
  const js = (codigo) => d.executeScript(codigo);
  const deshacer = () => d.actions({ async: true }).keyDown(Key.CONTROL).sendKeys('z').keyUp(Key.CONTROL).perform();
  await js(`const t=document.querySelector('#preview #inicio h1 + [data-type=text]');
    t.scrollIntoView({block:'center'}); t.click();
    [...document.querySelectorAll('#botones-elementos button')].find(b=>b.textContent.trim()==='Botón').click()`);
  await soltarEnGuia();
  const direccion = () => js("return getComputedStyle(document.querySelector('.stage .sel').parentElement).flexDirection");
  igual(await direccion(), 'row', 'el botón queda junto al texto en escritorio');
  await d.findElement(By.id('vista-mobile')).click();
  igual(await direccion(), 'column', 'la fila se apila en móvil');
  await d.findElement(By.id('vista-desktop')).click();
  await deshacer();
  igual(await js("return document.querySelector('.stage .sel').parentElement.id"), 'inicio', 'un paso deshace la agrupación');
  await deshacer(); // quitar el botón de prueba
}

try {
  await d.manage().window().setRect({ width: 1500, height: 900 });
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  const abrir = async (pag) => { await d.get(url); await d.executeScript(`localStorage.setItem('editor-landings:pagina', arguments[0])`, JSON.stringify(pag)); await d.get(url); await esperar(1000); };
  await abrir(p);
  const proporcion = () => d.executeScript(`const c=document.querySelector('#preview [data-id="${id}"]').getBoundingClientRect(), s=document.querySelector('#preview .stage').getBoundingClientRect().width;return [Math.round(c.width/s*100),Math.round(c.height/s*100)]`);
  igual(await proporcion(), [50, 10], 'escritorio: 50vw es la mitad del lienzo');
  await d.manage().window().setRect({ width: 1150, height: 900 }); await esperar(400);
  igual(await proporcion(), [50, 10], 'al cambiar la ventana se recalcula');
  await d.executeScript(`document.querySelector('#vista-mobile').click()`); await esperar(500);
  igual(await proporcion(), [50, 10], 'móvil: 50vw es la mitad del teléfono');
  igual(await d.executeScript(`let r;JSON.stringify(JSON.parse(localStorage.getItem('editor-landings:pagina')),(k,v)=>(k==='width'?r=v:0,v));return r`), '50vw', 'lo guardado sigue siendo 50vw');

  await d.manage().window().setRect({ width: 1500, height: 900 });
  await abrir(candela);
  igual(await d.executeScript(`return document.querySelectorAll('#preview section').length`), candela.children.length, 'Candela: todas las secciones en el lienzo');
  v(await d.executeScript(`const t=document.querySelector('#preview h1').getBoundingClientRect(), s=document.querySelector('#preview .stage').getBoundingClientRect();return t.right<=s.right+1`), 'Candela: el título gigante cabe en el lienzo');

  const cafe = JSON.parse(readFileSync('docs/demo-cafe.json', 'utf8')).page;
  const medidas = () => d.executeScript(`
    const s = document.querySelector('#inicio'), h = s.querySelector('h1');
    return [s.offsetWidth, s.offsetHeight, h.offsetHeight, getComputedStyle(h).fontSize];
  `);
  for (const pagina of [cafe, candela]) {
    await d.get(url);
    await d.executeScript("localStorage.setItem('editor-landings:pagina', arguments[0])", JSON.stringify(pagina));
    await d.get(url);
    for (const modo of ['desktop', 'mobile']) {
      await d.findElement(By.id('vista-' + modo)).click();
      await d.executeScript('return document.fonts.ready.then(() => true)');
      const inicial = await medidas();
      if (modo === 'desktop') {
        const escala = await d.executeScript("return +document.querySelector('.stage').dataset.escala");
        v(escala > 0 && escala < 1, 'el diseño se reduce para caber');
        if (pagina === cafe) {
          await d.executeScript("document.querySelector('#preview #inicio').click()");
          const tirador = await d.findElement(By.css('.tir-alto'));
          await d.executeScript("arguments[0].scrollIntoView({block:'center'})", tirador);
          await d.actions({ async: true }).move({ origin: tirador }).press()
            .move({ origin: Origin.POINTER, y: 40, duration: 150 }).release().perform();
          const delta = (await medidas())[1] - inicial[1];
          v(Math.abs(delta * escala - 40) <= 1, 'el borde acompaña 40 px al ratón con zoom reducido');
          await d.actions({ async: true }).keyDown(Key.CONTROL).sendKeys('z').keyUp(Key.CONTROL).perform();
          igual(await medidas(), inicial, 'un deshacer restaura la altura relativa');
          const segunda = await d.findElement(By.css('#preview #inicio h1 + [data-type=text]'));
          await d.actions({ async: true }).contextClick(segunda).perform();
          const opciones = await d.findElements(By.css('.elegir-capa:popover-open button'));
          v(opciones.length >= 2, 'clic derecho ofrece el texto y su sección');
          await opciones.at(-1).click();
          igual(await d.executeScript("return document.querySelector('.stage .sel').id"), 'inicio', 'elegir la sección desde el texto');
          for (const selector of ['#inicio h1 + [data-type=text]', 'img[data-id]']) {
            const tamano = () => d.executeScript("const el=document.querySelector('#preview '+arguments[0]);return [el.offsetWidth,el.offsetHeight]", selector);
            const antes = await tamano();
            await d.executeScript("document.querySelector('#preview '+arguments[0]).click()", selector);
            const control = await d.findElement(By.css('.tir-ancho'));
            await d.executeScript("arguments[0].scrollIntoView({block:'center'})", control);
            await d.actions({ async: true }).move({ origin: control }).press()
              .move({ origin: Origin.POINTER, x: -60, duration: 150 }).release().perform();
            const despues = await tamano();
            v(despues[0] < antes[0], 'reducir ancho con el tirador de ' + selector);
            if (selector.startsWith('img')) v(Math.abs(despues[1] - despues[0] * antes[1] / antes[0]) < 2, 'la foto mantiene su proporción');
            await d.actions({ async: true }).keyDown(Key.CONTROL).sendKeys('z').keyUp(Key.CONTROL).perform();
            igual(await tamano(), antes, 'un deshacer restaura el tamaño');
          }
          await probarFila();
        }
        await d.findElement(By.id('zoom-lienzo')).click();
        igual(await medidas(), inicial, 'el zoom al 100 % conserva las medidas de diseño');
        await d.findElement(By.id('zoom-lienzo')).click();
      }
      await d.findElement(By.id('btn-vista-previa')).click();
      await d.switchTo().frame(await d.findElement(By.id('vp-frame')));
      await d.wait(() => d.executeScript("return !!document.querySelector('#inicio h1')"), 5000);
      await d.executeScript('return document.fonts.ready.then(() => true)');
      const previa = await medidas();
      await d.switchTo().defaultContent();
      igual(inicial, previa, pagina.content.title + ' · portada y título coinciden en ' + modo);
      await d.findElement(By.id('vp-ojo')).click();
    }
  }
  // Dos extremos en la misma fila: cambiar de capa solo debe requerir scroll horizontal.
  await d.findElement(By.id('vista-desktop')).click();
  const botones = ['Izquierda', 'Derecha'].map(text => n('button', { content: { text }, styles: { padding: '12px' } }));
  await abrir(n('page', { children: [
    n('section', { styles: { display: 'flex', justifyContent: 'space-between', padding: '24px' }, children: botones }),
    n('section', { styles: { height: '4000px' } }),
  ] }));
  const zoom = () => d.findElement(By.id('zoom-lienzo')).click();
  const visible = (id) => d.executeScript(`
    const h = document.querySelector('#preview'), el = h.querySelector('.stage .sel');
    const r = el.getBoundingClientRect(), x = h.getBoundingClientRect().left;
    return el.dataset.id === arguments[0] && r.left >= x + 8 && r.right <= x + h.clientWidth - 8 && h.scrollTop === 0;
  `, id);
  await d.executeScript("document.querySelector('.stage [data-type=button]').click()");
  await zoom();
  v(await visible(botones[0].id), 'al ampliar se conservan el botón izquierdo y el espacio de sus tiradores');
  await d.executeScript("document.querySelector('li[data-id=\"' + arguments[0] + '\"]').click()", botones[1].id);
  v(await visible(botones[1].id), 'Capas revela el botón derecho aunque ya estuviera a la altura correcta');
  await zoom();
  await zoom();
  v(await visible(botones[1].id), 'al volver al 100 % se conserva el botón derecho');
  await d.executeScript("document.querySelector('#preview').scrollTop = 1500");
  await zoom();
  await zoom();
  v(await d.executeScript("return Math.abs(document.querySelector('#preview').scrollTop - 1500) <= 2"), 'el zoom respeta la lectura lejos de la selección');

  const pulso = JSON.parse(readFileSync('src/plantillas/pulso.json', 'utf8')).paginas.es;
  await d.executeScript("localStorage.setItem('editor-landings:pagina', arguments[0])", JSON.stringify(pulso));
  await d.get(url);
  await d.executeScript(`
    const intro = [...document.querySelectorAll('.stage a')].find(b => b.textContent.trim() === 'Sobre Pulso').parentElement.parentElement;
    intro.scrollIntoView({block:'center'}); intro.click();
    const crear = [...document.querySelectorAll('#botones-elementos button')].find(b => b.textContent.trim() === 'Botón');
    crear.click(); crear.click();
  `);
  await soltarEnGuia();
  const par = () => d.executeScript(`
    const fila = document.querySelector('.stage .sel').parentElement;
    const [a,b] = fila.children;
    return [fila.children.length, b.offsetLeft - a.offsetLeft - a.offsetWidth, b.offsetTop - a.offsetTop];
  `);
  igual(await par(), [2, 12, 0], 'Pulso agrupa los dos botones nuevos con la separación de la plantilla');
  await d.findElement(By.id('vista-mobile')).click();
  igual(await par(), [2, 12, 0], 'los botones de Pulso permanecen juntos cuando caben en móvil');
} finally { await d.quit(); }
console.log(`\n${ok} comprobaciones OK`);
