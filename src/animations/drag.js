// ANIMACIÓN "ARRASTRAR": el elemento se coge con el ratón o el dedo. El movimiento lo hace arrastre.js (solo en el export y la
// Vista previa; en el lienzo el ratón es para editar).
// Datos en node.animation.drag = { effect: 'libre' | 'iman', rebote, resbala, limite, movil }
//   libre = resbala y rebota dentro de su sección (o de su contenedor) · iman = al soltarlo vuelve a su sitio

import { t } from '../i18n/index.js';
import { usaCarrusel } from './carrusel.js';
import { usaMazo } from './mazo.js';

const EFECTOS = [['', t('anim.ninguno')], ['libre', t('arrastre.libre')], ['iman', t('arrastre.iman')]];
const REBOTES = [['suave', t('arrastre.suave')], ['medio', t('arrastre.medio')], ['mucho', t('arrastre.mucho')]];
const RESBALAR = [['nada', t('arrastre.nada')], ['poco', t('arrastre.poco')], ['medio', t('arrastre.medio')], ['mucho', t('arrastre.mucho')]];

/** ¿Otra animación del mismo nodo mueve ya su `translate`? Entonces no se arrastra (se avisa en el panel). */
export function chocaArrastre(node) {
  const a = node?.animation ?? {};
  return Boolean(usaCarrusel(node) || usaMazo(node) || a.parallax?.effect || a.scrolllink?.effect || a.scenestep?.effect
    || (a.variants ?? []).some((s) => s.props && (s.props.x != null || s.props.y != null)));
}

/** ¿El nodo se arrastra? (el export le pone data-dg) */
export const usaArrastre = (node) => Boolean(node?.animation?.drag?.effect) && !chocaArrastre(node);

const de = (v, lista, def) => (lista.some(([k]) => k === v) ? v : def);
/** Atributo del export: data-dg="modo|rebote|resbala|limite|movil" (solo valores de las listas: nada del .json llega tal cual). */
export function atributoArrastre(node) {
  if (!usaArrastre(node)) return '';
  const d = node.animation.drag;
  return ` data-dg="${[de(d.effect, EFECTOS.slice(1), 'libre'), de(d.rebote, REBOTES, 'medio'), de(d.resbala, RESBALAR, 'medio'), d.limite === 'padre' ? 'padre' : 'seccion', ['si', 'no'].includes(d.movil) ? d.movil : ''].join('|')}"`;
}

export default {
  id: 'drag',
  titulo: t('arrastre.titulo'),
  principal: 'effect',
  defaults: { effect: 'libre', rebote: 'medio', resbala: 'medio', limite: 'seccion', movil: '' },
  campos: [
    { key: 'effect', label: t('anim.efecto'), kind: 'select', options: EFECTOS },
    { kind: 'nota', cuando: (g, efecto, nodo) => chocaArrastre(nodo), texto: t('arrastre.choca') },
    { key: 'rebote', label: t('arrastre.rebote'), kind: 'select', options: REBOTES },
    { key: 'resbala', label: t('arrastre.resbala'), kind: 'select', options: RESBALAR, cuando: (g, efecto) => efecto === 'libre' },
    { key: 'limite', label: t('arrastre.limite'), kind: 'select', options: [['seccion', t('arrastre.limiteSeccion')], ['padre', t('arrastre.limitePadre')]], cuando: (g, efecto) => efecto === 'libre' },
    { key: 'movil', label: t('arrastre.movil'), kind: 'select', options: [['', t('arrastre.movilAuto')], ['si', t('anim.si')], ['no', t('arrastre.movilNo')]] },
  ],
};
