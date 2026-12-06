// PÁGINAS EN MASA: una página hecha en el editor sirve de PLANTILLA y una hoja de datos trae una fila por página.
// Es la "combinación de correspondencia" de Word, pero para landings: 1 plantilla + 50 filas = 50 archivos .html en un ZIP.
// Lógica pura (sin DOM): la usan ui/masa.js (el espacio de trabajo) y los tests en Node.
//
// LA PLANTILLA: en cualquier texto, enlace o foto va un hueco entre llaves dobles:
//   {{nombre}}  {{ciudad}}  {{foto}}  https://maps.google.com/?q={{direccion}}
// Se escriben a mano en el editor o con un clic en «Qué cambia» (casillasDe + ponerCasilla). Mayúsculas, tildes y
// espacios no importan: {{ Teléfono }} y la columna "telefono" son lo mismo (ver clave()).
//
// COLUMNAS: cada hueco es una columna de la hoja. Cada columna sabe de qué TIPO es (texto, foto o enlace, según dónde
// está) y su LÍMITE de caracteres (calculado del texto de ejemplo que había antes de convertirlo en hueco, menos lo fijo
// que lo rodea). Ese ejemplo y ese límite viajan DENTRO de la página, en page.content.lotes (ver lotesDe), así la
// plantilla se guarda entera en su .json. El exportador no lo usa: no sale en el HTML.
// Columnas especiales:
//   whatsapp → cambia TODOS los números de WhatsApp de la página (reserva, botón flotante y enlaces wa.me/…). Esos
//              campos solo aceptan dígitos, así que no llevan {{…}}: la plantilla guarda uno de ejemplo y la hoja lo cambia.
//   archivo  → nombre del archivo de esa página (si no está: la columna "nombre", o la primera).
//
// SEGURIDAD: lo que viene de la hoja son datos ajenos. Cada página rellena pasa por normalizePage (igual que un .json
// abierto) y el exportador escapa textos y valida enlaces y fotos: una celda con "javascript:…" se queda en "#".

import { t } from '../i18n/index.js';
import { normalizePage, walk } from './tree.js';
import { numeroWa } from './waflotante.js';
import { enlaceValido, srcValido } from './plan.js';
import { exportHTML } from '../export/exporter.js';

/** ¿Están disponibles las páginas en masa? Hoy, para todos (beta). El día que haya cuentas, solo las de agencia:
 *  se cambia AQUÍ y en ningún otro sitio. */
export const lotesDisponibles = () => true;

export const MAX_FILAS = 500; // tope por ZIP: más filas = un archivo enorme y el navegador sufre
const HUECO = /\{\{\s*([^{}]+?)\s*\}\}/g;
export const ESPECIALES = ['whatsapp', 'archivo'];

/** Lo que la página guarda de las páginas en masa, ya limpio (viene de un .json: puede traer cualquier cosa):
 *  { columnas: { col: { ejemplo: '…', limite: 30 } }, whatsapp: true|false }. */
export function lotesDe(page) {
  const l = page?.content?.lotes;
  const columnas = {};
  if (l && typeof l === 'object' && l.columnas && typeof l.columnas === 'object') {
    for (const [k, v] of Object.entries(l.columnas)) {
      const col = clave(k);
      if (!col || !v || typeof v !== 'object') continue;
      columnas[col] = { ejemplo: String(v.ejemplo ?? '').slice(0, 2000), limite: Number.isInteger(v.limite) && v.limite > 0 && v.limite <= 2000 ? v.limite : null };
    }
  }
  return { columnas, whatsapp: l?.whatsapp === true };
}

/** Nombre normalizado de un hueco o una columna: "Teléfono fijo" → "telefono_fijo". */
export const clave = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
  .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

/** Huecos de un texto: "Hola {{Nombre}} de {{ciudad}}" → ['nombre', 'ciudad']. */
export const huecosDeTexto = (s) => [...String(s ?? '').matchAll(HUECO)].map((m) => clave(m[1])).filter(Boolean);

/** Recorre todos los textos de un valor (objeto, lista o texto) y los cambia con fn. Devuelve una copia. */
function cambiarTextos(v, fn) {
  if (typeof v === 'string') return fn(v);
  if (Array.isArray(v)) return v.map((x) => cambiarTextos(x, fn));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, cambiarTextos(x, fn)]));
  return v;
}

/** Huecos que usa la plantilla, en orden de aparición y sin repetir: ['nombre', 'ciudad', 'foto']. */
export function camposDe(page) {
  const vistos = new Set();
  cambiarTextos(page, (s) => { huecosDeTexto(s).forEach((k) => vistos.add(k)); return s; });
  return [...vistos];
}

// ---- Las casillas de la plantilla («Qué cambia en cada página») ----

/** Todo lo que se puede rellenar en la página, en orden: título y descripción de la página, y por cada sección sus
 *  títulos, textos, botones (texto y enlace) y fotos (dirección y texto alternativo).
 *  y las fotos de fondo de secciones y cajas (un estilo: campo 'fondoImagen').
 *  Cada casilla: { id, campo, tipo, seccion, nombre, valor } — tipo: titulo | desc | h1 | h | texto | boton | enlace | foto | alt | fondo. */
export function casillasDe(page) {
  const lista = [];
  const pg = page.content ?? {};
  lista.push({ id: page.id, campo: 'title', tipo: 'titulo', seccion: t('masa.laPagina'), nombre: t('masa.tituloPestana'), valor: String(pg.title ?? '') });
  lista.push({ id: page.id, campo: 'description', tipo: 'desc', seccion: t('masa.laPagina'), nombre: t('masa.descripcion'), valor: String(pg.description ?? '') });
  for (const sec of page.children ?? []) {
    // "Tarjeta 2 › Título": el contenedor con nombre más cercano ayuda a saber cuál es cuál en las listas
    // hermanos con el mismo nombre ("Enlace", "Enlace", "Enlace"): se numeran para distinguirlos ("Enlace 2")
    const nombreDe = (n, hermanos) => {
      const iguales = hermanos.filter((h) => h.name === n.name);
      return iguales.length > 1 && !/\d$/.test(n.name) ? `${n.name} ${iguales.indexOf(n) + 1}` : n.name;
    };
    const recorrer = (n, grupo, hermanos) => {
      const propio = nombreDe(n, hermanos);
      const nombre = grupo ? `${grupo} › ${propio}` : propio;
      const c = n.content ?? {};
      const base = { id: n.id, seccion: sec.name, nombre };
      if (n.type === 'heading') lista.push({ ...base, campo: 'text', tipo: n.content.level === 1 ? 'h1' : 'h', valor: String(c.text ?? '') });
      else if (n.type === 'text' && !decorativo(c.text)) lista.push({ ...base, campo: 'text', tipo: 'texto', valor: String(c.text ?? '') });
      else if (n.type === 'button') {
        lista.push({ ...base, campo: 'text', tipo: 'boton', valor: String(c.text ?? '') });
        lista.push({ ...base, campo: 'href', tipo: 'enlace', valor: String(c.href ?? '') });
      } else if (n.type === 'image') {
        lista.push({ ...base, campo: 'src', tipo: 'foto', valor: String(c.src ?? '') });
        lista.push({ ...base, campo: 'alt', tipo: 'alt', valor: String(c.alt ?? '') });
      }
      if (n.type === 'container' && n.styles?.base?.fondoImagen) lista.push({ ...base, campo: 'fondoImagen', tipo: 'fondo', valor: String(n.styles.base.fondoImagen) });
      const sub = n.type === 'container' && (n.children ?? []).length ? propio : grupo;
      (n.children ?? []).forEach((h) => recorrer(h, sub, n.children));
    };
    if (sec.styles?.base?.fondoImagen) lista.push({ id: sec.id, seccion: sec.name, nombre: t('masa.fotoFondo'), campo: 'fondoImagen', tipo: 'fondo', valor: String(sec.styles.base.fondoImagen) });
    (sec.children ?? []).forEach((h) => recorrer(h, '', sec.children));
  }
  return lista;
}

/** Un texto sin letras ni números ("✦", "·", "—") es adorno: no se ofrece como casilla (salvo que ya lleve un hueco). */
const decorativo = (v) => !/[\p{L}\p{N}]/u.test(String(v ?? '')) && String(v ?? '').trim() !== '';

/** Busca el nodo de una casilla (la página o un nodo por id). */
function nodoDe(page, id) {
  let r = null;
  walk(page, (n) => { if (!r && n.id === id) r = n; });
  return r;
}

/** Valor actual de una casilla en una página (o undefined si ya no existe). */
export function leerCasilla(page, casilla) {
  const n = nodoDe(page, casilla.id);
  if (!n) return undefined;
  return String((casilla.campo === 'fondoImagen' ? n.styles?.base?.fondoImagen : n.content?.[casilla.campo]) ?? '');
}

/** Cambia el valor de una casilla (sobre una copia: se usa dentro de mutate). Devuelve false si el nodo ya no está. */
export function ponerCasilla(page, casilla, valor) {
  const n = nodoDe(page, casilla.id);
  if (!n) return false;
  if (casilla.campo === 'fondoImagen') { n.styles.base.fondoImagen = valor; return true; } // la foto de fondo es un estilo
  n.content = n.content ?? {};
  n.content[casilla.campo] = valor;
  return true;
}

/** Límite de caracteres de una casilla (null = sin límite: enlaces y fotos). Sale del texto de EJEMPLO de la plantilla:
 *  lo que cabía en ese sitio del diseño, con margen (un título enorme de 13 letras no admite 70). Así todas las páginas
 *  quedan como la plantilla. Sin ejemplo (hueco escrito a mano): valores holgados, los mismos que la guía de la IA. */
export function limiteDe(tipo, ejemplo = '') {
  const n = String(ejemplo ?? '').trim().length;
  const redondo = (x, paso) => Math.ceil(x / paso) * paso;
  if (tipo === 'enlace' || tipo === 'foto' || tipo === 'fondo') return null;
  if (tipo === 'titulo') return 60;
  if (tipo === 'desc') return 160;
  if (tipo === 'alt') return 120;
  if (!n) return { h1: 70, h: 45, boton: 24, texto: 200 }[tipo] ?? 200;
  if (tipo === 'h1' || tipo === 'h') return Math.min(tipo === 'h1' ? 70 : 60, Math.max(15, redondo(n * 1.6, 5)));
  if (tipo === 'boton') return Math.min(30, Math.max(14, n + 8));
  return Math.max(20, redondo(n * 1.5, 10));
}

/** Nombre de columna que se propone al convertir una casilla en hueco: «Título» → titulo; si ya existe, hero_titulo, … */
export function sugerirColumna(casilla, usadas) {
  const fija = { titulo: 'titulo_pagina', desc: 'descripcion', fondo: 'foto_fondo' }[casilla.tipo];
  if (fija && !usadas.includes(fija)) return fija;
  const ultimo = String(casilla.nombre).split('›').map((x) => x.trim()).filter(Boolean);
  const sufijo = { enlace: '_enlace', alt: '_alt' }[casilla.tipo] ?? '';
  const base = (clave(ultimo.at(-1)?.replace(/\s*\d+$/, '')) || 'campo') + sufijo;
  const conSeccion = clave(`${casilla.seccion}_${base}`);
  for (const c of [base, conSeccion]) if (!usadas.includes(c)) return c;
  let n = 2;
  while (usadas.includes(`${conSeccion}_${n}`)) n++;
  return `${conSeccion}_${n}`;
}

/** ¿La página tiene algún número de WhatsApp que pueda cambiar la columna whatsapp? */
export function usaWhatsapp(page) {
  let si = Boolean(page.content?.waFlotante);
  walk(page, (n) => {
    if (n.content?.reserva) si = true;
    if (typeof n.content?.href === 'string' && /wa\.me\/\d+/.test(n.content.href)) si = true;
  });
  return si;
}

/** Las columnas de la plantilla con su información, en orden:
 *  [{ col, tipo: texto|foto|enlace|whatsapp, limite (número o null), usos: ['Hero › Título'], ejemplo }].
 *  El ejemplo y el límite de cada columna, y si cambia el WhatsApp, salen de page.content.lotes (lotesDe). */
export function columnasDe(page) {
  const { columnas: meta, whatsapp: conWhatsapp } = lotesDe(page);
  const info = new Map();
  for (const c of casillasDe(page)) {
    const cols = huecosDeTexto(c.valor);
    if (!cols.length) continue;
    const fijo = c.valor.replace(HUECO, '').length; // lo que rodea al hueco también ocupa sitio
    for (const col of cols) {
      const m = meta[col] ?? {};
      const tipo = c.tipo === 'foto' || c.tipo === 'fondo' ? 'foto' : c.tipo === 'enlace' ? 'enlace' : 'texto';
      // la casilla que es SOLO el hueco usa el límite de su ejemplo (guardado al marcarla); un texto con huecos mezclados,
      // el general de su tipo menos lo fijo que lo rodea, repartido entre sus huecos
      const solo = cols.length === 1 && c.valor.replace(HUECO, '').trim() === '';
      const base = solo && typeof m.limite === 'number' ? m.limite : limiteDe(c.tipo, '');
      const lim = base == null ? null : Math.max(5, Math.floor((base - fijo) / cols.length));
      const x = info.get(col) ?? { col, tipo, limite: lim, usos: [], ejemplo: m.ejemplo ?? '' };
      if (x.tipo === 'texto' && tipo !== 'texto') x.tipo = tipo; // si una columna va en una foto o un enlace, manda eso
      if (lim != null) x.limite = x.limite == null ? lim : Math.min(x.limite, lim);
      x.usos.push(`${c.seccion} › ${c.nombre}`);
      info.set(col, x);
    }
  }
  const lista = [...info.values()];
  if (conWhatsapp && usaWhatsapp(page) && !info.has('whatsapp')) lista.push({ col: 'whatsapp', tipo: 'whatsapp', limite: null, usos: [t('masa.usoWhatsapp')], ejemplo: '' });
  return lista;
}

// ---- La hoja de datos ----

/** Lee un CSV (el que sale de Excel, Google Sheets o Numbers). Adivina el separador (coma, punto y coma o tabulador:
 *  el Excel en español usa ";"), entiende comillas ("Café, pan" y "" dentro) y saltos de línea dentro de comillas.
 *  Devuelve { columnas: ['nombre', …] (ya con clave()), titulos: ['Nombre', …] (como venían), filas: [{nombre: '…'}, …] }. */
export function leerCSV(texto) {
  const tx = String(texto ?? '').replace(/^﻿/, '');
  const primera = tx.split(/\r?\n/, 1)[0] ?? '';
  const sep = [';', '\t', ','].map((c) => [c, primera.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const celdas = [[]];
  let campo = '', comillas = false;
  for (let i = 0; i < tx.length; i++) {
    const c = tx[i];
    if (comillas) {
      if (c === '"' && tx[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') comillas = false; else campo += c;
    } else if (c === '"' && campo === '') comillas = true;
    else if (c === sep) { celdas.at(-1).push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && tx[i + 1] === '\n') i++;
      celdas.at(-1).push(campo); campo = ''; celdas.push([]);
    } else campo += c;
  }
  celdas.at(-1).push(campo);
  const filasCrudas = celdas.filter((f) => f.some((x) => x.trim() !== '')); // sin filas vacías
  if (!filasCrudas.length) return { columnas: [], titulos: [], filas: [] };
  const titulos = filasCrudas[0].map((x) => x.trim());
  const columnas = titulos.map(clave);
  const filas = filasCrudas.slice(1).map((f) => Object.fromEntries(columnas.map((k, i) => [k, (f[i] ?? '').trim()]).filter(([k]) => k)));
  return { columnas: columnas.filter(Boolean), titulos, filas };
}

/** Lo que pega alguien desde un chat de IA: quita los ``` y las frases de antes ("Aquí tienes la tabla:"), empezando
 *  en la primera línea que parece la fila de títulos (tiene al menos la mitad de las columnas esperadas). */
export function extraerCSV(texto, esperadas = []) {
  let tx = String(texto ?? '');
  const valla = /```[a-z]*\r?\n([\s\S]*?)```/i.exec(tx);
  if (valla) tx = valla[1];
  if (!esperadas.length) return tx.trim();
  const lineas = tx.split(/\r?\n/);
  const i = lineas.findIndex((l) => {
    const cols = l.split(/[;,\t]/).map(clave);
    return esperadas.filter((e) => cols.includes(e)).length >= Math.max(1, Math.ceil(esperadas.length / 2));
  });
  return (i > 0 ? lineas.slice(i) : lineas).join('\n').trim();
}

/** Escribe una hoja como CSV con punto y coma (lo que abre bien el Excel en español) y BOM (tildes bien en Excel). */
export function escribirCSV(columnas, filas) {
  const celda = (v) => { const s = String(v ?? ''); return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '﻿' + [columnas.join(';'), ...filas.map((f) => columnas.map((c) => celda(f[c])).join(';'))].join('\r\n') + '\r\n';
}

/** Problema de una celda según su columna, o null. tipo: vacia | larga | foto | enlace | whatsapp.
 *  Vacía es solo un aviso (en fotos y enlaces se queda lo de la plantilla); el resto rompe el diseño o se descarta. */
export function problemaCelda(info, valor) {
  const v = String(valor ?? '').trim();
  if (!v) return info.tipo === 'texto' ? { tipo: 'vacia' } : null;
  if (info.tipo === 'whatsapp') return numeroWa(v) ? null : { tipo: 'whatsapp' };
  if (info.tipo === 'foto') return srcValido(v) ? null : { tipo: 'foto' };
  if (info.tipo === 'enlace') return enlaceValido(v) ? null : { tipo: 'enlace' };
  if (info.limite != null && v.length > info.limite) return { tipo: 'larga', largo: v.length, limite: info.limite };
  return null;
}

/** Revisión completa ANTES de generar: celda a celda y en resumen.
 *  Devuelve { problemas: Map('fila:col' → problema), cuenta: {vacia, larga, foto, enlace, whatsapp}, faltan, sobran, filas, recortadas }. */
export function revisarHoja(columnas, hoja) {
  const problemas = new Map();
  const cuenta = { vacia: 0, larga: 0, foto: 0, enlace: 0, whatsapp: 0 };
  const cols = columnas.map((c) => c.col);
  const faltan = cols.filter((c) => !hoja.columnas.includes(c));
  const sobran = hoja.columnas.filter((c) => c && !cols.includes(c) && !ESPECIALES.includes(c));
  hoja.filas.slice(0, MAX_FILAS).forEach((f, i) => {
    for (const info of columnas) {
      if (faltan.includes(info.col)) continue;
      const p = problemaCelda(info, f[info.col]);
      if (p) { problemas.set(`${i}:${info.col}`, p); cuenta[p.tipo]++; }
    }
  });
  return { problemas, cuenta, faltan, sobran, filas: Math.min(hoja.filas.length, MAX_FILAS), recortadas: Math.max(0, hoja.filas.length - MAX_FILAS) };
}

/** Respaldo de las columnas de foto y enlace: si su celda viene vacía (o no vale) se usa lo que tenía la plantilla
 *  (una foto vacía sería un hueco roto en la página). Los textos vacíos se quedan vacíos (uno de otro negocio sería peor). */
export const respaldoDe = (columnas) => Object.fromEntries(columnas.filter((c) => (c.tipo === 'foto' || c.tipo === 'enlace') && c.ejemplo).map((c) => [c.col, c.ejemplo]));

/** La fila lista para rellenar: fotos, enlaces y WhatsApp que no valen se vacían (así entra el respaldo o el de la plantilla). */
export function filaLimpia(columnas, fila) {
  const out = { ...fila };
  for (const c of columnas) if (c.tipo !== 'texto' && out[c.col] && problemaCelda(c, out[c.col])) out[c.col] = '';
  return out;
}

/** La plantilla rellena con una fila (sin normalizar todavía). Huecos sin dato → respaldo o texto vacío. */
export function rellenar(page, fila, respaldo = {}) {
  const datos = Object.fromEntries(Object.entries(fila).map(([k, v]) => [clave(k), String(v ?? '').trim()]));
  const copia = cambiarTextos(page, (s) => s.replace(HUECO, (_, k) => datos[clave(k)] || respaldo[clave(k)] || ''));
  const wa = numeroWa(datos.whatsapp);
  if (wa) {
    walk(copia, (n) => {
      if (n.content?.reserva) n.content.reserva.numero = wa;
      if (typeof n.content?.href === 'string') n.content.href = n.content.href.replace(/(wa\.me\/)\d+/g, `$1${wa}`);
    });
    if (copia.content?.waFlotante) copia.content.waFlotante = wa;
  }
  return copia;
}

/** Nombre de archivo de cada fila ("Café Barva" → cafe-barva.html), sin repetir (cafe-barva-2.html). */
export function nombresDeArchivo(hoja) {
  const usados = new Set();
  const cols = ['archivo', 'nombre', hoja.columnas[0]]; // por fila: la primera de estas que tenga algo
  return hoja.filas.slice(0, MAX_FILAS).map((f, i) => {
    const dato = cols.map((c) => f[c]).find((v) => v && clave(v)) ?? '';
    const base = clave(dato).replace(/_/g, '-').slice(0, 60) || `pagina-${i + 1}`;
    let nombre = base, n = 2;
    while (usados.has(nombre)) nombre = `${base}-${n++}`;
    usados.add(nombre);
    return `${nombre}.html`;
  });
}

/** El HTML de UNA fila (lo que se ve en «Resultado» y lo que va al ZIP). columnas = columnasDe(…): con ellas se limpian
 *  las celdas que no valen y se usa el respaldo de fotos y enlaces. */
export const paginaDeFila = (page, fila, columnas = []) => exportHTML(normalizePage(rellenar(page, filaLimpia(columnas, fila), respaldoDe(columnas))));

/** Todas las páginas: [{ nombre: 'cafe-barva.html', html: '<!doctype…' }, …]. */
export function generarPaginas(page, hoja, columnas = []) {
  return nombresDeArchivo(hoja).map((nombre, i) => ({ nombre, html: paginaDeFila(page, hoja.filas[i], columnas) }));
}

// ---- Pedirle los datos a una IA de chat ----

/** Instrucción para pegar en ChatGPT, Claude o Gemini junto con la información de los negocios: devuelve el CSV con
 *  las columnas exactas, los límites de cada una y las reglas de la guía (sin inventar datos, textos concretos…). */
export function instruccionIA(columnas) {
  const cols = columnas.map((c) => c.col);
  const linea = (c) => {
    const donde = c.usos.slice(0, 2).join('; ') + (c.usos.length > 2 ? '…' : '');
    if (c.tipo === 'whatsapp') return `- ${c.col}: ${t('masa.iaWhatsapp')}`;
    if (c.tipo === 'foto') return `- ${c.col}: ${t('masa.iaFoto', { donde })}`;
    if (c.tipo === 'enlace') return `- ${c.col}: ${t('masa.iaEnlace', { donde })}`;
    const ej = String(c.ejemplo ?? '').replace(/\s+/g, ' ').trim();
    return `- ${c.col}: ${t('masa.iaTexto', { donde, max: c.limite })}${ej ? ` ${t('masa.iaEjemplo', { ejemplo: ej.length > 60 ? `${ej.slice(0, 58)}…` : ej })}` : ''}`;
  };
  return [t('masa.ia1'), '', t('masa.ia2'), cols.join(';'), '', t('masa.ia3'), ...columnas.map(linea), '', t('masa.ia4'), t('masa.ia5'), t('masa.ia6'), t('masa.ia7'), '', t('masa.ia8'), t('masa.ia9'), ''].join('\n');
}

// ---- ZIP (sin dependencias) ----
// Formato ZIP clásico: por cada archivo una cabecera local + sus datos, al final el directorio central.
// Comprime con el CompressionStream del navegador ("deflate-raw": Firefox 113+, Chrome 103+, Node 18+); si no existe,
// guarda sin comprimir (el ZIP es válido igual, solo pesa más).

const TABLA_CRC = (() => {
  const tb = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tb[n] = c >>> 0; }
  return tb;
})();
const crc32 = (bytes) => { let c = 0xffffffff; for (const b of bytes) c = TABLA_CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

async function desinflar(bytes) {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const flujo = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(flujo).arrayBuffer());
  } catch { return null; }
}

/** ZIP con archivos de texto: [{ nombre, html }] → Uint8Array. */
export async function crearZip(archivos) {
  const enc = new TextEncoder();
  const ahora = new Date();
  const hora = (ahora.getHours() << 11) | (ahora.getMinutes() << 5) | (ahora.getSeconds() >> 1);
  const fecha = ((ahora.getFullYear() - 1980) << 9) | ((ahora.getMonth() + 1) << 5) | ahora.getDate();
  const partes = [], central = [];
  let pos = 0;
  for (const a of archivos) {
    const nombre = enc.encode(a.nombre);
    const datos = enc.encode(a.html);
    const crc = crc32(datos);
    const comprimido = await desinflar(datos);
    const usar = comprimido && comprimido.length < datos.length ? comprimido : datos;
    const metodo = usar === datos ? 0 : 8;
    const cab = new DataView(new ArrayBuffer(30));
    cab.setUint32(0, 0x04034b50, true); cab.setUint16(4, 20, true); cab.setUint16(6, 0x0800, true); // 0x0800 = nombres en UTF-8
    cab.setUint16(8, metodo, true); cab.setUint16(10, hora, true); cab.setUint16(12, fecha, true);
    cab.setUint32(14, crc, true); cab.setUint32(18, usar.length, true); cab.setUint32(22, datos.length, true);
    cab.setUint16(26, nombre.length, true); cab.setUint16(28, 0, true);
    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true); dir.setUint16(4, 20, true); dir.setUint16(6, 20, true); dir.setUint16(8, 0x0800, true);
    dir.setUint16(10, metodo, true); dir.setUint16(12, hora, true); dir.setUint16(14, fecha, true);
    dir.setUint32(16, crc, true); dir.setUint32(20, usar.length, true); dir.setUint32(24, datos.length, true);
    dir.setUint16(28, nombre.length, true); dir.setUint32(42, pos, true);
    partes.push(new Uint8Array(cab.buffer), nombre, usar);
    central.push(new Uint8Array(dir.buffer), nombre);
    pos += 30 + nombre.length + usar.length;
  }
  const tamCentral = central.reduce((s, p) => s + p.length, 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, archivos.length, true); fin.setUint16(10, archivos.length, true);
  fin.setUint32(12, tamCentral, true); fin.setUint32(16, pos, true);
  const todo = [...partes, ...central, new Uint8Array(fin.buffer)];
  const salida = new Uint8Array(todo.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of todo) { salida.set(p, o); o += p.length; }
  return salida;
}
