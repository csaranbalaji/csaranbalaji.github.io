(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var root = document.documentElement;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;

  $('#year').textContent = new Date().getFullYear();

  // Completed years of full-time experience, counted from May 2018 (joined Zoho).
  // Goes to 9 in May 2027, 10 in May 2028, and so on.
  var today = new Date();
  $('#experience-years').textContent = today.getFullYear() - 2018 - (today.getMonth() < 4 ? 1 : 0);

  // Theme toggle
  $('#theme').addEventListener('click', function () {
    var next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  // Mobile menu
  var burger = $('#burger'), menu = $('#menu');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  burger.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.nav')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !menu.classList.contains('open')) return;
    setMenu(false);
    burger.focus();
  });

  // Count-up numbers
  function countUp(el) {
    var end = +el.dataset.count, start = null;
    requestAnimationFrame(function step(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / 1400, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    });
  }

  // Reveal on scroll
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      var delay = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        el.style.transitionDelay = (delay++ * 90) + 'ms';
        el.classList.add('in');
        // Clear the stagger delay so later hover effects stay instant.
        setTimeout(function () { el.style.transitionDelay = ''; }, 1200);
        if (!still) el.querySelectorAll('[data-count]').forEach(countUp);
        io.unobserve(el);
      });
    }, { threshold: 0.12 });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  // Scroll progress, timeline fill and active nav link
  var timeline = $('.timeline');
  var links = $$('#menu a');
  var sections = links.map(function (a) { return $(a.getAttribute('href')); });
  function onScroll() {
    var max = root.scrollHeight - innerHeight;
    root.style.setProperty('--p', max > 0 ? scrollY / max : 0);
    var r = timeline.getBoundingClientRect();
    timeline.style.setProperty('--line', Math.max(0, Math.min(1, (innerHeight * 0.65 - r.top) / r.height)));
    var current = -1;
    sections.forEach(function (s, i) { if (s.getBoundingClientRect().top < innerHeight * 0.4) current = i; });
    if (max - scrollY < 4) current = sections.length - 1;
    links.forEach(function (a, i) { a.classList.toggle('active', i === current); });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // Copy email
  var copy = $('#copy');
  copy.addEventListener('click', function () {
    var done = function (msg) {
      copy.textContent = msg;
      setTimeout(function () { copy.textContent = 'Copy email'; }, 1800);
    };
    if (!navigator.clipboard) return done('Copy not supported');
    navigator.clipboard.writeText(copy.dataset.copy).then(
      function () { done('Copied ✓'); },
      function () { done('Copy failed'); }
    );
  });

  // Profile links: one element per letter so the label can roll, and remember where
  // the pointer enters and leaves so the brand colour grows from there.
  $$('.social').forEach(function (link) {
    var label = link.querySelector('.label'), text = label.textContent;
    label.textContent = '';
    text.split('').forEach(function (ch, i) {
      var letter = document.createElement('i');
      letter.textContent = ch;
      letter.style.setProperty('--i', i);
      label.appendChild(letter);
    });
    function aim(e) {
      var r = link.getBoundingClientRect();
      link.style.setProperty('--x', (e.clientX - r.left) + 'px');
      link.style.setProperty('--y', (e.clientY - r.top) + 'px');
    }
    link.addEventListener('pointerenter', aim);
    link.addEventListener('pointerleave', aim);
  });

  // Typewriter
  if (!still) {
    var words = ['event-driven systems', 'resilient APIs', 'scalable microservices', 'engineering teams'];
    var out = $('#typed'), w = 0, n = words[0].length, del = true;
    (function type() {
      n += del ? -1 : 1;
      out.textContent = words[w].slice(0, n);
      var wait = del ? 35 : 75;
      if (del && n === 0) { del = false; w = (w + 1) % words.length; wait = 300; }
      else if (!del && n === words[w].length) { del = true; wait = 1800; }
      setTimeout(type, wait);
    })();
  }

  // Pointer effects (mouse only)
  if (!fine || still) return;
  addEventListener('pointermove', function (e) {
    root.style.setProperty('--mx', e.clientX + 'px');
    root.style.setProperty('--my', e.clientY + 'px');
  }, { passive: true });

  $$('.card').forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty('--x', (e.clientX - r.left) + 'px');
      c.style.setProperty('--y', (e.clientY - r.top) + 'px');
    });
  });

  $$('.tilt').forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect();
      var rx = ((e.clientY - r.top) / r.height - 0.5) * -8;
      var ry = ((e.clientX - r.left) / r.width - 0.5) * 8;
      c.style.setProperty('--rx', rx + 'deg');
      c.style.setProperty('--ry', ry + 'deg');
      if (!c.classList.contains('reveal')) c.style.transform = 'perspective(900px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)';
    });
    c.addEventListener('pointerleave', function () {
      c.style.removeProperty('--rx');
      c.style.removeProperty('--ry');
      c.style.transform = '';
    });
  });

  $$('.magnetic').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.18) + 'px ' + ((e.clientY - r.top - r.height / 2) * 0.3) + 'px';
    });
    b.addEventListener('pointerleave', function () { b.style.translate = ''; });
  });
})();
