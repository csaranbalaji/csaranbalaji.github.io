/*
  Extra motion layer, loaded after site.js. It leaves the top section alone.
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
  root.classList.add('motion');

  // Stagger order for bullets and tags
  $$('.tags, .timeline article > ul').forEach(function (list) {
    Array.prototype.forEach.call(list.children, function (li, i) { li.style.setProperty('--i', i); });
  });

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
  addEventListener('resize', movePill);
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

  // Back to top
  var up = make('button', 'to-top');
  up.type = 'button';
  up.setAttribute('aria-label', 'Back to top');
  up.innerHTML = '<span aria-hidden="true">↑</span>';
  up.addEventListener('click', function () { scrollTo({ top: 0, behavior: 'smooth' }); });
  document.body.appendChild(up);

  // Scroll: compact nav and back-to-top button
  var nav = $('.nav');
  function onScroll() {
    nav.classList.toggle('scrolled', scrollY > 40);
    up.classList.toggle('show', scrollY > 600);
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
