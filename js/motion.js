/*
  Extra motion layer, loaded after site.js.
  To turn it all off, remove the motion.css and motion.js tags from index.html.
*/
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var root = document.documentElement;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var make = function (tag, className) {
    var el = document.createElement(tag);
    el.className = className;
    return el;
  };
  var fine = matchMedia('(pointer: fine)').matches;
  var wide = matchMedia('(min-width: 901px)');
  root.classList.add('motion');

  // Stagger order for bullets and tags
  $$('.tags, .timeline article > ul').forEach(function (list) {
    Array.prototype.forEach.call(list.children, function (li, i) { li.style.setProperty('--i', i); });
  });

  // Name: one span per letter (the heading keeps a readable label)
  var name = $('h1 .gradient');
  if (name) {
    var words = name.textContent.split(' '), count = 0;
    name.parentNode.setAttribute('aria-label', name.parentNode.textContent.replace(/\s+/g, ' ').trim());
    name.className = 'name';
    name.setAttribute('aria-hidden', 'true');
    name.textContent = '';
    words.forEach(function (word, w) {
      if (w) name.appendChild(document.createTextNode(' '));
      var box = make('span', 'word');
      word.split('').forEach(function (ch) {
        var letter = make('span', 'ch');
        letter.textContent = ch;
        letter.style.setProperty('--i', count++);
        box.appendChild(letter);
      });
      name.appendChild(box);
    });
  }

  // Code card: one block per line so each can type in
  var code = $('.code-card code');
  if (code) {
    code.innerHTML = code.innerHTML.split('\n').map(function (line, i) {
      var length = Math.max(line.replace(/<[^>]*>/g, '').length, 1);
      return '<span class="ln" style="--i:' + i + ';--n:' + length + '">' + (line || ' ') + '</span>';
    }).join('');
  }

  // Nav: a highlight that glides to the hovered or current link
  var menu = $('#menu'), pill = make('span', 'nav-pill'), pointed = null;
  pill.setAttribute('aria-hidden', 'true');
  menu.appendChild(pill);
  function movePill() {
    var link = pointed || menu.querySelector('a.active');
    pill.style.opacity = link ? 1 : 0;
    if (!link) return;
    pill.style.width = link.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + link.offsetLeft + 'px)';
  }
  function point(e) { if (e.target.tagName === 'A') { pointed = e.target; movePill(); } }
  function unpoint() { pointed = null; movePill(); }
  menu.addEventListener('pointerover', point);
  menu.addEventListener('focusin', point);
  menu.addEventListener('pointerleave', unpoint);
  menu.addEventListener('focusout', unpoint);
  new MutationObserver(movePill).observe(menu, { subtree: true, attributes: true, attributeFilter: ['class'] });
  if (document.fonts) document.fonts.ready.then(movePill);

  // Theme switch: circular sweep, reusing the toggle in site.js
  var replaying = false;
  document.addEventListener('click', function (e) {
    var button = e.target.closest && e.target.closest('#theme');
    if (!button || replaying || !document.startViewTransition) return;
    e.stopPropagation();
    var r = button.getBoundingClientRect();
    root.style.setProperty('--tx', (r.left + r.width / 2) + 'px');
    root.style.setProperty('--ty', (r.top + r.height / 2) + 'px');
    var transition = document.startViewTransition(function () {
      root.classList.add('theme-swap');
      replaying = true;
      button.click();
      replaying = false;
    });
    var done = function () { root.classList.remove('theme-swap'); };
    transition.finished.then(done, done);
  }, true);

  // Network: services (dots) passing events (bright packets) to each other
  var canvas = make('canvas', 'net'), ctx = canvas.getContext('2d');
  canvas.setAttribute('aria-hidden', 'true');
  $('.bg').appendChild(canvas);
  var W = 0, H = 0, reach = 140, nodes = [], packets = [], mouse = null, colour = {};
  var strength = 1, frame = 0, last = 0;

  function readColours() {
    var css = getComputedStyle(root);
    ['a1', 'a2', 'a3'].forEach(function (k) { colour[k] = css.getPropertyValue('--' + k).trim(); });
  }
  readColours();
  new MutationObserver(readColours).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  function size() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * ratio; canvas.height = H * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    reach = W < 600 ? 110 : 140;
    var wanted = Math.min(Math.round(W * H / 16000), 80);
    while (nodes.length < wanted) {
      nodes.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.45, vy: (Math.random() - 0.5) * 0.45, ping: 0 });
    }
    nodes.length = wanted;
    packets = [];
  }

  function line(a, b, alpha) {
    ctx.globalAlpha = alpha * strength;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  function dot(x, y, r, alpha) {
    ctx.globalAlpha = alpha * strength;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw(now) {
    var dt = Math.min((now - last) / 16.7, 3) || 1;
    last = now;
    ctx.clearRect(0, 0, W, H);

    var edges = [];
    ctx.lineWidth = 1;
    ctx.strokeStyle = colour.a1;
    nodes.forEach(function (n, i) {
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      if (n.x < 0 || n.x > W) { n.vx *= -1; n.x = Math.max(0, Math.min(W, n.x)); }
      if (n.y < 0 || n.y > H) { n.vy *= -1; n.y = Math.max(0, Math.min(H, n.y)); }
      for (var j = i + 1; j < nodes.length; j++) {
        var d = Math.hypot(n.x - nodes[j].x, n.y - nodes[j].y);
        if (d < reach) { line(n, nodes[j], (1 - d / reach) * 0.45); edges.push([n, nodes[j]]); }
      }
      if (mouse) {
        var m = Math.hypot(n.x - mouse.x, n.y - mouse.y);
        if (m < reach * 1.4) line(n, mouse, (1 - m / (reach * 1.4)) * 0.7);
      }
    });

    ctx.fillStyle = ctx.strokeStyle = colour.a2;
    nodes.forEach(function (n) {
      dot(n.x, n.y, 1.8, 0.8);
      if (n.ping > 0) {
        ctx.globalAlpha = n.ping * 0.7 * strength;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 3 + (1 - n.ping) * 14, 0, Math.PI * 2);
        ctx.stroke();
        n.ping -= 0.03 * dt;
      }
    });

    if (edges.length && packets.length < Math.max(2, nodes.length / 9) && Math.random() < 0.07 * dt) {
      var edge = edges[Math.floor(Math.random() * edges.length)];
      packets.push({ from: edge[0], to: edge[1], t: 0, hops: 3 });
    }
    ctx.fillStyle = colour.a3;
    packets = packets.filter(function (p) {
      p.t += 0.022 * dt;
      if (p.t >= 1) {
        p.to.ping = 1;
        var next = edges.filter(function (e) {
          return (e[0] === p.to && e[1] !== p.from) || (e[1] === p.to && e[0] !== p.from);
        });
        if (!p.hops || !next.length) return false;
        var pick = next[Math.floor(Math.random() * next.length)];
        p.from = p.to;
        p.to = pick[0] === p.from ? pick[1] : pick[0];
        p.t = 0;
        p.hops--;
      }
      var x = p.from.x + (p.to.x - p.from.x) * p.t;
      var y = p.from.y + (p.to.y - p.from.y) * p.t;
      dot(x, y, 6, 0.22);
      dot(x, y, 2.6, 1);
      return true;
    });

    ctx.globalAlpha = 1;
    frame = requestAnimationFrame(draw);
  }

  // Runs only while the hero is on screen
  function run() {
    if (strength > 0 && !frame) { last = performance.now(); frame = requestAnimationFrame(draw); }
    if (strength <= 0 && frame) { cancelAnimationFrame(frame); frame = 0; ctx.clearRect(0, 0, W, H); }
  }

  if (fine) {
    addEventListener('pointermove', function (e) { mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });
    root.addEventListener('pointerleave', function () { mouse = null; });
  }

  // Back to top
  var up = make('button', 'to-top');
  up.type = 'button';
  up.setAttribute('aria-label', 'Back to top');
  up.innerHTML = '<span aria-hidden="true">↑</span>';
  up.addEventListener('click', function () { scrollTo({ top: 0, behavior: 'smooth' }); });
  document.body.appendChild(up);

  // Scroll: compact nav, hero drifts away, network fades out
  var nav = $('.nav'), heroCopy = $('.hero-copy');
  function onScroll() {
    var p = Math.min(Math.max((scrollY - innerHeight * 0.1) / (innerHeight * 0.75), 0), 1);
    nav.classList.toggle('scrolled', scrollY > 40);
    up.classList.toggle('show', scrollY > 600);
    heroCopy.style.translate = wide.matches && p ? '0 ' + (p * 70) + 'px' : '';
    heroCopy.style.opacity = wide.matches && p ? 1 - p * 0.8 : '';
    strength = 1 - p;
    run();
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', function () { size(); movePill(); onScroll(); });
  size();
  onScroll();
})();
