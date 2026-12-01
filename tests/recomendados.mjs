// Ronda 2 de animaciones: "Efectos recomendados" (lógica + botón del inspector con deshacer) y hover solo con ratón.
// Ejecutar: npm run build && node tests/recomendados.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Builder, Key } from 'selenium-webdriver';
import { createNode as n, walk } from '../src/core/tree.js';
import { cssNodo } from '../src/animations/index.js';
import { fuerzaTinte } from '../src/animations/hover.js';
import { efectosRecomendados } from '../src/animations/recomendados.js';
import { normalizarAnimacion } from '../src/animations/normalizar.js';
import { opcionesFirefox } from '../tools/lib-tests.mjs';
let ok = 0; const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const boton = (base, name = 'b') => { const b = n('button', { name, content: { text: 'Ver', href: '#' } }); b.styles.base = base; return b; };

const caja = boton({ background: '#112233', color: '#fff', padding: '16px' }), libre = boton({ color: '#aa0000' });
const rc = efectosRecomendados(caja), rl = efectosRecomendados(libre);
v(rc.hover.effect === 'tint' && rc.press.effect === 'shrink' && rc.focus.effect === 'ring' && rc.focus.color === '#112233', 'con caja: Tinte + Encoger + anillo del color del botón');
v(rl.hover.effect === 'underline' && rl.press.effect === 'dim' && rl.focus.color === '#aa0000', 'sin caja: Subrayado + Oscurecer + anillo del color de la letra');
v(JSON.stringify(Object.keys(normalizarAnimacion(rc, 'button'))) === '["hover","press","focus"]', 'lo recomendado sobrevive a guardar y abrir');
v(efectosRecomendados(boton({ background: 'linear-gradient(red,blue)' })).focus.color.startsWith('#'), 'con degradado: el anillo usa un color válido');

// Intensidad del Tinte
const fz = (base, intensidad) => fuerzaTinte({ intensidad }, { styles: { base } });
v(fz({ color: '#fff', background: '#111' }) === 16 && fz({ color: 'rgb(247, 245, 240)' }) === 16 && fz({ background: '#111' }) === 16, 'Automática: botón oscuro (por su texto o, si no tiene, por su fondo) = 16 %');
v(fz({ color: '#111111' }) === 8 && fz({ background: '#f7f5f0' }) === 8 && fz({}) === 8 && fz({ color: 'var(--x)', background: 'linear-gradient(red,blue)' }) === 8, 'Automática: botón claro o desconocido = 8 %');
v(fz({ color: '#fff' }, 'suave') === 8 && fz({}, 'media') === 16 && fz({}, 'fuerte') === 24 && fz({}, 'raro') === 8, 'Suave 8, Media 16, Fuerte 24; un valor raro cuenta como Automática');
v(normalizarAnimacion({ hover: { effect: 'tint', intensidad: 'fuerte' } }, 'button').hover.intensidad === 'fuerte' && !normalizarAnimacion({ hover: { effect: 'tint', intensidad: 'x}' } }, 'button').hover.intensidad, 'se guarda y se valida al abrir');

caja.animation = rc; const css = cssNodo(caja, '.x');
v(/@media \(hover:hover\)\{\n\.x:hover::after\{opacity:\.16\}\n[\s\S]*?\n\}/.test(css) && !/:hover/.test(css.replace(/@media \(hover:hover\)\{\n[\s\S]*?\n\}/, '')), 'el hover va dentro de @media (hover:hover): en táctil no se queda pegado');
v(!/@media[^}]*:active/.test(css) && /:active::before/.test(css) && /:focus-visible\{/.test(css), 'presionar y enfocar valen también en táctil');
v(!/^\.x(:\w[\w-]*)?\{[^}]*transform:/m.test(css), 'el texto no se transforma en ningún estado');
caja.animation = null;

const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opcionesFirefox()).build();
try {
  const p = n('page', { name: 'P', content: { title: 'T' } }); const s = n('section', { name: 'S' }); const t = n('text', { name: 't', content: { text: 'x' } });
  caja.name = 'b'; s.children.push(caja, t); p.children.push(s);
  const url = pathToFileURL(resolve('dist/editor.html')).href;
  await d.get(url);
  await d.executeScript(`localStorage.setItem('editor-landings:pestana','todo');localStorage.setItem('editor-landings:pagina', arguments[0])`, JSON.stringify(p));
  await d.get(url); await esperar(900);
  const sel = async (id) => { await d.executeScript(`document.querySelector('#preview [data-id="${id}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await esperar(250); };
  const lee = async () => { let r; walk(JSON.parse(await d.executeScript(`return localStorage.getItem('editor-landings:pagina')`)), (x) => { if (x.name === 'b') r = x; }); return r.animation; };
  await sel(t.id); v(!(await d.executeScript(`return document.querySelector('[data-efectos=recomendados]')`)), 'inspector: un texto no tiene el botón');
  await sel(caja.id);
  await d.executeScript(`document.querySelector('[data-efectos=recomendados]').click()`); await esperar(700);
  const a = await lee();
  v(a?.hover?.effect === 'tint' && a.press?.effect === 'shrink' && a.focus?.effect === 'ring', 'inspector: un clic pone los tres efectos');
  const intensidad = () => d.executeScript(`const s=document.querySelector('[data-a="hover.intensidad"]'); return s && [s.value, ...[...s.options].map((o)=>o.text)].join('|')`);
  v(await intensidad() === '|Automática|Suave|Media|Fuerte', 'inspector: Tinte tiene Intensidad y nace en Automática');
  await d.executeScript(`const s=document.querySelector('[data-a="hover.intensidad"]'); s.value='fuerte'; s.dispatchEvent(new Event('input',{bubbles:true}))`); await esperar(700);
  v((await lee()).hover.intensidad === 'fuerte', 'inspector: elegir Fuerte se guarda');
  await d.executeScript('document.activeElement.blur()');
  await d.actions({ async: true }).keyDown(Key.CONTROL).sendKeys('z').keyUp(Key.CONTROL).perform(); await esperar(700);
  await d.executeScript('document.body.focus()');
  await d.actions({ async: true }).keyDown(Key.CONTROL).sendKeys('z').keyUp(Key.CONTROL).perform(); await esperar(700);
  v(!(await lee()), 'un solo Ctrl+Z los quita');
} finally { await d.quit(); }
console.log(`\n${ok} comprobaciones OK`);
