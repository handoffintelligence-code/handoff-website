// HandOff Intelligence v3: comportamiento. Sin dependencias, script clásico (funciona en file://).
(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement;
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in w;
  function all(sel, r) { return Array.prototype.slice.call((r || d).querySelectorAll(sel)); }
  function safe(fn) { try { fn(); } catch (e) { root.classList.add('no-scenes'); } }
  if (reduce || !hasIO) root.classList.add('no-scenes');

  // 1. Entradas: héroe al cargar y revelado al hacer scroll (escalonado con data-stagger)
  safe(function () {
    all('[data-stagger]').forEach(function (g) { all('.reveal', g).forEach(function (el, i) { el.style.setProperty('--i', i); }); });
    all('.rise').forEach(function (el, i) { el.style.setProperty('--i', i); });
    var hero = d.querySelector('.hero, .page-hero');
    if (hero) requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add('is-in'); }); });
    var els = all('.reveal');
    if (reduce || !hasIO) { els.forEach(function (e) { e.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: .1 });
    els.forEach(function (e) { io.observe(e); });
  });

  // 2. Botones de acción: correo con asunto y texto base
  safe(function () {
    var email = ((w.HANDOFF_CONFIG || {}).email || '').trim();
    all('[data-cta]').forEach(function (a) {
      if (!email) return;
      var subject = a.getAttribute('data-subject') || 'My CRM';
      var body = 'Hi,\n\nCRM I use: HubSpot\nRoughly how many contacts and deals: \nWhat is bothering me: \n';
      a.setAttribute('href', 'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body));
    });
  });

  // 3. Página actual en la navegación
  safe(function () {
    var here = location.pathname.split('/').pop() || 'index.html';
    all('.nav-links a, .mobile-nav a').forEach(function (a) { if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page'); });
  });

  // 4. Menú móvil
  safe(function () {
    var btn = d.querySelector('.menu-btn'), panel = d.getElementById('mobile-nav');
    if (!btn || !panel) return;
    function setOpen(open, focusBtn) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', '');
      if (!open && focusBtn) btn.focus();
    }
    btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') setOpen(false, true); });
    panel.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    w.addEventListener('resize', function () { if (w.innerWidth >= 834) setOpen(false); });
  });

  // Progreso de una escena fijada: 0 al entrar, 1 al terminar
  function progress(el) {
    var r = el.getBoundingClientRect(), span = r.height - w.innerHeight;
    return span > 0 ? Math.max(0, Math.min(1, -r.top / span)) : 0;
  }
  function onScroll(fn) {
    var tick = false;
    w.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(function () { fn(); tick = false; }); } }, { passive: true });
    w.addEventListener('resize', fn); fn();
  }
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  // 5. Escena: varias versiones del mismo cliente convergen en un registro limpio
  safe(function () {
    var scene = d.querySelector('[data-scene="merge"]'); if (!scene) return;
    var recs = all('.rec', scene), keep = scene.querySelector('.rec.keep');
    var mobile = w.innerWidth < 735;
    recs.forEach(function (r) {
      var k = mobile ? .45 : 1;
      r._x = parseFloat(r.dataset.x) * k; r._y = parseFloat(r.dataset.y) * (mobile ? .7 : 1); r._r = parseFloat(r.dataset.r || 0);
    });
    function paint(p) {
      var m = ease(Math.max(0, Math.min(1, (p - .08) / .62)));       // movimiento hacia el centro
      recs.forEach(function (r) {
        if (r === keep) return;
        var x = r._x * (1 - m), y = r._y * (1 - m), rot = r._r * (1 - m);
        r.style.setProperty('--x', x.toFixed(1) + 'px'); r.style.setProperty('--y', y.toFixed(1) + 'px'); r.style.setProperty('--r', rot.toFixed(2) + 'deg');
        r.style.opacity = (1 - Math.max(0, (m - .55) / .45)).toFixed(3);
      });
      var k = Math.max(0, Math.min(1, (p - .62) / .18));
      if (keep) { keep.style.opacity = k.toFixed(3); keep.style.setProperty('--x', '0px'); keep.style.setProperty('--y', ((1 - k) * 18).toFixed(1) + 'px'); }
      scene.setAttribute('data-done', p > .72 ? 'true' : 'false');
    }
    if (root.classList.contains('no-scenes')) { paint(1); return; }
    onScroll(function () { paint(progress(scene)); });
  });

  // 6. Escena: tres pasos que cambian con el scroll
  safe(function () {
    var scene = d.querySelector('[data-scene="steps"]'); if (!scene) return;
    var steps = all('.step', scene), dots = all('.dots i', scene);
    function set(n) {
      steps.forEach(function (s, i) { s.classList.toggle('is-active', i === n); s.setAttribute('aria-hidden', i === n ? 'false' : 'true'); });
      dots.forEach(function (t, i) { t.classList.toggle('on', i === n); });
    }
    if (root.classList.contains('no-scenes')) { steps.forEach(function (s) { s.classList.add('is-active'); s.removeAttribute('aria-hidden'); }); return; }
    onScroll(function () { var p = progress(scene); set(Math.min(steps.length - 1, Math.floor(p * steps.length * .999))); });
  });

  // 7. Botón fijo en móvil: aparece cuando no hay otro botón de acción a la vista
  safe(function () {
    if (d.body.hasAttribute('data-nosticky') || !hasIO) return;
    var main = d.querySelector('main'), first = main && main.querySelector('[data-cta]'); if (!first) return;
    var bar = d.createElement('div'); bar.className = 'sticky-cta'; bar.setAttribute('aria-hidden', 'true');
    var a = first.cloneNode(true); a.removeAttribute('data-cta'); a.setAttribute('tabindex', '-1'); bar.appendChild(a); d.body.appendChild(bar);
    var targets = all('[data-cta]', main).concat(all('.closing, .foot'));
    var seen = new Set();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) seen.add(en.target); else seen.delete(en.target); });
      var on = seen.size === 0; bar.classList.toggle('is-on', on); bar.setAttribute('aria-hidden', on ? 'false' : 'true'); a.setAttribute('tabindex', on ? '0' : '-1');
    });
    targets.forEach(function (t) { io.observe(t); });
  });
})();
