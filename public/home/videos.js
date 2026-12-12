// Vídeos: solo se reproducen mientras se ven (ahorra batería y datos). Con "reducir movimiento" no arrancan solos:
// se queda la imagen fija y salen los controles para darle al play si se quiere.
(function () {
  var videos = [].slice.call(document.querySelectorAll('video'));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { videos.forEach(function (v) { v.controls = true; }); return; }
  var ver = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) { e.target.preload = 'auto'; var p = e.target.play(); if (p && p.catch) p.catch(function () {}); }
      else e.target.pause();
    });
  }, { threshold: 0.25 });
  videos.forEach(function (v) { ver.observe(v); });
})();
