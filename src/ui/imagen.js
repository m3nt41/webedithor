// Subir imágenes: se redimensionan (máx. 1920 px de ancho) y se comprimen antes de guardarlas como data URL,
// para no reventar localStorage.
// - Fondos (reducirImagen): siempre JPEG ~0.8 sobre blanco (SVG tal cual).
// - Nodo Imagen (prepararImagen): conserva transparencia y animaciones (ver la función).
import { t } from '../i18n/index.js';


export const FONDO_MAX_ANCHO = 1920;
export const FONDO_CALIDAD = 0.8;
export const IMAGEN_CALIDAD = 0.85;
// Peso del data URL ya listo (en caracteres, que es lo que ocupa en localStorage: caben unos 5 millones en total)
export const IMAGEN_AVISO = 1_000_000;  // a partir de aquí se avisa
export const IMAGEN_MAXIMO = 3_500_000; // a partir de aquí se rechaza

const leer = (file) => new Promise((ok, mal) => {
  const r = new FileReader();
  r.onload = () => ok(r.result);
  r.onerror = () => mal(r.error ?? new Error(t('imagen.noLeer')));
  r.readAsDataURL(file);
});

/** data URL -> Promise<imagen cargada>. Lanza Error si el navegador no la puede abrir. */
const abrir = (url) => new Promise((ok, mal) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => mal(new Error(t('imagen.noAbrir')));
  img.src = url;
});

/** Dibuja la imagen reducida a `maxAncho` y la devuelve como data URL. `relleno` = color de fondo (null = transparente). */
function redibujar(img, maxAncho, tipo, calidad, relleno = null) {
  const esc = Math.min(1, maxAncho / img.naturalWidth);
  const w = Math.max(1, Math.round(img.naturalWidth * esc)), h = Math.max(1, Math.round(img.naturalHeight * esc));
  const lienzo = document.createElement('canvas');
  lienzo.width = w; lienzo.height = h;
  const ctx = lienzo.getContext('2d');
  if (relleno) { ctx.fillStyle = relleno; ctx.fillRect(0, 0, w, h); }
  ctx.drawImage(img, 0, 0, w, h);
  return lienzo.toDataURL(tipo, calidad);
}

/** IMAGEN DE FONDO. File -> Promise<data URL>. SVG se deja tal cual (ya es liviano y vectorial). Lanza Error si no es una imagen válida. */
export async function reducirImagen(file, maxAncho = FONDO_MAX_ANCHO, calidad = FONDO_CALIDAD) {
  if (!file.type.startsWith('image/')) throw new Error(t('imagen.noImagen'));
  const original = await leer(file);
  if (file.type === 'image/svg+xml') return original;
  const img = await abrir(original);
  return redibujar(img, maxAncho, 'image/jpeg', calidad, '#fff'); // JPEG no tiene transparencia
}

/** ¿Los bytes son de una imagen que NO se puede pasar por canvas sin congelarla? (GIF, y WebP / PNG / AVIF animados).
 *  Lógica pura (recibe un Uint8Array). Se mira el contenido, no la extensión. */
export function esAnimada(b) {
  const texto = (i, n = 4) => String.fromCharCode(...b.subarray(i, i + n));
  const numero = (i) => b[i] * 0x1000000 + ((b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]); // 4 bytes, big endian
  if (texto(0) === 'GIF8') return true; // un GIF quieto también se deja tal cual (no gana nada y puede tener transparencia)
  if (texto(0) === 'RIFF' && texto(8) === 'WEBP') return texto(12) === 'VP8X' && (b[20] & 0x02) !== 0;
  if (texto(1, 3) === 'PNG') { // APNG: tiene un bloque acTL antes del primer IDAT
    for (let i = 8; i + 8 <= b.length; i += 12 + numero(i)) {
      const tipo = texto(i + 4);
      if (tipo === 'acTL') return true;
      if (tipo === 'IDAT') return false;
    }
    return false;
  }
  if (texto(4) === 'ftyp') { // AVIF animado: marca 'avis' en la primera caja
    for (let i = 8; i + 4 <= Math.min(b.length, numero(0)); i += 4) if (texto(i) === 'avis') return true;
  }
  return false;
}

/** Texto con los MB de un data URL (para los mensajes). */
export const pesoMB = (url) => (url.length / 1_000_000).toFixed(1);

/** ELEMENTO IMAGEN. File -> Promise<data URL>.
 *  - SVG, GIF y WebP/PNG/AVIF animados: tal cual.
 *  - JPG: máx. 1920 px de ancho, JPEG.
 *  - El resto (PNG, WebP quietos…): máx. 1920 px, WebP SIN pintar fondo (conserva la transparencia). Si el navegador
 *    no sabe generar WebP, canvas devuelve PNG, que también la conserva.
 *  - Si no hacía falta achicarla y el resultado pesa más, se queda el original.
 *  Lanza Error si no es una imagen válida o si aun así pesa más de IMAGEN_MAXIMO. */
export async function prepararImagen(file, maxAncho = FONDO_MAX_ANCHO) {
  if (!file.type.startsWith('image/')) throw new Error(t('imagen.noImagen'));
  const original = await leer(file);
  let url = original;
  if (file.type !== 'image/svg+xml') {
    const img = await abrir(original); // también para las que se quedan tal cual: así un archivo roto se rechaza
    if (!esAnimada(new Uint8Array(await file.arrayBuffer()))) {
      const nueva = file.type === 'image/jpeg'
        ? redibujar(img, maxAncho, 'image/jpeg', FONDO_CALIDAD)
        : redibujar(img, maxAncho, 'image/webp', IMAGEN_CALIDAD);
      if (!nueva.startsWith('data:image/')) throw new Error(t('imagen.noAbrir')); // canvas demasiado grande: devuelve "data:,"
      if (img.naturalWidth > maxAncho || nueva.length < original.length) url = nueva;
    }
  }
  if (url.length > IMAGEN_MAXIMO) throw new Error(t('imagen.muyPesada', { mb: pesoMB(url), max: pesoMB({ length: IMAGEN_MAXIMO }) }));
  return url;
}
