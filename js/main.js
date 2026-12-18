// Silver Arrows: menu, scroll reveal, photo viewer, contact form, copy buttons, back to top.
// Plain ES5 so it runs on old iPads and phones too.
(function () {
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* ---------- Mobile menu ---------- */
  var menuBtn = document.querySelector('.menu-btn');
  var menu = document.getElementById('menu');
  var menuIcon = menuBtn.querySelector('use');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    var icon = open ? '#i-close' : '#i-menu';
    menuIcon.setAttribute('href', icon);
    menuIcon.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', icon); // iOS 12.0/12.1
  }
  menuBtn.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
  menu.addEventListener('click', function (e) {
    // The tap can land on the number span inside a link, so walk up to the link.
    var el = e.target;
    while (el && el !== menu) { if (el.tagName === 'A') { setMenu(false); return; } el = el.parentNode; }
  });
  // The open menu dims the page. A tap on the dimmed page only closes the menu.
  var nav = document.querySelector('.nav');
  document.addEventListener('click', function (e) {
    if (!menu.classList.contains('open') || menu.contains(e.target) || menuBtn.contains(e.target)) return;
    setMenu(false);
    if (!nav.contains(e.target)) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* ---------- Scroll reveal ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      each(entries, function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    each(reveals, function (el) { io.observe(el); });
  } else {
    each(reveals, function (el) { el.classList.add('in'); });
  }

  /* ---------- Photo viewer ---------- */
  var box = document.querySelector('.lightbox');
  var boxImg = box.querySelector('img');
  var boxCap = box.querySelector('.lightbox-caption');
  var closeBtn = box.querySelector('.lightbox-close');
  var lastFocus = null;
  function openBox(btn) {
    var img = btn.querySelector('img');
    boxImg.src = img.currentSrc || img.src;
    boxImg.alt = img.alt;
    boxCap.textContent = btn.getAttribute('data-caption') || '';
    lastFocus = btn;
    box.setAttribute('data-open', 'true');
    closeBtn.focus();
  }
  function closeBox() {
    if (box.getAttribute('data-open') !== 'true') return;
    box.setAttribute('data-open', 'false');
    if (lastFocus) lastFocus.focus();
  }
  each(document.querySelectorAll('.g-item'), function (btn) {
    btn.addEventListener('click', function () { openBox(btn); });
  });
  box.addEventListener('click', function (e) { if (e.target !== boxImg) closeBox(); });
  box.addEventListener('keydown', function (e) { if (e.key === 'Tab') { e.preventDefault(); closeBtn.focus(); } });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'Esc') { closeBox(); setMenu(false); }
  });

  /* ---------- Contact form (Formspree, no page reload) ---------- */
  var form = document.querySelector('.form');
  var note = form.querySelector('.form-note');
  var sendBtn = form.querySelector('button[type="submit"]');
  var label = sendBtn.querySelector('.btn-label');
  var done = form.querySelector('.form-done');
  var INSTAGRAM = '<a href="https://www.instagram.com/silverarrows_srt/" target="_blank" rel="noopener">Instagram @silverarrows_srt</a>';

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var sending = false;           // stops a double tap from sending twice
  var waitingForNetwork = false; // message kept while offline, sent when back online
  var fixNote = false;
  // The send button turns into a progress bar: a fill sweeps across it while the message is on its way. Fast at
  // first, then slower, and it never claims to be done; it fills to the end only when the message has really gone.
  var bar = document.createElement('span');
  bar.className = 'btn-bar';
  bar.setAttribute('aria-hidden', 'true');
  sendBtn.insertBefore(bar, sendBtn.firstChild);
  var barTimer;
  function barTo(x, ms, ease) {
    bar.style.webkitTransition = bar.style.transition = ms ? 'transform ' + ms + 'ms ' + ease + ', opacity 200ms linear' : 'opacity 200ms linear';
    setX(bar, 'scaleX(' + x + ')');
  }
  function barStart() {
    clearTimeout(barTimer);
    bar.style.opacity = '1';
    barTo(0, 0);
    void bar.offsetWidth;
    barTo(0.9, 7000, 'cubic-bezier(.1,.7,.25,1)');
  }
  function barClear() {
    bar.style.opacity = '0';
    barTimer = setTimeout(function () { barTo(0, 0); }, 220);
  }

  // Each error says how to fix it, not just that something is wrong.
  function fieldProblem(el) {
    var v = el.value.replace(/^\s+|\s+$/g, '');
    if (el.id === 'f-name') return v ? '' : 'Enter your name.';
    if (el.id === 'f-email') {
      if (!v) return 'Enter your email address, so we can reply.';
      return EMAIL_RE.test(v) ? '' : 'Enter a valid email, like name@company.com.';
    }
    if (el.id === 'f-message') return v ? '' : 'Write a short message, so we know how we can help.';
    return '';
  }
  function showProblem(el, msg) {
    var err = document.getElementById(el.id + '-err');
    if (err) err.textContent = msg;
    el.classList.toggle('bad', !!msg);
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    var bad = [];
    each(form.querySelectorAll('[required]'), function (el) {
      var msg = fieldProblem(el);
      showProblem(el, msg);
      if (msg) bad.push(el);
    });
    if (bad.length) {
      bad[0].focus();
      note.textContent = bad.length === 1 ? 'Fix the field marked above to send your message.' : 'Fix the ' + bad.length + ' fields marked above to send your message.';
      fixNote = true;
      return;
    }
    if (form.getAttribute('action').indexOf('YOUR_FORM_ID') !== -1) {
      note.innerHTML = 'The form is not switched on yet. Please message us on ' + INSTAGRAM + '.';
      return;
    }
    send();
  });

  function waitForNetwork() {
    waitingForNetwork = true;
    note.textContent = 'You are offline. Your message is safe here and will send as soon as you are back online.';
  }
  window.addEventListener('online', function () { if (waitingForNetwork && !sending) send(); });

  function send() {
    if (navigator.onLine === false) { waitForNetwork(); return; }
    waitingForNetwork = false;
    fixNote = false;
    sending = true;
    sendBtn.classList.add('busy');
    sendBtn.setAttribute('aria-busy', 'true');
    label.textContent = 'Sending…';
    barStart();
    var sent = false;
    note.textContent = '';
    // On a slow connection, say so instead of leaving people guessing.
    var slow = setTimeout(function () { note.textContent = 'Still sending. Your connection seems slow, please wait.'; }, 8000);
    var data = new FormData(form);
    fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) {
          // Show Formspree's own reason when it sends one (for example a blocked email address).
          return res.json().then(function (body) {
            var msg = body && body.errors && body.errors.length ? body.errors.map(function (x) { var f = x.field ? x.field.charAt(0).toUpperCase() + x.field.slice(1) + ' ' : ''; return f + x.message + '.'; }).join(' ') : '';
            throw new Error(msg || String(res.status));
          }, function () { throw new Error(String(res.status)); });
        }
        sent = true;
        form.reset();
        note.textContent = '';
      })
      .catch(function (err) {
        if (navigator.onLine === false) { waitForNetwork(); return; }
        var reason = err && err.message && !/^\d+$/.test(err.message) && err.name !== 'TypeError' ? err.message + ' ' : '';
        note.innerHTML = 'Could not send. ' + reason.replace(/</g, '&lt;') + 'Your message is still here. Press Send again, or message us on ' + INSTAGRAM + '.';
      })
      .then(function () {
        clearTimeout(slow);
        sendBtn.removeAttribute('aria-busy');
        function ready() {
          sending = false;
          sendBtn.classList.remove('busy', 'sent');
          label.textContent = 'Send message';
        }
        if (!sent) { barClear(); ready(); return; }
        // Sent: the bar runs to the end and the button says so, then the thank-you panel shows
        barTo(1, 250, 'cubic-bezier(.4,0,.2,1)');
        sendBtn.classList.add('sent');
        label.textContent = 'Sent';
        barTimer = setTimeout(function () {
          done.hidden = false;
          done.focus(); // the panel covers the button: move focus to it so screen readers read it out
          bar.style.opacity = '0';
          barTimer = setTimeout(function () { barTo(0, 0); ready(); }, 220);
        }, 700);
      });
  }

  form.addEventListener('input', function (e) {
    var el = e.target;
    if (el.classList && el.classList.contains('bad')) showProblem(el, '');
    if (fixNote && !form.querySelector('.bad')) { note.textContent = ''; fixNote = false; }
  });
  // Check a filled-in field when the visitor leaves it, e.g. a mistyped email.
  form.addEventListener('focusout', function (e) {
    var el = e.target;
    if (el.hasAttribute && el.hasAttribute('required') && el.value) showProblem(el, fieldProblem(el));
  });

  /* ---------- Copy to clipboard (with a fallback for older phones) ---------- */
  var srStatus = document.getElementById('sr-status');
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'absolute'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  each(document.querySelectorAll('.copy-btn'), function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      function done(ok) {
        var msg = ok ? 'Copied' : 'Press and hold to copy';
        btn.textContent = msg;
        btn.classList.toggle('done', ok);
        if (srStatus) srStatus.textContent = ok ? text + ' copied' : 'Could not copy. ' + msg + '.';
        clearTimeout(btn._t);
        btn._t = setTimeout(function () { btn.textContent = 'Copy'; btn.classList.remove('done'); }, 1800);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
      } else {
        done(fallbackCopy(text));
      }
    });
  });

  /* ---------- Back to top: shows after one screen of scrolling ---------- */
  var toTop = document.querySelector('.to-top');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      toTop.classList.toggle('show', window.pageYOffset > window.innerHeight);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Printing: open every FAQ answer, then restore ---------- */
  var openedForPrint = [];
  window.addEventListener('beforeprint', function () {
    each(document.querySelectorAll('.faq details:not([open])'), function (d) { d.setAttribute('open', ''); openedForPrint.push(d); });
  });
  window.addEventListener('afterprint', function () {
    each(openedForPrint, function (d) { d.removeAttribute('open'); });
    openedForPrint = [];
  });

  /* ---------- Motion (council v6) ---------- */
  var docEl = document.documentElement;
  var canIO = 'IntersectionObserver' in window;
  var motionOK = !reduceMotion;
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function setX(el, t) { el.style.webkitTransform = t; el.style.transform = t; }
  function onSeen(el, fn) {
    if (!el) return;
    if (!canIO) { fn(); return; }
    var o = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { o.disconnect(); fn(); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.2 });
    o.observe(el);
  }

  // Spec strip: the digits roll like a timing board and stop on the real value.
  // The real number stays in the page (screen readers, no-JS, print); a rolling copy sits on top, then is removed.
  var odoDds = [];
  if (motionOK && canIO) {
    each(document.querySelectorAll('.specs dd'), function (dd) {
      var t = dd.firstChild;
      if (!t || t.nodeType !== 3) return;
      var val = t.nodeValue.replace(/\s+/g, '');
      if (!/^[\d.]+$/.test(val)) return;
      var real = document.createElement('span');
      real.className = 'odo-real';
      real.appendChild(document.createTextNode(val));
      dd.replaceChild(real, t);
      var odo = document.createElement('span');
      odo.className = 'odo';
      odo.setAttribute('aria-hidden', 'true');
      var cols = [];
      for (var i = 0; i < val.length; i++) {
        var ch = val.charAt(i), c = document.createElement('span');
        if (ch === '.') { c.className = 'odo-x'; c.appendChild(document.createTextNode('.')); }
        else {
          c.className = 'odo-c';
          var strip = document.createElement('span'), html = '';
          strip.className = 'odo-s';
          for (var n = 0; n < 30; n++) html += '<span>' + (n % 10) + '</span>';
          strip.innerHTML = html;
          c.appendChild(strip);
          cols.push({ el: strip, to: 20 + parseInt(ch, 10) });
        }
        odo.appendChild(c);
      }
      dd.insertBefore(odo, real);
      dd.classList.add('odo-on');
      odoDds.push({ dd: dd, odo: odo, cols: cols });
    });
    onSeen(document.querySelector('.specs'), function () {
      setTimeout(function () {
        each(odoDds, function (o, k) {
          var longest = 0;
          each(o.cols, function (col, i) {
            var ms = 1200 + i * 160 + k * 140;
            longest = Math.max(longest, ms);
            col.el.style.webkitTransitionDuration = ms + 'ms';
            col.el.style.transitionDuration = ms + 'ms';
            setX(col.el, 'translateY(' + (-col.to) + 'em)');
          });
          setTimeout(function () {
            o.dd.classList.remove('odo-on');
            if (o.odo.parentNode) o.odo.parentNode.removeChild(o.odo);
          }, longest + 80);
        });
      }, 450);
    });
  }

  // The car (02): the stage pins while you scroll. The car drives in once, nose first (it points left, so it comes
  // from the right), then the datum line, the airflow and each spec line draw in. Nothing runs backwards on scroll up.
  var pin = document.querySelector('.car-pin');
  var stage = pin && pin.querySelector('.car-stage');
  var canSticky = !!(window.CSS && CSS.supports && (CSS.supports('position', 'sticky') || CSS.supports('position', '-webkit-sticky')));
  var pinOn = !!(motionOK && stage && canSticky);
  var figEl, cos, ground, pinTop = 0, pinDist = 1, lastW = 0, driven = false, arrived = false;
  var airSvg = stage && stage.querySelector('.air'), airBase = [];
  // Engine reveal (council v7, after animejs.com): the SA-X first draws itself as a line drawing, nose to tail,
  // the parts come together as you scroll, then the render fills in, grey first, then colour. Built only here, in pin mode.
  var cad = null;
  function sizePin() {
    var vh = window.innerHeight, navH = nav.offsetHeight;
    var sh = stage.offsetHeight;
    pinTop = Math.max(navH + 8, Math.round(navH + (vh - navH - sh) / 2));
    // The exploded view needs more scroll: parts come together, then the render develops
    pinDist = Math.round(vh * (cad ? 2.1 : 1.2));
    stage.style.top = pinTop + 'px';
    if (cad) cad.size();
    pin.style.height = (sh + pinDist) + 'px';
  }
  function startAir() {
    if (!airBase.length) return;
    stage.classList.add('air-on');
    each(airBase, function (b, i) {
      b.style.webkitTransitionDelay = b.style.transitionDelay = (i * 90) + 'ms';
      b.style.strokeDashoffset = '0px';
    });
  }
  function arrive() { arrived = true; ground.classList.add('on'); startAir(); motionReq(); }
  function updPin(vh) {
    var r = pin.getBoundingClientRect();
    var start = vh * 0.85;
    // p: 0 when the stage starts to come up, about 0.3 when it pins, 1 when it lets go
    var p = clamp((start - r.top) / (start - pinTop + pinDist), 0, 1);
    // q: 0 when the stage pins, 1 when it lets go
    var pS = (start - pinTop) / (start - pinTop + pinDist), q = clamp((p - pS) / (1 - pS), 0, 1);
    // Start once the car is on screen: the whole car when it can draw itself, or its top for the drive-in
    var fr = figEl.getBoundingClientRect();
    if (!driven && (cad ? (fr.bottom < vh * 0.96 || p > 0.3) : fr.top < vh * 0.78)) {
      driven = true;
      if (cad) {
        if (p >= 1) { cad.draw.seek(cad.draw.duration); cad.drawn = true; cad.asm(cad.aC = 1); cad.dT = 1; }
        else cad.draw.play();
      } else {
        stage.classList.add('driven');
        setTimeout(arrive, 1050);
      }
    }
    if (cad && driven && !arrived) {
      // The parts come together as you scroll (and apart again if you scroll back) until the render starts to develop
      if (cad.dC === 0 && cad.dT === 0) {
        var aT = clamp(q / 0.42, 0, 1), d = aT - cad.aC;
        cad.aC = Math.abs(d) < 0.002 ? aT : cad.aC + d * 0.14;
        cad.asm(cad.aC);
        if (cad.aC !== aT) motionReq();
      }
      // Then the render develops (grey, then colour); smoothed, never faster than about 0.8 s, never backwards
      if (cad.drawn && cad.aC >= 1) cad.dT = Math.max(cad.dT, clamp((q - 0.48) / 0.28, 0, 1));
      var gap = cad.dT - cad.dC;
      if (gap > 0) cad.dC = Math.min(cad.dT, cad.dC + clamp(gap * 0.12, 0.003, 0.02));
      if (cad.dC > 0) cad.dev(cad.dC);
      if (cad.dC >= 1) arrive(); else if (gap > 0) motionReq();
    }
    if (!arrived) return;
    // The spec lines come in one by one
    var t = cad ? [q > 0.8, q > 0.87, q > 0.94] : [p > 0.72, p > 0.81, p > 0.9];
    each(cos, function (co, i) { if (t[i]) co.classList.add('on'); });
  }
  function buildCad(svgText) {
    var A = window.anime;
    if (driven || !A || !A.timeline || !A.setDashoffset) return;
    var box = document.createElement('div');
    box.innerHTML = svgText;
    var svg = box.querySelector('svg');
    var pic = figEl.querySelector('picture');
    if (!svg || !pic || !svg.querySelector('path').getTotalLength) return;
    svg.setAttribute('class', 'cad');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    // The drawing lies over the render, which stays hidden until the car is whole
    var cw = document.createElement('div');
    cw.className = 'cad-w';
    cw.appendChild(svg);
    figEl.insertBefore(cw, pic.nextSibling);
    // A grey copy of the render sits under it: the car fills in grey first, then the colour copy fades in over it
    var grey = pic.cloneNode(true), gImg = grey.querySelector('img'), gSrc = grey.querySelector('source');
    grey.className = 'grey';
    if (gSrc) gSrc.setAttribute('srcset', 'images/sa-x-side-grey.webp');
    gImg.setAttribute('src', 'images/sa-x-side-grey.png');
    gImg.setAttribute('alt', '');
    gImg.removeAttribute('loading');
    grey.setAttribute('aria-hidden', 'true');
    figEl.insertBefore(grey, pic);
    var sil = svg.querySelectorAll('.cad-p .s'), lines = svg.querySelectorAll('.cad-p .m'),
      fine = svg.querySelectorAll('.cad-p .d'), cls = svg.querySelectorAll('.cad-p .c');
    var fill = svg.querySelector('.cad-fill'), axG = svg.querySelector('.cad-ax'), axes = [];
    var parts = svg.querySelectorAll('.cad-p');
    // Exploded view: the parts sit in one group that grows from 80% as they come home; the labels stay put
    var NS = 'http://www.w3.org/2000/svg', all = document.createElementNS(NS, 'g'), labG = document.createElementNS(NS, 'g');
    svg.insertBefore(all, axG);
    all.appendChild(axG);
    each(parts, function (g) { all.appendChild(g); });
    labG.setAttribute('class', 'cad-lab');
    svg.appendChild(labG);
    var c = { drawn: false, dT: 0, dC: 0, aC: 0, kx: 1, sc: 0.8, wide: true, lab: { v: 0 } };
    function dxOf(g) { return g.getAttribute('data-dx') * c.kx; }
    function el(tag, cl, parent) {
      var e = document.createElementNS(NS, tag);
      if (cl) e.setAttribute('class', cl);
      parent.appendChild(e);
      return e;
    }
    // Assembly axes: a dash-dot centre line along each part's path, a little past both ends
    each(parts, function (g, i) {
      if (!g.getAttribute('data-ax')) return;
      var l = el('path', '', axG);
      l.setAttribute('data-i', i);
      axes.push(l);
    });
    // Labels, after the small tags on the animejs.com engine: a square on each part (hollow while it is apart, filled
    // once home) and a short tag with its name beside it while it floats. Phones get one caption under the car instead.
    var labs = [];
    each(parts, function (g) {
      var lp = g.getAttribute('data-lp').split(' ');
      var L = { g: g, n: g.getAttribute('data-n'), name: g.getAttribute('data-name'), x: +lp[0], y: +lp[1], k: 1,
        lr: +lp[2] || 1, ud: +lp[3] || -1 };
      L.tag = el('rect', 'tag', g);
      L.line = el('path', 'lead', labG);
      L.text = el('text', 'lab', labG);
      el('tspan', 'lab-n', L.text).appendChild(document.createTextNode(L.n + ' '));
      L.text.appendChild(document.createTextNode(L.name.toUpperCase()));
      L.text.setAttribute('text-anchor', 'end');
      labs.push(L);
    });
    var cap = document.createElement('span');
    cap.className = 'cad-cap';
    cap.setAttribute('aria-hidden', 'true');
    figEl.appendChild(cap);
    var capText = '';
    // Where a part's label point is on screen (SVG units), with its slide and the group's scale
    function pt(L) {
      var x = L.x + dxOf(L.g) * L.k, y = L.y + L.g.getAttribute('data-dy') * L.k;
      return [369.5 + (x - 369.5) * c.sc, 137 + (y - 137) * c.sc];
    }
    function drawLabs() {
      var v = c.lab.v;
      each(labs, function (L) {
        L.tag.style.opacity = clamp(v * 2, 0, 1).toFixed(3);
        L.tag.setAttribute('class', L.k > 0 ? 'tag' : 'tag home');
        if (!c.wide) return;
        // A short tag beside the part: out at 45 degrees, then flat, then the name. It fades as the part lands.
        var a = pt(L), u = c.u, dir = L.lr, y = a[1] + L.ud * 12 * u;
        var P = [a, [a[0] + dir * 12 * u, y], [a[0] + dir * 30 * u, y]];
        var fade = clamp(L.k / 0.35, 0, 1), d = 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1), q = clamp(v * 2, 0, 1);
        d += 'L' + (a[0] + (P[1][0] - a[0]) * Math.min(1, q * 2)).toFixed(1) + ' ' + (a[1] + (y - a[1]) * Math.min(1, q * 2)).toFixed(1);
        if (q > 0.5) d += 'L' + (P[1][0] + (P[2][0] - P[1][0]) * (q * 2 - 1)).toFixed(1) + ' ' + y.toFixed(1);
        L.line.setAttribute('d', v > 0 ? d : '');
        L.line.style.opacity = fade.toFixed(3);
        L.text.setAttribute('x', (P[2][0] + dir * 5 * u).toFixed(1));
        L.text.setAttribute('y', (y + 3.6 * u).toFixed(1));
        L.text.setAttribute('text-anchor', dir > 0 ? 'start' : 'end');
        L.text.style.opacity = (clamp(v * 2 - 0.6, 0, 1) * fade).toFixed(3);
      });
    }
    c.size = function () {
      // When the car fills the width (phones, tablets) the parts spread less sideways, so the front wing stays on screen
      var fw = figEl.offsetWidth, sw = stage.offsetWidth, u = 739 / fw;
      c.kx = fw > sw * 0.8 ? 0.55 : 1;
      // Tags beside the parts need the car big enough for 11px text without crowding
      c.u = u;
      c.wide = fw >= 700;
      svg.setAttribute('class', c.wide ? 'cad wide' : 'cad');
      each(axes, function (l) {
        var g = parts[l.getAttribute('data-i')], a = g.getAttribute('data-ax').split(' ');
        var x = +a[0], y = +a[1], dx = dxOf(g), dy = +g.getAttribute('data-dy');
        var n = Math.sqrt(dx * dx + dy * dy), ux = dx / n * 14, uy = dy / n * 14;
        l.setAttribute('d', 'M' + (x - ux).toFixed(1) + ' ' + (y - uy).toFixed(1) + 'L' + (x + dx + ux).toFixed(1) + ' ' +
          (y + dy + uy).toFixed(1));
      });
      var ts = c.wide ? 6 : 11;
      each(labs, function (L) {
        L.tag.setAttribute('x', L.x - ts / 2); L.tag.setAttribute('y', L.y - ts / 2);
        L.tag.setAttribute('width', ts); L.tag.setAttribute('height', ts);
      });
      each(labs, function (L) { L.text.style.fontSize = (11 * u).toFixed(2) + 'px'; });
      c.asm(c.aC);
    };
    function smooth(t) { return t * t * (3 - 2 * t); }
    // Order (data-st in the SVG): chassis and sidepod first, then the wheels, then the wings, the CO2 cartridge last
    function stOf(g) { return parseFloat(g.getAttribute('data-st')) || 0; }
    c.asm = function (a) {
      var moving = null;
      each(labs, function (L) {
        var g = L.g, t = clamp((a - stOf(g)) / 0.7, 0, 1);
        L.k = 1 - smooth(t);
        if (t > 0 && t < 1 && (!moving || stOf(g) >= stOf(moving.g))) moving = L;
        g.setAttribute('transform', L.k ? 'translate(' + (dxOf(g) * L.k).toFixed(2) + ' ' +
          (g.getAttribute('data-dy') * L.k).toFixed(2) + ')' : '');
      });
      c.sc = 0.8 + 0.2 * smooth(a);
      all.setAttribute('transform', a < 1 ? 'translate(369.5 137) scale(' + c.sc.toFixed(4) + ') translate(-369.5 -137)' : '');
      each(axes, function (l) {
        l.style.opacity = (1 - smooth(clamp((a - stOf(parts[l.getAttribute('data-i')])) / 0.5, 0, 1))).toFixed(3);
      });
      fill.style.opacity = a >= 1 ? '1' : '0';
      // Phones: one caption under the car names the part that is moving now
      var txt = moving ? moving.n + ' / 07  ' + moving.name : (a <= 0 ? labs.length + ' parts' : '');
      if (txt !== capText) { capText = txt; cap.textContent = txt; }
      cap.style.opacity = !c.wide && txt && c.lab.v > 0 ? '1' : '0';
      drawLabs();
    };
    c.size();
    // Then the render fills in under the lines in grey, its colour comes up, and the lines fade away
    c.dev = function (d) {
      var tone = smooth(clamp(d / 0.45, 0, 1)), col = smooth(clamp((d - 0.35) / 0.5, 0, 1));
      var ink = 1 - smooth(clamp((d - 0.6) / 0.4, 0, 1));
      grey.style.opacity = tone.toFixed(3);
      grey.style.display = col < 1 ? '' : 'none';
      pic.style.opacity = col < 1 ? col.toFixed(3) : '';
      cw.style.opacity = ink.toFixed(3);
      cw.style.visibility = ink > 0 ? '' : 'hidden';
      // The drawing's paper fill (it hides what is behind the lines) clears as the render comes in
      if (d > 0) {
        fill.style.opacity = labG.style.opacity = (1 - tone).toFixed(3);
        cap.style.opacity = '0';
        each(labs, function (L) { L.tag.style.opacity = (1 - tone).toFixed(3); });
      }
    };
    c.dev(0);
    function markX(l) {
      var x = 0;
      try { x = l.getBBox().x; } catch (e) {}
      l.setAttribute('data-x', x);
    }
    each(sil, markX);
    each(lines, markX);
    each(fine, markX);
    // Like a technical drawing being made: outline first, then the main parts, the hairline detail, then the labels
    function byX(base, span) {
      return function (e) { return base + parseFloat(e.getAttribute('data-x')) / 739 * span; };
    }
    var guides = [axG];
    each(cls, function (l) { guides.push(l); });
    c.draw = A.timeline({ autoplay: false, update: function () { c.asm(c.aC); },
      complete: function () { c.drawn = true; motionReq(); } })
      .add({ targets: sil, strokeDashoffset: [A.setDashoffset, 0], duration: 1100, easing: 'easeInOutSine',
        delay: byX(0, 600) }, 0)
      .add({ targets: lines, strokeDashoffset: [A.setDashoffset, 0], duration: 600, easing: 'easeOutSine',
        delay: byX(250, 1100) }, 0)
      .add({ targets: fine, strokeDashoffset: [A.setDashoffset, 0], duration: 500, easing: 'easeOutSine',
        delay: byX(650, 1100) }, 0)
      .add({ targets: guides, opacity: [0, 1], duration: 700, easing: 'linear' }, 900)
      .add({ targets: c.lab, v: [0, 1], duration: 1000, easing: 'easeInOutSine' }, 1300);
    c.draw.seek(0);
    stage.classList.add('cad-on');
    cad = c;
    sizePin();
  }
  function loadCad() {
    if (!window.anime || !window.XMLHttpRequest) return;
    var x = new XMLHttpRequest();
    x.open('GET', 'images/sa-x-lines.svg?v=19');
    x.onload = function () { if (x.status === 200) buildCad(x.responseText); };
    x.send();
  }
  if (pinOn) {
    stage.classList.remove('reveal');
    docEl.classList.add('pin');
    figEl = stage.querySelector('.car-figure');
    cos = stage.querySelectorAll('.co');
    ground = stage.querySelector('.bp-ground');
    var pinImg = stage.querySelector('img');
    if (pinImg && !pinImg.complete) pinImg.addEventListener('load', function () { sizePin(); motionFrame(); });
    lastW = window.innerWidth;
    sizePin();
    loadCad();
    // Airflow: each line draws in from the nose, then a pulse copy of it runs nose to tail.
    if (airSvg && airSvg.querySelector('path').getTotalLength) {
      each(airSvg.querySelectorAll('.air-b'), function (b) {
        var pulse = b.cloneNode(false);
        pulse.setAttribute('class', 'air-p');
        airSvg.appendChild(pulse);
        var L = Math.ceil(b.getTotalLength());
        b.style.strokeDasharray = L + 'px ' + L + 'px';
        b.style.strokeDashoffset = L + 'px';
        airBase.push(b);
      });
      stage.classList.add('air-draw');
      if (canIO) {
        new IntersectionObserver(function (en) { stage.classList.toggle('air-vis', en[0].isIntersecting); }).observe(stage);
      } else stage.classList.add('air-vis');
    }
  }

  // Season: a line fills down the timeline as you scroll; the race at the end inverts when the line reaches it.
  var tl = document.querySelector('.timeline');
  var tlItems = tl ? tl.querySelectorAll('li') : [];
  var beamOn = !!(motionOK && tl);
  if (beamOn) docEl.classList.add('beam');
  function updBeam(vh) {
    var r = tl.getBoundingClientRect(), line = vh * 0.62;
    tl.style.setProperty('--p', clamp((line - r.top) / r.height, 0, 1).toFixed(4));
    each(tlItems, function (li) { li.classList.toggle('lit', line - li.getBoundingClientRect().top > 30); });
  }

  var motionTicking = false;
  function motionFrame() {
    motionTicking = false;
    var vh = window.innerHeight;
    if (pinOn) updPin(vh);
    if (beamOn) updBeam(vh);
  }
  function motionReq() {
    if (motionTicking) return;
    motionTicking = true;
    window.requestAnimationFrame(motionFrame);
  }
  if (pinOn || beamOn) {
    window.addEventListener('scroll', motionReq, { passive: true });
    window.addEventListener('resize', function () {
      // Only a width change re-sizes the pin, so the phone toolbar sliding in and out does not make it jump.
      if (pinOn && window.innerWidth !== lastW) { lastW = window.innerWidth; sizePin(); }
      motionReq();
    });
    window.addEventListener('load', function () { if (pinOn) sizePin(); motionReq(); });
    motionFrame();
  }

  // Gallery on phones: a swipe strip with a counter and a bar.
  var gal = document.querySelector('.gallery');
  var meter = document.querySelector('.g-meter');
  if (gal && meter) {
    var gCount = meter.querySelector('.g-count'), gBar = meter.querySelector('.g-bar i');
    var gTotal = gal.children.length, gTick = false;
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    var updGal = function () {
      gTick = false;
      var max = gal.scrollWidth - gal.clientWidth;
      var p = max > 0 ? clamp(gal.scrollLeft / max, 0, 1) : 0;
      gCount.textContent = two(Math.round(p * (gTotal - 1)) + 1) + ' / ' + two(gTotal);
      setX(gBar, 'scaleX(' + (1 / gTotal + p * (1 - 1 / gTotal)).toFixed(4) + ')');
    };
    gal.addEventListener('scroll', function () {
      if (gTick) return;
      gTick = true;
      window.requestAnimationFrame(updGal);
    }, { passive: true });
    updGal();
  }

  // Magnetic "Sponsor us": on laptops and desktops the button leans toward the cursor when it comes close,
  // at most 6px, and settles back when it leaves. Off on touch screens and under reduced motion.
  var mags = document.querySelectorAll('.mag');
  if (mags.length && !reduceMotion && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var mx = 0, my = 0, mTick = false, R = 28, MAX = 6;
    function magFrame() {
      mTick = false;
      // read every box first, then write, so the browser lays out once
      var rs = [];
      each(mags, function (el) { rs.push(el.getBoundingClientRect()); });
      each(mags, function (el, i) {
        var r = rs[i];
        var hw = r.width / 2 + R, hh = r.height / 2 + R;
        var dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height / 2);
        var tx = 0, ty = 0, near = r.width > 0 && Math.abs(dx) < hw && Math.abs(dy) < hh;
        if (near) {
          tx = dx / hw * MAX; ty = dy / hh * MAX * 0.6;
          var d = Math.sqrt(tx * tx + ty * ty);
          if (d > MAX) { tx = tx / d * MAX; ty = ty / d * MAX; }
        }
        var v = tx.toFixed(1) + '|' + ty.toFixed(1);
        if (el._mag === v) return;
        el._mag = v;
        el.classList.toggle('near', near);
        el.style.setProperty('--mx', tx.toFixed(1) + 'px');
        el.style.setProperty('--my', ty.toFixed(1) + 'px');
      });
    }
    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (!mTick) { mTick = true; window.requestAnimationFrame(magFrame); }
    }, { passive: true });
    document.addEventListener('mouseleave', function () { mx = my = -9999; magFrame(); });
  }

  // Footer: the page lifts away to show it, but only when the whole footer fits on the screen.
  var foot = document.querySelector('.footer');
  function fitFoot() { if (foot) docEl.classList.toggle('reveal-foot', foot.offsetHeight <= window.innerHeight - nav.offsetHeight); }
  fitFoot();
  window.addEventListener('resize', fitFoot);
  window.addEventListener('load', fitFoot);

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
