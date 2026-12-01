// Genera la landing de muestra CANDELA (marca ficticia de salsas picantes): docs/landing-candela.json (se abre en el editor con
// Archivo > Abrir) y docs/landing-candela.html (el mismo export que daría el editor). Todo se edita a mano en el editor.
// Uso: node tools/gen-landing-candela.mjs
import { writeFileSync } from 'node:fs';
import { createNode, createPage, normalizePage } from '../src/core/tree.js';
import { exportHTML } from '../src/export/exporter.js';

// ---- Colores y letra (todo sale de aquí) ----
const C = { rojo: '#e0201b', brasa: '#a80f1d', rosa: '#ff9eb8', rosa2: '#ff8fae', mostaza: '#ffc21a', naranja: '#ff7a1a', lima: '#b9d532', guindo: '#3b0a12', hueso: '#fff3dc' };
const CARTEL = 'Impact, Haettenschweiler, "Franklin Gothic Bold", "sans-serif-condensed", "Arial Narrow", sans-serif';
const CUERPO = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

// ---- Atajos ----
const n = (type, name, styles = {}, { content = {}, mobile = {}, anim = null, hijos = [] } = {}) =>
  Object.assign(createNode(type, { name, content, styles, mobile, children: hijos }), { animation: anim });
const caja = (name, styles, hijos, extra = {}) => n('container', name, styles, { hijos, ...extra });
const cartel = (text, size, extra = {}, { level = 2, mobile = {}, anim = null, name = 'Título' } = {}) =>
  n('heading', name, { margin: '0', fontFamily: CARTEL, fontWeight: '400', fontSize: size, lineHeight: '0.95', letterSpacing: '0.005em', textTransform: 'uppercase', ...extra }, { content: { text, level }, mobile, anim });
const parrafo = (text, extra = {}, { mobile = {}, anim = null, name = 'Texto' } = {}) =>
  n('text', name, { margin: '0', fontSize: '19px', lineHeight: '1.55', ...extra }, { content: { text }, mobile, anim });
const boton = (text, href, bg, fg, anim, extra = {}) =>
  n('button', 'Botón', { display: 'inline-block', width: 'fit-content', padding: '18px 32px', fontSize: '18px', fontWeight: '700', textDecoration: 'none', background: bg, color: fg, border: `3px solid ${C.guindo}`, borderRadius: '999px', ...extra }, { content: { text, href }, anim });
const imagen = (src, alt, styles, extra = {}) => n('image', extra.name ?? alt ?? 'Imagen', { width: '100%', ...styles }, { content: { src, alt }, ...extra });

// ---- Animaciones que se repiten ----
const foco = (color = C.guindo) => ({ effect: 'ring', duration: 0.2, ease: 'suave', color });
const PRESIONA = { effect: 'shrink', duration: 0.12, ease: 'suave' };
const sube = (delay = 0) => ({ effect: 'up', trigger: 'scroll', duration: 0.8, delay, ease: 'suave', distance: 40 });
const cargar = (effect, delay, distance = 40) => ({ effect, trigger: 'load', duration: 0.9, delay, ease: 'suave', distance });
const suelta = (rebote = 'medio', resbala = 'medio', movil = 'si') => ({ effect: 'libre', rebote, resbala, limite: 'seccion', movil });

// ---- Dibujos (SVG planos, con el mismo trazo grueso) ----
const svg = (w, h, dentro) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${dentro}</svg>`)}`;
const T = `stroke="${C.guindo}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"`;
const llama = (x, y, e, c = C.rojo) => `<path transform="translate(${x} ${y}) scale(${e})" d="M0 -60C8 -30 40 -14 40 24A40 40 0 0 1 -40 24C-40 4 -28 -8 -22 -24C-14 -14 -10 -8 -6 -2C-10 -24 -8 -44 0 -60Z" fill="${c}"/>`;
const botella = (salsa, sombra, nombre, giro = 0) => svg(320, 700, `<g transform="rotate(${giro} 160 350)">
<path d="M128 108h64v92c0 34 50 62 50 128v302a42 42 0 0 1-42 42h-80a42 42 0 0 1-42-42V328c0-66 50-94 50-128z" fill="${salsa}" ${T}/>
<path d="M206 250c22 24 32 44 32 80v300a38 38 0 0 1-38 38h-22c18-10 26-30 26-60V330c0-34-6-56-20-82z" fill="${sombra}"/>
<path d="M104 340v130" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="13" stroke-linecap="round"/>
<path d="M128 108h64v92c0 34 50 62 50 128v302a42 42 0 0 1-42 42h-80a42 42 0 0 1-42-42V328c0-66 50-94 50-128z" fill="none" ${T}/>
<rect x="118" y="32" width="84" height="84" rx="14" fill="${C.guindo}" ${T}/><path d="M140 52v44M160 52v44M180 52v44" stroke="${C.hueso}" stroke-opacity=".35" stroke-width="5"/>
<rect x="78" y="410" width="164" height="190" fill="${C.hueso}" ${T}/>
<text x="160" y="466" text-anchor="middle" font-family="Impact, Haettenschweiler, sans-serif" font-size="42" fill="${C.guindo}" textLength="136" lengthAdjust="spacingAndGlyphs">CANDELA</text>
${llama(160, 524, 0.72, salsa)}<rect x="90" y="566" width="140" height="26" fill="${C.guindo}"/><text x="160" y="586" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-weight="700" font-size="18" fill="${C.hueso}" letter-spacing="2">${nombre}</text></g>`);
const chile = (color, brillo, giro = 0) => svg(440, 440, `<g transform="translate(50 50) rotate(${giro} 170 170)"><path d="M262 78C300 120 286 196 222 234C160 270 84 268 34 244C98 236 142 206 168 160C188 122 222 66 262 78Z" fill="${color}" ${T}/><path d="M246 112c10 34-6 70-40 94" fill="none" stroke="${brillo}" stroke-width="12" stroke-linecap="round"/><path d="M214 92c10-26 44-34 68-10c14 14 12 34 0 42c-14-18-40-30-68-32Z" fill="#4f9a3a" ${T}/><path d="M258 76c2-24 16-40 38-44" fill="none" stroke="${C.guindo}" stroke-width="21" stroke-linecap="round"/><path d="M258 76c2-24 16-40 38-44" fill="none" stroke="#4f9a3a" stroke-width="9" stroke-linecap="round"/></g>`);
const limon = svg(240, 240, `<circle cx="120" cy="120" r="104" fill="#5fae3b" ${T}/><circle cx="120" cy="120" r="86" fill="#f4f7c9"/>${[...Array(8)].map((_, i) => `<path transform="rotate(${i * 45} 120 120)" d="M120 110L98 52Q120 36 142 52Z" fill="#b9d532"/>`).join('')}<circle cx="120" cy="120" r="7" fill="#f4f7c9"/>`);
const aguacate = svg(240, 300, `<path d="M120 18C160 18 170 86 196 140C228 206 190 284 120 284C50 284 12 206 44 140C70 86 80 18 120 18Z" fill="#3f7a35" ${T}/><path d="M120 40C148 40 152 98 174 148C200 204 172 264 120 264C68 264 40 204 66 148C88 98 92 40 120 40Z" fill="#d9e27a"/><circle cx="120" cy="196" r="44" fill="#8a4a24" ${T}/><path d="M100 178q8-12 22-12" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="8" stroke-linecap="round"/>`);
const cebolla = svg(240, 240, `<circle cx="120" cy="120" r="102" fill="#fbe3f0" ${T}/>${[86, 64, 42].map((r) => `<circle cx="120" cy="120" r="${r}" fill="none" stroke="#b0407f" stroke-width="9"/>`).join('')}<circle cx="120" cy="120" r="20" fill="#b0407f"/>`);
const tomate = svg(240, 240, `<circle cx="120" cy="120" r="104" fill="#e0201b" ${T}/><circle cx="120" cy="120" r="84" fill="#ff6a4d"/>${[...Array(5)].map((_, i) => `<g transform="rotate(${i * 72} 120 120)"><path d="M120 100C98 92 90 60 120 50C150 60 142 92 120 100Z" fill="#c4161a"/><circle cx="112" cy="74" r="5" fill="#ffd9a0"/><circle cx="128" cy="74" r="5" fill="#ffd9a0"/><circle cx="120" cy="86" r="5" fill="#ffd9a0"/></g>`).join('')}`);
const pina = svg(260, 260, `<path fill-rule="evenodd" d="M130 18A112 112 0 1 1 129.9 18ZM130 92A38 38 0 1 0 130.1 92Z" fill="${C.mostaza}" ${T}/>${[...Array(14)].map((_, i) => `<path transform="rotate(${i * 360 / 14} 130 130)" d="M130 34V76" stroke="#e09a00" stroke-width="6" stroke-linecap="round"/>`).join('')}`);
const tortilla = svg(640, 640, `<circle cx="320" cy="320" r="304" fill="#fff" ${T}/><circle cx="320" cy="320" r="272" fill="none" stroke="${C.rojo}" stroke-width="10" stroke-dasharray="26 20" transform="rotate(4 320 320)" opacity=".9"/><circle cx="320" cy="320" r="236" fill="#f6cf7d" ${T}/>${[[230, 220, 34, 22], [400, 250, 26, 36], [280, 400, 40, 26], [420, 420, 30, 22], [200, 330, 20, 28], [350, 160, 26, 18], [330, 310, 22, 16], [470, 330, 16, 24]].map(([x, y, a, b], i) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#c98a3a" opacity="${0.45 + (i % 3) * 0.12}"/>`).join('')}`);
const campo = svg(900, 1100, `<rect width="900" height="1100" fill="${C.mostaza}"/>${[...Array(18)].map((_, i) => `<path transform="rotate(${i * 20} 450 400)" d="M450 400L392 -420L508 -420Z" fill="${C.naranja}"/>`).join('')}<circle cx="450" cy="400" r="190" fill="${C.rojo}" ${T}/><path d="M-20 640C160 540 330 600 470 560C640 510 760 560 920 520V1120H-20Z" fill="#5fae3b" ${T}/><path d="M-20 790C200 690 420 780 600 720C740 676 840 700 920 690V1120H-20Z" fill="#3f7a35" ${T}/>${[[150, 900], [450, 960], [750, 900]].map(([x, y]) => `<g transform="translate(${x} ${y - 60}) scale(1.55)"><path d="M0 150V0M0 70C-40 60 -60 34 -64 8C-30 8 -6 30 0 70ZM0 96C40 86 62 60 66 34C32 34 8 56 0 96Z" fill="#7cc24f" ${T}/><path d="M-8 8c-30 20-34 56-24 84c24-18 34-50 24-84ZM14 4c30 16 38 50 30 80c-26-14-38-46-30-80Z" fill="${C.rojo}" ${T}/></g>`).join('')}`);

const B = {
  mango: botella(C.mostaza, '#e09a00', 'MANGO'), habanero: botella(C.naranja, '#d45500', 'HABANERO'), brava: botella(C.rojo, C.brasa, 'BRAVA'),
};

// ==================== 1. NAVBAR ====================
const enlace = (text, href) => n('button', 'Enlace', { display: 'inline-block', color: 'inherit', textDecoration: 'none', fontSize: '16px', fontWeight: '700' },
  { content: { text, href }, anim: { hover: { effect: 'underline', duration: 0.2, ease: 'suave', direccion: 'izq', grosor: 3, separacion: 2, lineaColor: 'texto' }, focus: foco() } });
const navbar = n('section', 'Navbar', { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', padding: '14px 40px', background: C.mostaza, color: C.guindo, borderBottom: `4px solid ${C.guindo}`, position: 'sticky', top: '0', zIndex: '50' }, {
  content: { menuMovil: true }, mobile: { padding: '10px 20px' },
  hijos: [
    n('text', 'Logo', { margin: '0', fontFamily: CARTEL, fontSize: '30px', lineHeight: '1', letterSpacing: '0.02em' }, { content: { text: 'CANDELA' } }),
    caja('Enlaces', { display: 'flex', alignItems: 'center', gap: '32px' }, [enlace('Las salsas', '#salsas'), enlace('Arma tu taco', '#taco'), enlace('De dónde sale', '#origen'), enlace('Pedir', '#pedir')]),
  ],
});

// ==================== 2. PORTADA ====================
const portada = n('section', 'Portada', {
  display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', alignItems: 'center', minHeight: 'calc(100svh - 64px)', padding: '40px 4vw', overflow: 'hidden', color: C.guindo,
  background: `repeating-conic-gradient(from 0deg at 76% 56%, ${C.rosa} 0deg 9deg, ${C.rosa2} 9deg 18deg)`,
}, {
  content: { anchor: 'inicio' }, mobile: { padding: '36px 20px 24px', minHeight: '0' },
  hijos: [
    caja('Textos', { gridArea: '1 / 1', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'min(26px, 2.6svh)' }, [
      cartel('Pica\nbonito', 'min(21vw, 30svh)', { color: C.rojo, lineHeight: '0.88' }, {
        level: 1, name: 'Título gigante', mobile: { fontSize: '30vw' },
        anim: { text: { mode: 'chars', effect: 'up', trigger: 'load', duration: 0.8, delay: 0.1, stagger: 0.05, ease: 'suave', distance: 90 } },
      }),
      parrafo('Tres salsas hechas con fruta, chile y fuego lento. La primera te abraza, la segunda te avisa y la tercera no pregunta.', { maxWidth: '38ch', fontSize: '22px', lineHeight: '1.4', fontWeight: '700' }, { name: 'Subtítulo', mobile: { fontSize: '18px' }, anim: { appear: cargar('up', 0.6) } }),
      caja('Botones', { display: 'flex', flexWrap: 'wrap', gap: '14px' }, [
        boton('Elegir mi salsa', '#salsas', C.guindo, C.hueso, { hover: { effect: 'fill', duration: 0.25, ease: 'suave', modo: 'barrido', dirRelleno: 'izq', color: C.rojo }, press: PRESIONA, focus: foco(C.rojo) }),
        boton('Jugar con la comida', '#taco', 'transparent', C.guindo, { hover: { effect: 'tint', duration: 0.15, ease: 'suave', intensidad: '' }, press: PRESIONA, focus: foco(C.rojo) }),
      ], { anim: { appear: cargar('up', 0.75) } }),
    ]),
    // se solapan en la misma celda del grid: la botella delante del título, sin posiciones absolutas
    imagen(botella(C.rojo, C.brasa, 'BRAVA', 9), 'Botella de salsa Candela Brava', { gridArea: '1 / 1', justifySelf: 'end', width: 'min(27vw, 38svh)', margin: '0 6vw 0 0' }, {
      name: 'Botella (imán)', mobile: { gridArea: '2 / 1', width: '48vw', margin: '28px 8vw 0 0' },
      anim: { appear: { effect: 'zoom', trigger: 'load', duration: 1.1, delay: 0.35, ease: 'suave' }, drag: { effect: 'iman', rebote: 'mucho', movil: 'si' } },
    }),
    imagen(chile(C.rojo, '#ff8a7a', -20), 'Chile rojo', { gridArea: '1 / 1', justifySelf: 'end', alignSelf: 'start', width: 'min(18vw, 240px)', margin: '0' }, {
      name: 'Chile suelto', mobile: { gridArea: '2 / 1', width: '27vw', justifySelf: 'start', margin: '10px 0 0 0' }, anim: { appear: cargar('down', 0.8, 120), drag: suelta('mucho') },
    }),
    imagen(limon, 'Rodaja de limón', { gridArea: '1 / 1', justifySelf: 'end', alignSelf: 'end', width: 'min(10vw, 130px)', margin: '0 31vw 2vh 0' }, {
      name: 'Limón suelto', mobile: { gridArea: '2 / 1', width: '20vw', justifySelf: 'start', margin: '0 0 20px 14vw' }, anim: { appear: cargar('up', 0.95, 120), drag: suelta('mucho') },
    }),
  ],
});

// ==================== 3. CINTA ====================
const cinta = n('section', 'Cinta', { padding: '0', background: C.guindo, color: C.mostaza }, { hijos: [
  n('container', 'Marquesina', { padding: '18px 0' }, {
    content: { marquesina: { mov: true, vel: 26, dir: 'izq', pausa: true, gap: 40, copias: 4 } },
    hijos: ['Mango maduro', 'Habanero tatemado', 'Chile de árbol', 'Sal de mar', 'Fuego lento'].flatMap((t) => [
      n('text', 'Texto', { margin: '0', fontFamily: CARTEL, fontSize: '30px', lineHeight: '1.2', textTransform: 'uppercase', whiteSpace: 'nowrap', letterSpacing: '0.03em' }, { content: { text: t } }),
      n('icon', 'Llama', { width: '26px', height: '26px', color: C.rojo }, { content: { name: 'flame' } }),
    ]),
  }),
] });

// ==================== 4. ESCENA: TRES NIVELES ====================
const nivel = (num, nombre, grados, frase, botellaSrc, fondo, texto, paso, rayos, size) => n('container', `Nivel ${num}: ${nombre}`, {
  width: '100%', height: '100%', display: 'grid', gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 0.85fr)', alignItems: 'center', gap: '24px', padding: '24px 6vw', overflow: 'hidden', color: texto,
  background: `repeating-conic-gradient(from 0deg at 78% 50%, ${fondo} 0deg 9deg, ${rayos} 9deg 18deg)`,
}, {
  mobile: { gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'auto minmax(0, 1fr)', padding: '28px 20px 16px', gap: '12px' },
  anim: { scenestep: paso },
  hijos: [
    caja('Texto del nivel', { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '18px' }, [
      parrafo(`${grados} unidades Scoville`, { fontWeight: '700', fontSize: '17px', padding: '8px 18px', border: `3px solid ${texto}`, borderRadius: '999px', width: 'fit-content' }, { name: 'Scoville' }),
      cartel(nombre, size, { lineHeight: '0.9' }, { mobile: { fontSize: nombre.length > 6 ? '20vw' : '24vw' } }),
      parrafo(frase, { maxWidth: '34ch', fontSize: '24px', lineHeight: '1.35', fontWeight: '700' }, { mobile: { fontSize: '18px' } }),
      caja('Llamas', { display: 'flex', gap: '8px' }, [...Array(num)].map(() => n('icon', 'Llama', { width: '56px', height: '56px' }, { content: { name: 'flame' }, mobile: { width: '34px', height: '34px' } }))),
    ]),
    imagen(botellaSrc, `Botella de ${nombre}`, { width: 'auto', height: 'min(80svh, 760px)', maxWidth: '100%', objectFit: 'contain', justifySelf: 'center' }, { name: 'Botella', mobile: { height: '100%', width: '100%' } }),
  ],
});
const escena = n('section', 'Escena: los tres niveles', { display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'stretch', padding: '0', background: C.guindo }, {
  content: { anchor: 'niveles' },
  anim: { scene: { steps: '3', length: 4.5, transition: 35 } },
  hijos: [
    nivel(1, 'Mango', '1 500', 'Dulce, redonda y buena gente. La pruebas en el desayuno y ya no la guardas.', B.mango, C.lima, C.guindo, { effect: 'out', step: 2 }, '#adca22', 'min(18vw, 32svh)'),
    nivel(2, 'Habanero', '45 000', 'Primero la fruta, después el golpe. Tienes unos cuatro segundos de ventaja.', B.habanero, C.mostaza, C.guindo, { effect: 'inout', step: 2 }, '#ffb700', 'min(12.4vw, 32svh)'),
    nivel(3, 'Brava', '180 000', 'Ahumada, roja y sin modales. Ten leche cerca y no te toques los ojos.', B.brava, '#74101f', C.rosa, { effect: 'in', step: 3 }, '#841628', 'min(18vw, 32svh)'),
  ],
});

// ==================== 5. LAS SALSAS ====================
const ficha = (nombre, texto, precio, src, fondo, fg, hoverColor) => n('container', `Ficha ${nombre}`, {
  display: 'flex', flexDirection: 'column', gap: '18px', padding: '28px', background: fondo, color: fg, border: `4px solid ${C.guindo}`, borderRadius: '28px',
}, {
  anim: { hover: { effect: 'lift', duration: 0.25, ease: 'suave' } },
  hijos: [
    imagen(src, `Salsa ${nombre}`, { width: 'auto', height: '300px', objectFit: 'contain' }, { name: 'Botella', mobile: { height: '240px' } }),
    caja('Nombre y precio', { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '12px' }, [
      cartel(nombre, '52px', {}, { level: 3 }),
      n('text', 'Precio', { margin: '0', fontFamily: CARTEL, fontSize: '34px', lineHeight: '1' }, { content: { text: precio } }),
    ]),
    parrafo(texto, { fontSize: '17px', flexGrow: '1' }),
    boton('Pedir esta', '#pedir', C.guindo, C.hueso, { hover: { effect: 'fill', duration: 0.25, ease: 'suave', modo: 'barrido', dirRelleno: 'abajo', color: hoverColor, textoCambia: 'si', textoColor: hoverColor === C.rojo ? C.hueso : C.guindo }, press: PRESIONA, focus: foco(fg) }),
  ],
});
const salsas = n('section', 'Las salsas', { display: 'flex', flexDirection: 'column', gap: '56px', padding: '96px max(32px, calc((100% - 1240px) / 2)) 120px', background: C.hueso, color: C.guindo }, {
  content: { anchor: 'salsas' }, mobile: { padding: '72px 20px', gap: '36px' },
  hijos: [
    cartel('Una para\ncada valiente', 'clamp(56px, 9vw, 132px)', {}, { anim: { text: { mode: 'lines', effect: 'up', trigger: 'scroll', duration: 0.8, delay: 0, stagger: 0.14, ease: 'suave', distance: 60 } } }),
    caja('Fichas', { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }, [
      ficha('Mango', 'Mango ataulfo, jengibre y un toque de chile manzano. Para huevos, pescado y fruta con sal.', '$7', B.mango, C.lima, C.guindo, C.mostaza),
      ficha('Habanero', 'Habanero tatemado con zanahoria y naranja agria. Para tacos, pizza y sopas tristes.', '$8', B.habanero, C.mostaza, C.guindo, C.naranja),
      ficha('Brava', 'Chile de árbol, morita y piloncillo. Para carne al carbón y para apostar con amigos.', '$9', B.brava, C.rosa, C.guindo, C.rojo),
    ], { anim: { stagger: { effect: 'up', trigger: 'scroll', duration: 0.8, delay: 0, step: 0.12, ease: 'suave', distance: 70 } } }),
  ],
});

// ==================== 6. ARMA TU TACO ====================
const ingrediente = (src, alt, columna, fila, ancho, lado, anchoMovil = '78%') => imagen(src, alt, { gridColumn: String(columna), gridRow: String(fila), width: ancho, justifySelf: lado, alignSelf: 'center' }, {
  name: `${alt} (arrástrame)`, mobile: { gridColumn: 'auto', gridRow: 'auto', width: anchoMovil, justifySelf: 'center' }, anim: { drag: suelta('medio', 'poco') },
});
const taco = n('section', 'Arma tu taco', { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '28px', padding: '110px 32px', background: C.rojo, color: C.hueso, overflow: 'hidden' }, {
  content: { anchor: 'taco' }, mobile: { padding: '64px 16px', gap: '20px' },
  hijos: [
    cartel('Arma tu taco', 'clamp(60px, 11vw, 168px)', { textAlign: 'center' }, { anim: { text: { mode: 'words', effect: 'up', trigger: 'scroll', duration: 0.8, delay: 0, stagger: 0.1, ease: 'suave', distance: 70 } } }),
    parrafo('Agarra los ingredientes y échalos a la tortilla. También puedes lanzarlos, nadie te está viendo.', { textAlign: 'center', fontSize: '22px', maxWidth: '42ch', fontWeight: '700' }, { mobile: { fontSize: '18px' }, anim: { appear: sube(0.15) } }),
    caja('Mesa', { display: 'grid', width: '100%', maxWidth: '1240px', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 44%) minmax(0, 1fr) minmax(0, 1fr)', gridTemplateRows: 'repeat(3, minmax(0, 190px))', gap: '8px', alignItems: 'center' }, [
      imagen(tortilla, 'Tortilla en un plato', { gridColumn: '3', gridRow: '1 / 4', width: '100%' }, { name: 'Tortilla', mobile: { gridColumn: '1 / -1', gridRow: 'auto' }, anim: { scrolllink: { effect: 'rotate', amount: -60, start: 0, end: 60 } } }),
      ingrediente(aguacate, 'Aguacate', 1, 1, '150px', 'start'),
      ingrediente(cebolla, 'Aro de cebolla', 2, 2, '146px', 'center'),
      ingrediente(chile(C.mostaza, '#ffe9a8', 10), 'Chile güero', 1, 3, '270px', 'start'),
      ingrediente(limon, 'Limón', 5, 1, '158px', 'end'),
      ingrediente(tomate, 'Tomate', 4, 2, '158px', 'center'),
      ingrediente(pina, 'Aro de piña', 5, 3, '168px', 'end'),
      ingrediente(chile(C.lima, '#e6f59a', 60), 'Chile verde', 2, 3, '250px', 'center'),
      ingrediente(cebolla, 'Otro aro de cebolla', 4, 1, '84px', 'start', '60%'),
    ], { mobile: { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gridTemplateRows: 'auto' } }),
  ],
});

// ==================== 7. ORIGEN ====================
const dato = (cifra, texto) => caja('Dato', { display: 'flex', flexDirection: 'column', gap: '6px' }, [cartel(cifra, '72px', { color: C.rojo }, { level: 3, name: 'Cifra', mobile: { fontSize: '54px' } }), parrafo(texto, { fontSize: '17px' })]);
const origen = n('section', 'De dónde sale', { display: 'grid', gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.1fr)', alignItems: 'center', gap: '72px', padding: '130px max(32px, calc((100% - 1240px) / 2))', background: C.rosa, color: C.guindo, overflow: 'hidden' }, {
  content: { anchor: 'origen' }, mobile: { gridTemplateColumns: 'minmax(0, 1fr)', padding: '72px 20px', gap: '40px' },
  hijos: [
    caja('Marco de la ilustración', { overflow: 'hidden', borderRadius: '36px', border: `5px solid ${C.guindo}`, aspectRatio: '4 / 5' }, [
      imagen(campo, 'Campo de chiles bajo un sol enorme', { width: '100%', height: '100%', objectFit: 'cover' }, { name: 'Ilustración', anim: { scrolllink: { effect: 'zoom-in', amount: 25, start: 0, end: 40 } } }),
    ], { anim: { appear: { effect: 'left', trigger: 'scroll', duration: 0.9, delay: 0, ease: 'suave', distance: 60 } } }),
    caja('Historia', { display: 'flex', flexDirection: 'column', gap: '28px' }, [
      cartel('Tres chiles,\ndos ollas,\nuna terca', 'clamp(52px, 6.4vw, 96px)', {}, { anim: { text: { mode: 'lines', effect: 'up', trigger: 'scroll', duration: 0.8, delay: 0.1, stagger: 0.14, ease: 'suave', distance: 50 } } }),
      parrafo('Candela empezó en una cocina de barrio porque la salsa del súper no picaba y la que picaba no sabía a nada. Tatemamos el chile sobre carbón, cocinamos la fruta sin prisa y embotellamos el mismo día.', { fontSize: '20px', maxWidth: '52ch' }, { anim: { appear: sube(0.1) } }),
      caja('Datos', { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '24px' }, [dato('6 h', 'a fuego lento'), dato('0', 'conservadores'), dato('150', 'botellas por tanda')], {
        mobile: { gap: '14px' }, anim: { stagger: { effect: 'up', trigger: 'scroll', duration: 0.7, delay: 0.1, step: 0.1, ease: 'suave', distance: 40 } },
      }),
    ]),
  ],
});

// ==================== 8. PALABRAS GIGANTES ====================
const gigantes = n('section', 'Palabras gigantes', { padding: '40px 0', background: C.guindo, color: C.rosa }, { hijos: [
  n('container', 'Marquesina contorno', {}, {
    content: { marquesina: { mov: true, vel: 34, dir: 'der', pausa: false, gap: 56, copias: 4 } },
    hijos: ['No llores', 'Échale más', 'Toma leche', 'Otra ronda'].map((t, i) => n('text', 'Palabra', {
      margin: '0', fontFamily: CARTEL, fontSize: '150px', lineHeight: '1.15', textTransform: 'uppercase', whiteSpace: 'nowrap',
      ...(i % 2 ? {} : { WebkitTextFillColor: 'transparent', WebkitTextStroke: `2px ${C.rosa}` }),
    }, { content: { text: t }, mobile: { fontSize: '84px' } })),
  }),
] });

// ==================== 9. PREGUNTAS ====================
const pregunta = (titulo, texto, fondo, giro, hover) => n('container', titulo, { display: 'flex', flexDirection: 'column', gap: '14px', padding: '32px', background: fondo, color: C.guindo, border: `4px solid ${C.guindo}`, borderRadius: '24px' }, {
  anim: { variants: [{ id: 'encima', name: 'Encima', trigger: 'hover', duration: 0.35, delay: 0, ease: 'suave', props: { rotate: giro, bg: hover, radius: 44 } }] },
  hijos: [cartel(titulo, '36px', { lineHeight: '1.05' }, { level: 3 }), parrafo(texto, { fontSize: '17px' })],
});
const preguntas = n('section', 'Preguntas', { display: 'flex', flexDirection: 'column', gap: '48px', padding: '120px max(32px, calc((100% - 1240px) / 2))', background: C.mostaza, color: C.guindo }, {
  mobile: { padding: '72px 20px', gap: '32px' },
  hijos: [
    cartel('Antes de sudar', 'clamp(56px, 9vw, 132px)', {}, { anim: { text: { mode: 'chars', effect: 'up', trigger: 'scroll', duration: 0.7, delay: 0, stagger: 0.03, ease: 'suave', distance: 60 } } }),
    caja('Respuestas', { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '24px' }, [
      pregunta('¿Cuánto dura abierta?', 'Tres meses en el refrigerador. Nadie ha llegado a los tres meses.', C.hueso, -2, C.rosa),
      pregunta('¿Y si pica demasiado?', 'Leche, pan o plátano. El agua solo reparte el problema.', C.hueso, 1.5, C.lima),
      pregunta('¿Hacen envíos?', 'A todo el país en tres días. Las botellas viajan acolchadas y de pie.', C.hueso, -1.5, C.naranja),
    ], { anim: { stagger: { effect: 'up', trigger: 'scroll', duration: 0.7, delay: 0, step: 0.1, ease: 'suave', distance: 50 } } }),
  ],
});

// ==================== 10. PEDIR ====================
const pedir = n('section', 'Pedir', { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', justifyItems: 'center', alignItems: 'center', minHeight: '92svh', padding: '80px 32px', overflow: 'hidden', color: C.hueso, background: `repeating-conic-gradient(from 0deg at 50% 50%, ${C.brasa} 0deg 9deg, #9b0b19 9deg 18deg)` }, {
  content: { anchor: 'pedir' }, mobile: { padding: '64px 20px', minHeight: '80svh' },
  hijos: [
    imagen(chile(C.mostaza, '#ffe08a', -30), 'Chile amarillo', { gridArea: '1 / 1', justifySelf: 'start', alignSelf: 'start', width: 'min(20vw, 230px)' }, { name: 'Chile suelto', mobile: { width: '30vw' }, anim: { drag: suelta('mucho', 'mucho') } }),
    imagen(chile(C.lima, '#e6f59a', 150), 'Chile verde', { gridArea: '1 / 1', justifySelf: 'end', alignSelf: 'end', width: 'min(22vw, 260px)' }, { name: 'Chile suelto', mobile: { width: '30vw' }, anim: { drag: suelta('mucho', 'mucho') } }),
    imagen(limon, 'Limón', { gridArea: '1 / 1', justifySelf: 'end', alignSelf: 'start', width: 'min(12vw, 140px)' }, { name: 'Limón suelto', mobile: { width: '20vw' }, anim: { drag: suelta('mucho', 'mucho') } }),
    caja('Llamado', { gridArea: '1 / 1', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '30px', textAlign: 'center' }, [
      cartel('¿Te animas?', 'clamp(72px, 15vw, 230px)', { color: C.mostaza }, { anim: { text: { mode: 'chars', effect: 'zoom', trigger: 'scroll', duration: 0.6, delay: 0, stagger: 0.04, ease: 'suave' } } }),
      parrafo('Caja de tres botellas por $22. Escríbenos y sale mañana temprano.', { fontSize: '24px', maxWidth: '30ch', fontWeight: '700' }, { mobile: { fontSize: '19px' }, anim: { appear: sube(0.2) } }),
      caja('Botones', { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '16px' }, [
        boton('Pedir la caja', 'mailto:hola@candela.example', C.mostaza, C.guindo, { hover: { effect: 'bgrow', duration: 0.25, ease: 'suave', color: C.lima }, press: PRESIONA, focus: foco(C.hueso), drag: { effect: 'iman', rebote: 'mucho', movil: 'no' } }, { padding: '22px 44px', fontSize: '22px' }),
        boton('Volver arriba', '#inicio', 'transparent', C.hueso, { hover: { effect: 'tint', duration: 0.15, ease: 'suave', intensidad: 'fuerte' }, press: PRESIONA, focus: foco(C.mostaza) }, { border: `3px solid ${C.hueso}`, padding: '22px 36px', fontSize: '20px' }),
      ], { anim: { appear: sube(0.3) } }),
    ]),
  ],
});

// ==================== 11. PIE ====================
const pie = n('section', 'Pie', { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px', padding: '32px 40px', background: C.guindo, color: C.hueso }, {
  mobile: { padding: '28px 20px' },
  hijos: [
    n('text', 'Logo', { margin: '0', fontFamily: CARTEL, fontSize: '34px', lineHeight: '1', color: C.mostaza }, { content: { text: 'CANDELA' } }),
    parrafo('Marca ficticia de muestra, hecha con WebEdiThor. Por favor no la comas.', { fontSize: '15px' }),
  ],
});

// ---- Página ----
const page = createPage();
Object.assign(page.content, { title: 'Candela · Salsas que pican bonito', lang: 'es', description: 'Tres salsas picantes hechas con fruta, chile y fuego lento. Landing de muestra hecha con WebEdiThor.' });
Object.assign(page.styles.base, { fontFamily: CUERPO, background: C.guindo });
page.children = [navbar, portada, cinta, escena, salsas, taco, origen, gigantes, preguntas, pedir, pie];
const informe = {};
const limpia = normalizePage(JSON.parse(JSON.stringify(page)), informe);
writeFileSync('docs/landing-candela.json', JSON.stringify({ app: 'editor-landings', version: 1, page: limpia }, null, 1));
const html = exportHTML(limpia);
writeFileSync('docs/landing-candela.html', html);
console.log(`docs/landing-candela: ${limpia.children.length} secciones, ${(html.length / 1024).toFixed(0)} KB, ${informe.quitados} valores descartados`);
