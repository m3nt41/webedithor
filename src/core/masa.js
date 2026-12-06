// PÁGINAS EN MASA: una página hecha en el editor sirve de PLANTILLA y una hoja de datos (CSV) trae una fila por página.
// Es la "combinación de correspondencia" de Word, pero para landings: 1 plantilla + 50 filas = 50 archivos .html en un ZIP.
// Lógica pura (sin DOM): la usan ui/masa.js (el diálogo) y los tests en Node.
//
// Cómo se marca la plantilla: en cualquier texto, enlace o foto se escribe un hueco entre llaves dobles:
//   {{nombre}}  {{ciudad}}  {{foto}}  https://maps.google.com/?q={{direccion}}
// Mayúsculas, tildes y espacios no importan: {{ Teléfono }} y la columna "telefono" son lo mismo (ver clave()).
//
// Columnas especiales de la hoja (no hace falta escribirlas como hueco):
//   whatsapp  → cambia TODOS los números de WhatsApp de la página (reserva, botón flotante y enlaces wa.me/…).
//               Esos campos solo aceptan dígitos, así que no pueden llevar {{…}}: la plantilla guarda un número de
//               ejemplo y la hoja lo sustituye.
//   archivo   → nombre del archivo de esa página (si no está: la columna "nombre", o la primera).
//
// Seguridad: lo que viene de la hoja son datos ajenos. Cada página rellena pasa por normalizePage (igual que un .json
// abierto) y el exportador escapa textos y valida enlaces y fotos: una celda con "javascript:…" se queda en "#".

import { normalizePage } from './tree.js';
import { numeroWa } from './waflotante.js';
import { exportHTML } from '../export/exporter.js';

export const MAX_FILAS = 500; // tope por ZIP: más filas = un archivo enorme y el navegador sufre
const HUECO = /\{\{\s*([^{}]+?)\s*\}\}/g;
const ESPECIALES = ['whatsapp', 'archivo'];

/** Nombre normalizado de un hueco o una columna: "Teléfono fijo" → "telefono_fijo". */
export const clave = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
  .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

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
  cambiarTextos(page, (s) => { for (const m of s.matchAll(HUECO)) { const k = clave(m[1]); if (k) vistos.add(k); } return s; });
  return [...vistos];
}

/** Lee un CSV (el que sale de Excel, Google Sheets o Numbers). Adivina el separador (coma, punto y coma o tabulador:
 *  el Excel en español usa ";"), entiende comillas ("Café, pan" y "" dentro) y saltos de línea dentro de comillas.
 *  Devuelve { columnas: ['nombre', …] (ya con clave()), titulos: ['Nombre', …] (como venían), filas: [{nombre: '…'}, …] }. */
export function leerCSV(texto) {
  const t = String(texto ?? '').replace(/^﻿/, '');
  const primera = t.split(/\r?\n/, 1)[0] ?? '';
  const sep = [';', '\t', ','].map((c) => [c, primera.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const celdas = [[]];
  let campo = '', comillas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comillas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') comillas = false; else campo += c;
    } else if (c === '"' && campo === '') comillas = true;
    else if (c === sep) { celdas.at(-1).push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      celdas.at(-1).push(campo); campo = ''; celdas.push([]);
    } else campo += c;
  }
  celdas.at(-1).push(campo);
  const filasCrudas = celdas.filter((f) => f.some((x) => x.trim() !== '')); // sin filas vacías
  if (!filasCrudas.length) return { columnas: [], titulos: [], filas: [] };
  const titulos = filasCrudas[0].map((x) => x.trim());
  const columnas = titulos.map(clave);
  const filas = filasCrudas.slice(1).map((f) => Object.fromEntries(columnas.map((k, i) => [k, (f[i] ?? '').trim()]).filter(([k]) => k)));
  return { columnas, titulos, filas };
}

/** Hoja de ejemplo para descargar: una columna por hueco (+ whatsapp) y una fila vacía para rellenar. */
export function hojaEjemplo(page) {
  const cols = [...camposDe(page), 'whatsapp'];
  return `${cols.join(';')}\r\n${cols.map(() => '').join(';')}\r\n`;
}

/** Qué encaja y qué no entre la plantilla y la hoja, para avisar ANTES de generar nada.
 *  faltan = huecos sin columna (saldrían vacíos) · sobran = columnas que la plantilla no usa · vacias = celdas vacías de huecos usados. */
export function revisar(page, hoja) {
  const campos = camposDe(page);
  const faltan = campos.filter((c) => !hoja.columnas.includes(c));
  const sobran = hoja.columnas.filter((c) => c && !campos.includes(c) && !ESPECIALES.includes(c));
  let vacias = 0;
  for (const f of hoja.filas) for (const c of campos) if (!faltan.includes(c) && !f[c]) vacias++;
  const waMalos = hoja.columnas.includes('whatsapp') ? hoja.filas.filter((f) => f.whatsapp && !numeroWa(f.whatsapp)).length : 0;
  return { campos, faltan, sobran, vacias, waMalos, filas: Math.min(hoja.filas.length, MAX_FILAS), recortadas: Math.max(0, hoja.filas.length - MAX_FILAS) };
}

/** La plantilla rellena con una fila (sin normalizar todavía). Huecos sin dato → texto vacío. */
export function rellenar(page, fila) {
  const datos = Object.fromEntries(Object.entries(fila).map(([k, v]) => [clave(k), String(v ?? '')]));
  const copia = cambiarTextos(page, (s) => s.replace(HUECO, (_, k) => datos[clave(k)] ?? ''));
  const wa = numeroWa(datos.whatsapp);
  if (wa) {
    const cambiar = (n) => {
      if (n.content?.reserva) n.content.reserva.numero = wa;
      for (const k of ['href', 'link']) if (typeof n.content?.[k] === 'string') n.content[k] = n.content[k].replace(/(wa\.me\/)\d+/g, `$1${wa}`);
      (n.children ?? []).forEach(cambiar);
    };
    cambiar(copia);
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

/** Todas las páginas: [{ nombre: 'cafe-barva.html', html: '<!doctype…' }, …]. */
export function generarPaginas(page, hoja) {
  const nombres = nombresDeArchivo(hoja);
  return nombres.map((nombre, i) => ({ nombre, html: exportHTML(normalizePage(rellenar(page, hoja.filas[i]))) }));
}

// ---- ZIP (sin dependencias) ----
// Formato ZIP clásico: por cada archivo una cabecera local + sus datos, al final el directorio central.
// Comprime con el CompressionStream del navegador ("deflate-raw": Firefox 113+, Chrome 103+, Node 18+); si no existe,
// guarda sin comprimir (el ZIP es válido igual, solo pesa más).

const TABLA_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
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
