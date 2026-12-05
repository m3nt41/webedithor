# Lanzamiento: 10 visitas reales en una semana

Meta (m3nt41, 2026-12-05): **mínimo 10 visitas reales al editor** (https://webedithor.m3nt41.com) en 7 días.
Esta hoja es para m3nt41: lo que hay que activar una vez y los textos listos para publicar desde sus cuentas.

## 1. Antes de publicar (una vez, 2 minutos)

1. **Activar el contador de visitas**: Vercel → proyecto `webedithor` → pestaña **Analytics** → **Enable** (Web Analytics,
   gratis en el plan Hobby). El editor ya lleva el script (solo en la demo pública, sin cookies). Desde ese momento
   cuenta visitantes y páginas; ahí se ve si llegamos a 10.
2. **Probar la vista previa del enlace**: pegar `https://webedithor.m3nt41.com` en un chat de WhatsApp contigo mismo.
   Tiene que salir la tarjeta con la captura del editor (si sale sin imagen, esperar unos minutos: WhatsApp guarda la
   vista previa vieja un rato).

## 2. Dónde publicar (por orden de lo que más rinde)

| Dónde | Idioma | Cuándo | Por qué |
|---|---|---|---|
| WhatsApp / Telegram a 10–15 conocidos que tengan negocio o hagan webs | ES | cuando sea | lo más seguro para las primeras 10 |
| Reddit r/SideProject | EN | martes a jueves, 8:00–10:00 hora de Costa Rica | acepta proyectos propios, mucha gente lo prueba |
| Reddit r/webdev "Showoff Saturday" | EN | **solo sábados** (el próximo: 12 de diciembre) | el resto de días borran los autobombos |
| X / Twitter (con el GIF) | ES | 9:00 o 19:00 | tu red ya te sigue |
| LinkedIn | ES | martes o miércoles, mañana | dueños de negocio y agencias |
| Hacker News "Show HN" | EN | martes a jueves, 7:00–9:00 hora de Costa Rica | si engancha, trae cientos; si no, nada |
| r/costarica, grupos de emprendedores de CR | ES | cuando sea | la demo es un café de San José: se sienten en casa |

Consejo: responder TODOS los comentarios la primera hora (Reddit y HN premian la conversación).

## 3. Textos listos

### WhatsApp (a conocidos)
> Oye, hice un editor para armar landings animadas sin programar: corre en el navegador, es gratis y te da un solo
> archivo .html para subirlo donde quieras. Ábrelo y toca cualquier cosa: https://webedithor.m3nt41.com
> ¿Me dices qué te confunde o qué le falta? Me sirve mucho.

### Reddit r/SideProject (EN)
**Title:** I built a free visual editor for animated landing pages that exports a single HTML file

> Hi! I've been building WebEdiThor: a visual editor for landing pages with real motion (scroll stories, carousels,
> tabs, 3D tilt, marquees) that runs 100% in the browser and exports ONE html file you can host anywhere.
>
> - No sign-up, no backend, no lock-in: your page is a JSON file you can keep.
> - 17 blocks (hero with quick booking, menu, product, locations, FAQ…) and two styles.
> - You can paste a plan from ChatGPT/Claude and it builds the page.
> - Open source (MIT).
>
> The demo opens with a café landing made only with the editor's blocks: https://webedithor.m3nt41.com
> Code: https://github.com/m3nt41/webedithor
>
> I'd love honest feedback: what's confusing in the first 30 seconds?

### Reddit r/webdev — Showoff Saturday (EN)
**Title:** [Showoff Saturday] WebEdiThor – a visual editor for animated landing pages, exports one HTML file

> Built with Vite + vanilla JS, no framework. Animations are CSS-first (scroll-driven where possible), JS only where
> CSS can't (drag with inertia, FLIP layout, Lenis smooth scroll), and only shipped if the page uses them.
> Export = a single .html, fonts and scripts inlined only when needed.
> Demo: https://webedithor.m3nt41.com · Source: https://github.com/m3nt41/webedithor
> Happy to answer anything about the exporter or the animation engine.

### X / Twitter (ES, con el GIF del README)
> Hice un editor de landings animadas que corre en el navegador y te da UN solo .html.
> Sin registro, sin servidor, gratis y de código abierto.
> Historias al hacer scroll, carruseles, pestañas, reserva por WhatsApp…
> Pruébalo (abre con un café de ejemplo): https://webedithor.m3nt41.com

### LinkedIn (ES)
> Llevo unas semanas construyendo WebEdiThor, un editor visual para armar landings animadas sin programar.
>
> Lo pensé para negocios pequeños que necesitan una página que se vea profesional: cafeterías, panaderías,
> estudios. Eliges bloques (carta con precios, reserva por WhatsApp, locales y horarios, preguntas), cambias
> textos y fotos, y exportas un solo archivo .html que puedes subir a cualquier hosting.
>
> Es gratis, corre en el navegador y es de código abierto. La demo abre con un café de ejemplo hecho solo con el editor:
> https://webedithor.m3nt41.com
>
> Si tienes un negocio o haces webs, me ayudaría mucho saber qué te falta.

### Hacker News (EN)
**Title:** Show HN: WebEdiThor – visual editor for animated landing pages, exports one HTML file
**URL:** https://webedithor.m3nt41.com
**Primer comentario (tuyo):**
> Author here. It's a browser-only editor (Vite + vanilla JS). The page is a JSON tree; the exporter turns it into a
> single HTML file with one class per node and @media for mobile. Animations are CSS where possible
> (scroll-driven timelines, transitions) and small inline scripts only when the page uses them.
> There's also a small CLI (`webedithor` on npm) so coding agents can build pages, validate them and export them.
> Feedback on the first-use experience is very welcome.

## 4. Después

- Mirar Vercel → Analytics al día siguiente de cada publicación.
- Si alguien comenta algo que confunde, apuntarlo en `PROGRESS.md` (eso es lo que hay que arreglar primero).
