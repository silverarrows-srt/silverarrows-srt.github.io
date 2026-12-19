// Legal pages: the headline slides up out of its line mask, the "Back to site" link rolls its letters on hover,
// Plain ES5; under reduced motion everything is shown at once.
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  var h = document.querySelector('.lines');
  if (h) {
    if (reduce || !window.requestAnimationFrame) h.classList.add('in');
    else window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { h.classList.add('in'); }); });
  }
  if (!reduce) {
    each(document.querySelectorAll('[data-roll]'), function (el) {
      var txt = el.textContent.replace(/^\s+|\s+$/g, '');
      var sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.appendChild(document.createTextNode(txt));
      var roll = document.createElement('span');
      roll.className = 'roll';
      roll.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < txt.length; i++) {
        var ch = txt.charAt(i) === ' ' ? '\u00a0' : txt.charAt(i), c = document.createElement('span');
        c.className = 'rl';
        c.setAttribute('data-c', ch);
        c.appendChild(document.createTextNode(ch));
        c.style.webkitTransitionDelay = c.style.transitionDelay = (i * 18) + 'ms';
        roll.appendChild(c);
      }
      el.textContent = '';
      el.appendChild(sr);
      el.appendChild(roll);
      el.classList.add('rolls');
    });
  }
})();
