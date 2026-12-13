// PÁGINAS EN MASA: la página del editor es la PLANTILLA y una hoja de datos trae una fila por página.
// Es la "combinación de correspondencia" de Word (o el «Bulk create» de Canva), pero para landings:
// 1 plantilla + 50 filas = 50 archivos .html en un ZIP. Lógica pura (sin DOM): la usan ui/masa.js y los tests en Node.
//
// COLUMNAS CONECTADAS: cada columna de la hoja está CONECTADA a uno o varios sitios de la página (una "casilla": el texto
// de un título, la dirección de una foto, el número de WhatsApp…). La página del editor NO se toca: no lleva marcas ni
// huecos, se sigue editando y exportando normal. Las conexiones se guardan en page.content.lotes (viajan en su .json; el
// exportador no las usa):  { columnas: [ { col: 'nombre', en: ['id-del-logo:text', 'id-pagina:title'] } ] }.
// Cada casilla se nombra «id:campo»; el WhatsApp de toda la página es la casilla especial 'whatsapp'.
//
// Al generar, cada celda con algo reemplaza el valor de sus casillas. CELDA VACÍA = lo que tiene la plantilla (se avisa:
// un texto de otro negocio puede colarse). El LÍMITE de caracteres de una columna sale del texto que tiene hoy la
// plantilla en ese sitio (lo que cabe en el diseño, con margen): así todas las páginas quedan como la plantilla.
// Columna especial sin conectar: archivo → nombre del archivo de esa página (si no hay: nombre, o la primera columna).
//
// SEGURIDAD: lo que viene de la hoja son datos ajenos. Cada página rellena pasa por normalizePage (igual que un .json
// abierto) y el exportador escapa textos y valida enlaces y fotos: una celda con "javascript:…" no sale.

import { t } from '../i18n/index.js';
import { nombreVisible } from '../i18n/nombres.js';
import { normalizePage, walk } from './tree.js';
import { numeroWa } from './waflotante.js';
import { enlaceValido, srcValido } from './plan.js';
import { exportHTML } from '../export/exporter.js';

/** ¿Están disponibles las páginas en masa? Hoy, para todos (beta). El día que haya cuentas, solo las de agencia:
 *  se cambia AQUÍ y en ningún otro sitio. */
export const lotesDisponibles = () => true;

export const MAX_FILAS = 500; // tope por ZIP: más filas = un archivo enorme y el navegador sufre

// LA WEB PÚBLICA ES UNA DEMO (m3nt41, 2026-12-06). El editor de webedithor.m3nt41.com se compila con `build:demo`:
// ahí Páginas en masa funciona de verdad, pero solo descarga las MAX_DEMO primeras páginas, y la cabecera lleva un
// enlace para pedir la versión completa. El dist/editor.html normal (doble clic) no tiene tope.
export const MAX_DEMO = 3;
export const CONTACTO_EMPRESAS = { correo: 'm3nt41.contacto@gmail.com', whatsapp: '50685914872' }; // los dio m3nt41 para la demo
export const esDemo = () => import.meta.env?.MODE === 'demo';
/** Cuántas páginas se pueden descargar (en total: ZIP y «Descargar esta»). */
export const topeDescarga = (demo = esDemo()) => (demo ? MAX_DEMO : MAX_FILAS);
/** Qué número de página es cada fila (0, 1, 2…; null si la fila no da página): para saber si entra en el tope. */
export const indicesDePagina = (nombres) => { let k = 0; return nombres.map((x) => (x ? k++ : null)); };
export const WA = 'whatsapp'; // la casilla especial: todos los números de WhatsApp de la página

/** Nombre normalizado de una columna: "Teléfono fijo" → "telefono_fijo". */
export const clave = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

// ---- Las casillas: todo lo que se puede cambiar en la página ----

/** Clave de una casilla: «id:campo» (o 'whatsapp'). */
export const claveCasilla = (c) => (c.tipo === 'whatsapp' ? WA : `${c.id}:${c.campo}`);

/** Grupo de una casilla (qué se escribe en la celda): texto | foto | enlace | whatsapp. */
export const grupoDe = (tipo) => (tipo === 'foto' || tipo === 'fondo' ? 'foto' : tipo === 'enlace' ? 'enlace' : tipo === 'whatsapp' ? 'whatsapp' : 'texto');

/** Todo lo que se puede rellenar en la página, en orden: título y descripción de la página, el WhatsApp (si lo usa) y,
 *  por cada sección, sus fotos de fondo, títulos, textos, botones (texto y destino) y fotos (dirección y texto alternativo).
 *  Cada casilla: { id, campo, tipo, seccion, nombre, valor, k } — tipo: titulo | desc | whatsapp | h1 | h | texto | boton |
 *  enlace | foto | alt | fondo; k = claveCasilla. */
export function casillasDe(page) {
  const lista = [];
  const pg = page.content ?? {};
  const pon = (c) => lista.push({ ...c, k: claveCasilla(c) });
  pon({ id: page.id, campo: 'title', tipo: 'titulo', seccion: t('masa.laPagina'), nombre: t('masa.tituloPestana'), valor: String(pg.title ?? '') });
  pon({ id: page.id, campo: 'description', tipo: 'desc', seccion: t('masa.laPagina'), nombre: t('masa.descripcion'), valor: String(pg.description ?? '') });
  const wa = numeroDe(page);
  if (wa != null) pon({ id: null, campo: WA, tipo: 'whatsapp', seccion: t('masa.laPagina'), nombre: t('masa.numeroWa'), valor: wa });
  for (const sec of page.children ?? []) {
    // hermanos con el mismo nombre ("Enlace", "Enlace", "Enlace"): se numeran para distinguirlos ("Enlace 2")
    const nombreDe = (n, hermanos) => {
      const iguales = hermanos.filter((h) => h.name === n.name);
      const visto = nombreVisible(n.name); // en el idioma del editor (la página guarda el de siempre)
      return iguales.length > 1 && !/\d$/.test(n.name) ? `${visto} ${iguales.indexOf(n) + 1}` : visto;
    };
    // "Tarjeta 2 › Título": el contenedor con nombre más cercano ayuda a saber cuál es cuál en las listas
    const recorrer = (n, grupo, hermanos) => {
      const propio = nombreDe(n, hermanos);
      const nombre = grupo ? `${grupo} › ${propio}` : propio;
      const c = n.content ?? {};
      const base = { id: n.id, seccion: nombreVisible(sec.name), nombre };
      if (n.type === 'container' && n.styles?.base?.fondoImagen) pon({ ...base, nombre: grupo ? `${nombre} › ${t('masa.fotoFondo')}` : `${propio} › ${t('masa.fotoFondo')}`, campo: 'fondoImagen', tipo: 'fondo', valor: String(n.styles.base.fondoImagen) });
      if (n.type === 'heading') pon({ ...base, campo: 'text', tipo: c.level === 1 ? 'h1' : 'h', valor: String(c.text ?? '') });
      else if (n.type === 'text' && !decorativo(c.text)) pon({ ...base, campo: 'text', tipo: 'texto', valor: String(c.text ?? '') });
      else if (n.type === 'button') {
        pon({ ...base, campo: 'text', tipo: 'boton', valor: String(c.text ?? '') });
        if (!/wa\.me\//.test(String(c.href ?? ''))) pon({ ...base, campo: 'href', tipo: 'enlace', valor: String(c.href ?? '') }); // el de WhatsApp va con el número
      } else if (n.type === 'image') {
        pon({ ...base, campo: 'src', tipo: 'foto', valor: String(c.src ?? '') });
        pon({ ...base, campo: 'alt', tipo: 'alt', valor: String(c.alt ?? '') });
      }
      const sub = n.type === 'container' && (n.children ?? []).length ? propio : grupo;
      (n.children ?? []).forEach((h) => recorrer(h, sub, n.children));
    };
    if (sec.styles?.base?.fondoImagen) pon({ id: sec.id, seccion: nombreVisible(sec.name), nombre: t('masa.fotoFondo'), campo: 'fondoImagen', tipo: 'fondo', valor: String(sec.styles.base.fondoImagen) });
    (sec.children ?? []).forEach((h) => recorrer(h, '', sec.children));
  }
  return lista;
}

/** Un texto sin letras ni números ("✦", "·", "—") es adorno: no se ofrece como casilla. */
const decorativo = (v) => !/[\p{L}\p{N}]/u.test(String(v ?? '')) && String(v ?? '').trim() !== '';

/** El número de WhatsApp de la página (botón flotante, reserva o un enlace wa.me), o null si no usa WhatsApp. */
export function numeroDe(page) {
  let n = page.content?.waFlotante ? String(page.content.waFlotante) : null;
  walk(page, (x) => {
    if (n) return;
    if (x.content?.reserva) n = String(x.content.reserva.numero ?? '');
    else if (typeof x.content?.href === 'string') { const m = /wa\.me\/(\d+)/.exec(x.content.href); if (m) n = m[1]; }
  });
  return n;
}
export const usaWhatsapp = (page) => numeroDe(page) != null;

/** Busca el nodo de una casilla (la página o un nodo por id). */
function nodoDe(page, id) {
  let r = null;
  walk(page, (n) => { if (!r && n.id === id) r = n; });
  return r;
}

/** Cambia el valor de una casilla en una página (sobre una copia). Devuelve false si el nodo ya no está. */
export function ponerCasilla(page, casilla, valor) {
  if (casilla.tipo === 'whatsapp') {
    const wa = numeroWa(valor);
    if (!wa) return false;
    walk(page, (n) => {
      if (n.content?.reserva) n.content.reserva.numero = wa;
      if (typeof n.content?.href === 'string') n.content.href = n.content.href.replace(/(wa\.me\/)\d+/g, `$1${wa}`);
    });
    if (page.content?.waFlotante) page.content.waFlotante = wa;
    return true;
  }
  const n = nodoDe(page, casilla.id);
  if (!n) return false;
  if (casilla.campo === 'fondoImagen') { n.styles.base.fondoImagen = valor; return true; } // la foto de fondo es un estilo
  n.content = n.content ?? {};
  n.content[casilla.campo] = valor;
  return true;
}

/** Límite de caracteres de una casilla (null = sin límite: enlaces, fotos, WhatsApp). Sale del texto que tiene la
 *  plantilla: lo que cabía en ese sitio del diseño, con margen (un título enorme de 13 letras no admite 70). */
export function limiteDe(tipo, ejemplo = '') {
  const n = String(ejemplo ?? '').trim().length;
  const redondo = (x, paso) => Math.ceil(x / paso) * paso;
  if (grupoDe(tipo) !== 'texto') return null;
  if (tipo === 'titulo') return 60;
  if (tipo === 'desc') return 160;
  if (tipo === 'alt') return 120;
  if (!n) return { h1: 70, h: 45, boton: 24, texto: 200 }[tipo] ?? 200;
  if (tipo === 'h1' || tipo === 'h') return Math.min(tipo === 'h1' ? 70 : 60, Math.max(15, redondo(n * 1.6, 5)));
  if (tipo === 'boton') return Math.min(30, Math.max(14, n + 8));
  return Math.max(20, redondo(n * 1.5, 10));
}

/** Nombre de columna que se propone para una casilla: «Título» → titulo; si ya existe, hero_titulo, hero_titulo_2… */
export function sugerirColumna(casilla, usadas = []) {
  const fija = { titulo: t('masa.colTituloPagina'), desc: t('masa.colDescripcion'), whatsapp: 'whatsapp', fondo: t('masa.colFoto') }[casilla.tipo];
  if (fija && !usadas.includes(fija)) return fija;
  const partes = String(casilla.nombre).split('›').map((x) => x.trim()).filter(Boolean);
  const sufijo = { enlace: '_enlace', alt: '_alt' }[casilla.tipo] ?? '';
  const base = (clave(partes.at(-1)?.replace(/\s*\d+$/, '')) || 'campo') + sufijo;
  const conSeccion = clave(`${casilla.seccion}_${base}`);
  for (const c of [base, conSeccion]) if (!usadas.includes(c) && c !== 'archivo') return c;
  let n = 2;
  while (usadas.includes(`${conSeccion}_${n}`)) n++;
  return `${conSeccion}_${n}`;
}

// ---- Las conexiones (page.content.lotes) ----

/** Las conexiones que guarda la página, ya limpias (viene de un .json: puede traer cualquier cosa):
 *  [{ col: 'nombre', en: ['id:text', …] }] — nombres únicos, nunca 'archivo'. */
export function lotesDe(page) {
  const l = page?.content?.lotes;
  const out = [];
  if (!l || !Array.isArray(l.columnas)) return out; // (el formato viejo del prototipo, con {{huecos}}, no se lee)
  for (const c of l.columnas.slice(0, 60)) {
    const col = clave(c?.col);
    if (!col || col === 'archivo' || out.some((x) => x.col === col)) continue;
    const en = Array.isArray(c.en) ? [...new Set(c.en.filter((k) => typeof k === 'string' && k.length <= 80))].slice(0, 30) : [];
    out.push({ col, en });
  }
  return out;
}

/** Las columnas con toda su información, en orden: primero las conectadas (las de la página) y detrás las de la hoja
 *  que no están conectadas (extras: lo que traía un CSV y no encajó, o 'archivo').
 *  [{ col, tipo: texto|foto|enlace|whatsapp|libre|archivo, conectada, casillas, limite, ejemplo, usos: ['Hero › Título'] }].
 *  Una casilla que ya no existe (se borró en el editor) se ignora; si no le queda ninguna, la columna queda sin conectar. */
export function columnasDe(page, extras = []) {
  const mapa = new Map(casillasDe(page).map((c) => [c.k, c]));
  const lista = lotesDe(page).map(({ col, en }) => {
    let casillas = en.map((k) => mapa.get(k)).filter(Boolean);
    const tipo = casillas.length ? grupoDe(casillas[0].tipo) : 'libre';
    casillas = casillas.filter((c) => grupoDe(c.tipo) === tipo); // una columna no mezcla textos con fotos
    const lims = casillas.map((c) => limiteDe(c.tipo, c.valor)).filter((x) => x != null);
    return {
      col, tipo, conectada: casillas.length > 0, casillas,
      limite: lims.length ? Math.min(...lims) : null,
      ejemplo: casillas[0]?.valor ?? '',
      usos: casillas.map((c) => (c.seccion === t('masa.laPagina') ? c.nombre : `${c.seccion} › ${c.nombre}`)),
    };
  });
  for (const e of extras) {
    const col = clave(e);
    if (!col || lista.some((c) => c.col === col)) continue;
    lista.push({ col, tipo: col === 'archivo' ? 'archivo' : 'libre', conectada: false, casillas: [], limite: null, ejemplo: '', usos: [] });
  }
  return lista;
}

/** Las columnas que se proponen la primera vez (lo que casi siempre cambia de un negocio a otro), ya conectadas:
 *  nombre (el logo o la marca), titulo (el título grande), subtitulo (el párrafo de debajo), foto (la de esa sección)
 *  y whatsapp. Solo las que la página tiene. Los nombres van en el idioma del editor (name, title… en inglés). */
export function columnasAuto(page) {
  const cs = casillasDe(page);
  const out = [];
  const pon = (col, c) => { if (c && !out.some((x) => x.en.includes(c.k))) out.push({ col, en: [c.k] }); };
  const ultimo = (c) => clave(String(c.nombre).split('›').at(-1));
  pon(t('masa.colNombre'), cs.find((c) => ['h', 'h1', 'texto'].includes(c.tipo) && /^(logo|marca|nombre|brand|name)/.test(ultimo(c))));
  const h1 = cs.find((c) => c.tipo === 'h1');
  if (h1) {
    pon(t('masa.colTitulo'), h1);
    const resto = cs.slice(cs.indexOf(h1) + 1).filter((c) => c.seccion === h1.seccion);
    pon(t('masa.colSubtitulo'), resto.find((c) => c.tipo === 'texto' && c.valor.trim().length >= 40));
    pon(t('masa.colFoto'), cs.find((c) => c.seccion === h1.seccion && (c.tipo === 'fondo' || c.tipo === 'foto')));
  }
  pon('whatsapp', cs.find((c) => c.tipo === 'whatsapp'));
  return out;
}

/** Sinónimos para emparejar las columnas de una hoja ajena con las de la plantilla (como el «Auto-match» de Canva). */
const SINONIMOS = [
  ['nombre', 'negocio', 'nombre_negocio', 'nombre_del_negocio', 'empresa', 'marca', 'logo', 'local', 'comercio', 'name', 'business', 'business_name', 'brand', 'company'],
  ['whatsapp', 'wa', 'whatsapp_numero', 'numero_whatsapp', 'telefono', 'tel', 'celular', 'movil', 'numero', 'phone', 'telephone', 'mobile', 'cell'],
  ['foto', 'imagen', 'foto_principal', 'imagen_principal', 'foto_fondo', 'portada', 'image', 'photo', 'picture', 'cover'],
  ['titulo', 'titular', 'title', 'headline', 'eslogan', 'slogan'],
  ['subtitulo', 'bajada', 'descripcion_corta', 'subtitle', 'subheadline', 'intro'],
  ['direccion', 'address', 'ubicacion', 'location'],
  ['horario', 'horarios', 'hours', 'schedule', 'opening_hours'],
];
const grupoSinonimo = (k) => SINONIMOS.find((g) => g.includes(k));

/** Empareja las columnas de una hoja (CSV subido o pegado) con las de la plantilla. Devuelve
 *  { mapa: { 'Nombre del negocio' (clave) → 'nombre' }, nuevas: [{ col, en }] (columnas que se conectan solas porque
 *  su nombre es el de un sitio de la página: "horario" ↔ la casilla «Horario»), sueltas: ['notas'] (sin conectar) }. */
export function emparejar(titulos, page) {
  const conectadas = lotesDe(page);
  const cs = casillasDe(page);
  const usadas = new Set(conectadas.flatMap((c) => c.en));
  const tomadas = new Set();
  const cabeceras = new Set(titulos.map(clave).filter(Boolean));
  const mapa = {}, nuevas = [], sueltas = [];
  for (const h of cabeceras) {
    const libre = (col) => col && !tomadas.has(col);
    let col = conectadas.find((c) => c.col === h)?.col;
    if (!libre(col)) {
      const g = grupoSinonimo(h);
      col = g && conectadas.find((c) => libre(c.col) && !cabeceras.has(c.col) && g.includes(c.col))?.col;
    }
    if (!libre(col) && !conectadas.some((c) => c.col === h) && h !== 'archivo') {
      // ¿un sitio de la página con ese nombre (y libre)? → columna nueva conectada
      const g = grupoSinonimo(h);
      const candidatas = cs.filter((c) => !usadas.has(c.k) && c.tipo !== 'alt' && c.tipo !== 'enlace'
        && (clave(String(c.nombre).split('›').at(-1).replace(/\s*\d+$/, '')) === h || (g?.[0] === 'whatsapp' && c.tipo === 'whatsapp')));
      if (candidatas.length === 1) { nuevas.push({ col: h, en: [candidatas[0].k] }); usadas.add(candidatas[0].k); col = h; }
    }
    if (libre(col)) { mapa[h] = col; tomadas.add(col); } else { mapa[h] = h; sueltas.push(h); }
  }
  return { mapa, nuevas, sueltas };
}

// ---- La hoja de datos ----

/** Lee un CSV (el que sale de Excel, Google Sheets o Numbers). Adivina el separador (coma, punto y coma o tabulador:
 *  el Excel en español usa ";"), entiende comillas ("Café, pan" y "" dentro) y saltos de línea dentro de comillas.
 *  Devuelve { columnas: ['nombre', …] (ya con clave()), titulos: ['Nombre', …] (como venían), filas: [{nombre: '…'}, …] }. */
export function leerCSV(texto) {
  const celdas = celdasDe(texto);
  if (!celdas.length) return { columnas: [], titulos: [], filas: [] };
  const titulos = celdas[0].map((x) => x.trim());
  const claves = titulos.map(clave);
  const ocupadas = new Set(claves);
  const usadas = new Set();
  const columnas = claves.map((k) => {
    if (!k || !usadas.has(k)) { usadas.add(k); return k; }
    let i = 2;
    while (ocupadas.has(`${k}_${i}`)) i++;
    const unica = `${k}_${i}`;
    ocupadas.add(unica);
    return unica;
  });
  const filas = celdas.slice(1).map((f) => Object.fromEntries(columnas.map((k, i) => [k, (f[i] ?? '').trim()]).filter(([k]) => k)));
  return { columnas: columnas.filter(Boolean), titulos, filas };
}

/** Cuenta separadores en el primer registro, fuera de comillas. */
function separadorDe(texto) {
  const conteo = { '\t': 0, ';': 0, ',': 0 };
  let comillas = false;
  for (const c of texto) {
    if (c === '"') comillas = !comillas; // las comillas dobles seguidas se compensan
    if (comillas) continue;
    if (c === '\r' || c === '\n') break;
    if (c in conteo) conteo[c]++;
  }
  return Object.keys(conteo).sort((a, b) => conteo[b] - conteo[a])[0];
}

/** Las celdas de un texto separado (CSV o lo que se copia de una hoja de cálculo: tabuladores), sin filas vacías.
 *  Sin separador dado, se adivina por la primera línea (el que más aparece). */
export function celdasDe(texto, separador = null) {
  const tx = String(texto ?? '').replace(/^\uFEFF/, '');
  const sep = separador ?? separadorDe(tx);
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
  return celdas.filter((f) => f.some((x) => x.trim() !== ''));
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
    const cols = (celdasDe(l)[0] ?? []).map(clave);
    return esperadas.filter((e) => cols.includes(e)).length >= Math.max(1, Math.ceil(esperadas.length / 2));
  });
  return (i > 0 ? lineas.slice(i) : lineas).join('\n').trim();
}

/** Escribe una hoja como CSV con punto y coma (lo que abre bien el Excel en español) y BOM (tildes bien en Excel). */
export function escribirCSV(columnas, filas) {
  const celda = (v) => { const s = String(v ?? ''); return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '\uFEFF' + [columnas.join(';'), ...filas.map((f) => columnas.map((c) => celda(f[c])).join(';'))].join('\r\n') + '\r\n';
}

/** ¿Una fila no tiene nada en ninguna columna? (no cuenta como página) */
export const filaVacia = (columnas, fila) => !columnas.some((c) => String(fila?.[c.col] ?? '').trim());

/** Problema de una celda según su columna, o null. tipo: vacia | larga | foto | enlace | whatsapp.
 *  vacia es un AVISO (sale lo de la plantilla); el resto, un problema (rompe el diseño o se descarta).
 *  Las columnas sin conectar no se revisan: no cambian nada. */
export function problemaCelda(info, valor) {
  if (!info?.conectada) return null;
  const v = String(valor ?? '').trim();
  if (!v) return { tipo: 'vacia', ejemplo: info.ejemplo };
  if (info.tipo === 'whatsapp') return numeroWa(v) ? null : { tipo: 'whatsapp' };
  if (info.tipo === 'foto') return srcValido(v) ? null : { tipo: 'foto' };
  if (info.tipo === 'enlace') return enlaceValido(v) ? null : { tipo: 'enlace' };
  if (info.limite != null && v.length > info.limite) return { tipo: 'larga', largo: v.length, limite: info.limite };
  return null;
}

/** Revisión de toda la hoja. Las filas vacías no cuentan (no son páginas).
 *  Devuelve { problemas: Map('fila:col' → problema), estado: ['bien'|'aviso'|'mal'|null por fila], paginas, malas, avisos, recortadas }. */
export function revisarHoja(columnas, filas) {
  const problemas = new Map();
  const estado = [];
  let paginas = 0, malas = 0, avisos = 0;
  filas.forEach((f, i) => {
    if (filaVacia(columnas, f) || paginas >= MAX_FILAS) { estado.push(null); return; }
    paginas++;
    let e = 'bien';
    for (const info of columnas) {
      const p = problemaCelda(info, f[info.col]);
      if (!p) continue;
      problemas.set(`${i}:${info.col}`, p);
      if (p.tipo === 'vacia') { if (e === 'bien') e = 'aviso'; } else e = 'mal';
    }
    if (e === 'mal') malas++; else if (e === 'aviso') avisos++;
    estado.push(e);
  });
  const llenas = filas.filter((f) => !filaVacia(columnas, f)).length;
  return { problemas, estado, paginas, malas, avisos, recortadas: Math.max(0, llenas - MAX_FILAS) };
}

/** La fila lista para rellenar: lo que no vale (foto, enlace o WhatsApp malos) se vacía, así queda lo de la plantilla. */
export function filaLimpia(columnas, fila) {
  const out = { ...fila };
  for (const c of columnas) if (c.conectada && c.tipo !== 'texto' && String(out[c.col] ?? '').trim() && problemaCelda(c, out[c.col])) out[c.col] = '';
  return out;
}

/** La plantilla rellena con una fila (una copia, sin normalizar todavía). Celda vacía = se queda lo de la plantilla. */
export function rellenar(page, columnas, fila) {
  const copia = JSON.parse(JSON.stringify(page));
  delete copia.content?.lotes; // las conexiones no viajan a las páginas generadas
  for (const c of columnas) {
    const v = String(fila?.[c.col] ?? '').trim();
    if (!c.conectada || !v) continue;
    for (const cas of c.casillas) ponerCasilla(copia, cas, v);
  }
  return copia;
}

/** Nombre de archivo de cada fila, con su número de la hoja delante para saber cuál es cuál
 *  (fila 2 "Café Barva" → 02-cafe-barva.html; los números no se repiten, así que los nombres tampoco).
 *  Las filas vacías dan null (no son páginas). */
export function nombresDeArchivo(columnas, filas) {
  // por fila: «archivo», si no «nombre», si no la primera columna de texto que tenga algo
  const orden = ['archivo', 'nombre', 'name', ...columnas.filter((c) => c.conectada && c.tipo === 'texto').map((c) => c.col)];
  const cifras = Math.max(2, String(Math.min(filas.length, MAX_FILAS)).length); // 01, 02… (o 001 si hay 100 o más): se ordenan bien en la carpeta
  let n = 0;
  return filas.map((f, i) => {
    if (filaVacia(columnas, f) || n >= MAX_FILAS) return null;
    n++;
    const dato = orden.map((c) => f[c]).find((v) => v && clave(v)) ?? '';
    const base = clave(dato).replace(/_/g, '-').slice(0, 60) || 'pagina';
    return `${String(i + 1).padStart(cifras, '0')}-${base}.html`;
  });
}

/** El HTML de UNA fila (la vista previa y lo que va al ZIP). */
export const paginaDeFila = (page, columnas, fila) => exportHTML(normalizePage(rellenar(page, columnas, filaLimpia(columnas, fila))));

/** Todas las páginas: [{ nombre: 'cafe-barva.html', html: '<!doctype…' }, …] (sin las filas vacías). */
export function generarPaginas(page, columnas, filas, tope = MAX_FILAS) {
  const paginas = [];
  for (const [i, nombre] of nombresDeArchivo(columnas, filas).entries()) {
    if (paginas.length >= tope) break;
    if (nombre) paginas.push({ nombre, html: paginaDeFila(page, columnas, filas[i]) });
  }
  return paginas;
}

// ---- Pedirle los datos a una IA de chat ----

/** Instrucción para pegar en ChatGPT, Claude o Gemini junto con la información de los negocios: devuelve el CSV con
 *  las columnas exactas (solo las conectadas), los límites de cada una y las reglas (sin inventar datos…). */
export function instruccionIA(columnas) {
  const cols = columnas.filter((c) => c.conectada);
  const linea = (c) => {
    const donde = c.usos.slice(0, 2).join('; ') + (c.usos.length > 2 ? '…' : '');
    if (c.tipo === 'whatsapp') return `- ${c.col}: ${t('masa.iaWhatsapp')}`;
    if (c.tipo === 'foto') return `- ${c.col}: ${t('masa.iaFoto', { donde })}`;
    if (c.tipo === 'enlace') return `- ${c.col}: ${t('masa.iaEnlace', { donde })}`;
    const ej = String(c.ejemplo ?? '').replace(/\s+/g, ' ').trim();
    return `- ${c.col}: ${t('masa.iaTexto', { donde, max: c.limite })}${ej ? ` ${t('masa.iaEjemplo', { ejemplo: ej.length > 60 ? `${ej.slice(0, 58)}…` : ej })}` : ''}`;
  };
  return [t('masa.ia1'), '', t('masa.ia2'), cols.map((c) => c.col).join(';'), '', t('masa.ia3'), ...cols.map(linea), '', t('masa.ia4'), t('masa.ia5'), t('masa.ia6'), t('masa.ia7'), '', t('masa.ia8'), t('masa.ia9'), ''].join('\n');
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
