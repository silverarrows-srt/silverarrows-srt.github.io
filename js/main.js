// Silver Arrows: menu, reveals, photo viewer, contact form, copy, back to top, text roll, split-flap boards,
// foil spec card, car blueprint, stacking season cards, the car on every scroll, footer clock.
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
    document.documentElement.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    var icon = open ? '#i-close' : '#i-menu';
    menuIcon.setAttribute('href', icon);
    menuIcon.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', icon); // iOS 12.0/12.1
  }
  menuBtn.addEventListener('click', function () {
    var open = !menu.classList.contains('open');
    setMenu(open);
    // Keyboard users land in the menu (it comes before the button in the page, so Tab alone would skip it)
    if (open) { var first = menu.querySelector('a'); if (first) setTimeout(function () { first.focus(); }, 40); }
  });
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
  var reveals = document.querySelectorAll('.reveal, .lines, .shard');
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
    if (e.key === 'Escape' || e.key === 'Esc') {
      closeBox();
      if (menu.classList.contains('open') && menu.contains(document.activeElement)) menuBtn.focus();
      setMenu(false);
    }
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
    // translate, not scale, so the liquid edge at its front keeps its shape
    setX(bar, 'translate3d(' + ((x - 1) * 100).toFixed(2) + '%,0,0)');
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
        var pc = document.querySelector('.park-car');
        if (pc && !reduceMotion) pc.classList.add('gone'); // the parked car drives off with the message
        barTimer = setTimeout(function () {
          done.hidden = false;
          done.focus(); // the panel covers the button: move focus to it so screen readers read it out
          bar.style.opacity = '0';
          barTimer = setTimeout(function () { barTo(0, 0); ready(); }, 220);
        }, 1000); // a full second on "Sent" so it reads as done before the panel covers it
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

  var finePointer = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  // Text roll (council v11): on links and buttons each letter rolls up and a copy rolls in from below, one after
  // another. Pointer hover and keyboard focus only; on touch the button just presses. The real text stays for
  // screen readers; the letters are hidden from them.
  if (motionOK) {
    each(document.querySelectorAll('[data-roll]'), function (el) {
      var t = null;
      each(el.childNodes, function (n) { if (n.nodeType === 3 && /\S/.test(n.nodeValue)) t = n; });
      if (!t) return;
      var txt = t.nodeValue.replace(/^\s+|\s+$/g, '');
      var sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.appendChild(document.createTextNode(txt));
      var roll = document.createElement('span');
      roll.className = 'roll';
      roll.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < txt.length; i++) {
        var ch = txt.charAt(i), c = document.createElement('span');
        c.className = 'rl';
        c.setAttribute('data-c', ch === ' ' ? '\u00a0' : ch);
        c.appendChild(document.createTextNode(ch === ' ' ? '\u00a0' : ch));
        c.style.webkitTransitionDelay = c.style.transitionDelay = (i * 18) + 'ms';
        roll.appendChild(c);
      }
      el.replaceChild(roll, t);
      el.insertBefore(sr, roll);
      el.classList.add('rolls');
    });
  }

  // Split-flap boards (council v11): the spec values and the season dates flip through a few characters and land
  // on the real value, like a departure board. The real value stays in the page for screen readers, no-JS and print.
  var FLAP_SET = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.:-/';
  var boards = [];
  each(document.querySelectorAll('[data-flap]'), function (el) {
    var val = el.getAttribute('data-flap').toUpperCase();
    var sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.appendChild(document.createTextNode(el.getAttribute('aria-label') || el.textContent));
    var vis = document.createElement('span');
    vis.className = 'flaps';
    vis.setAttribute('aria-hidden', 'true');
    var cells = [];
    for (var i = 0; i < val.length; i++) {
      var ch = val.charAt(i);
      if (ch === ' ') { var gap = document.createElement('span'); gap.className = 'fgap'; vis.appendChild(gap); continue; }
      var c = document.createElement('span');
      c.className = 'fc' + (ch === '.' ? ' fdot' : '');
      // static top and bottom halves, plus the two leaves that turn
      c.innerHTML = '<span class="fh ft"><b></b></span><span class="fh fb"><b></b></span>' +
        '<span class="fh ft fl1"><b></b></span><span class="fh fb fl2"><b></b></span>';
      var b = c.querySelectorAll('b');
      vis.appendChild(c);
      cells.push({ el: c, b: b, to: ch, cur: ch });
      for (var k = 0; k < 4; k++) b[k].textContent = ch;
    }
    el.textContent = '';
    el.removeAttribute('aria-label');
    el.appendChild(sr);
    el.appendChild(vis);
    el.classList.add('board-on');
    boards.push({ el: el, cells: cells });
  });
  function flapRun(bd) {
    var D = 110, STAGGER = 35, MAX = 9;
    each(bd.cells, function (c, i) {
      if (c.to === '.') return;
      var n = 4 + Math.floor(Math.random() * (MAX - 4)), seq = [];
      for (var k = 0; k < n - 1; k++) seq.push(FLAP_SET.charAt(1 + Math.floor(Math.random() * (FLAP_SET.length - 1))));
      seq.push(c.to);
      c.cur = ' ';
      each(c.b, function (x) { x.textContent = ' '; });
      var step = 0;
      function flip() {
        var from = c.cur, to = seq[step];
        c.b[0].textContent = to;   // static top shows the next character
        c.b[1].textContent = from; // static bottom still shows the current one
        c.b[2].textContent = from; // the top leaf falls away with the current character
        c.b[3].textContent = to;   // the bottom leaf comes down with the next one
        c.el.classList.remove('go');
        void c.el.offsetWidth;
        c.el.classList.add('go');
        c.cur = to;
        step++;
        if (step < seq.length) setTimeout(flip, D);
        else setTimeout(function () { c.el.classList.remove('go'); c.b[1].textContent = to; }, D);
      }
      setTimeout(flip, 120 + i * STAGGER);
    });
  }
  if (motionOK && canIO) {
    each(boards, function (bd) {
      each(bd.cells, function (c) { if (c.to !== '.') each(c.b, function (x) { x.textContent = ' '; }); });
      onSeen(bd.el, function () { flapRun(bd); });
    });
  }

  // Foil (council v11): one card only, the spec sheet. A sheen and a soft glare follow the cursor and the card tilts
  // a few degrees. On touch, the sheen moves as the card scrolls past and follows a finger drag. Only transform moves.
  var holoScroll = null;
  var holo = document.querySelector('[data-holo]');
  if (holo && motionOK) {
    var hTilt = holo.querySelector('.holo-tilt'), hFoil = holo.querySelector('.holo-foil'), hGlare = holo.querySelector('.holo-glare');
    var hx = 0.5, hy = 0.5, hTick = false, hHover = false;
    var holoDraw = function () {
      hTick = false;
      setX(hFoil, 'translate3d(' + ((0.5 - hx) * 40).toFixed(2) + '%,' + ((0.5 - hy) * 30).toFixed(2) + '%,0)');
      setX(hGlare, 'translate3d(' + ((hx - 0.5) * 50).toFixed(2) + '%,' + ((hy - 0.5) * 50).toFixed(2) + '%,0)');
      if (hHover) setX(hTilt, 'perspective(1600px) rotateX(' + ((0.5 - hy) * 2.5).toFixed(2) + 'deg) rotateY(' + ((hx - 0.5) * 3.5).toFixed(2) + 'deg)');
    };
    var holoReq = function () { if (!hTick) { hTick = true; window.requestAnimationFrame(holoDraw); } };
    var holoAt = function (cx, cy) {
      var r = holo.getBoundingClientRect();
      hx = clamp((cx - r.left) / r.width, 0, 1);
      hy = clamp((cy - r.top) / r.height, 0, 1);
      holoReq();
    };
    holo.classList.add('holo-on');
    if (finePointer) {
      holo.addEventListener('mouseenter', function () { hHover = true; holo.classList.add('holo-hover'); });
      holo.addEventListener('mousemove', function (e) { holoAt(e.clientX, e.clientY); });
      holo.addEventListener('mouseleave', function () {
        hHover = false; holo.classList.remove('holo-hover');
        setX(hTilt, ''); hx = hy = 0.5; holoReq();
      });
    } else {
      holo.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (t) holoAt(t.clientX, t.clientY); }, { passive: true });
    }
    // Scroll moves the sheen too (all devices): it crosses the card as the card crosses the screen
    holoScroll = function (vh) {
      if (hHover) return;
      var r = holo.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      hx = clamp((vh - r.top) / (vh + r.height), 0, 1);
      hy = 0.35 + hx * 0.3;
      holoReq();
    };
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
    pinDist = Math.round(vh * (cad ? (window.innerWidth < 640 ? 1.3 : 1.7) : 1.2));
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
  function arrive() {
    arrived = true; ground.classList.add('on'); startAir(); motionReq();
    var st = stage.querySelector('.sm-state');
    if (st) st.textContent = 'Assembled';
  }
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
    x.open('GET', 'images/sa-x-lines.svg?v=37');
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

  // Season: the three cards stack as you scroll (CSS sticky). Each card that is covered sinks back a little and
  // dims, so the newest event sits on top. Transform and opacity only.
  var stackCards = document.querySelectorAll('.st-card');
  var canSticky2 = !!(window.CSS && CSS.supports && (CSS.supports('position', 'sticky') || CSS.supports('position', '-webkit-sticky')));
  var stackOn = !!(motionOK && stackCards.length > 1 && canSticky2);
  var stackShades = [];
  if (stackOn) {
    docEl.classList.add('stacking');
    each(stackCards, function (c) {
      var s = document.createElement('span');
      s.className = 'st-shade';
      s.setAttribute('aria-hidden', 'true');
      c.appendChild(s);
      stackShades.push(s);
    });
  }
  function updStack() {
    var rs = [];
    each(stackCards, function (c) { rs.push(c.getBoundingClientRect()); });
    each(stackCards, function (c, i) {
      var next = rs[i + 1];
      var k = 0;
      if (next) k = clamp((rs[i].bottom - next.top) / rs[i].height, 0, 1);
      var v = k.toFixed(3);
      if (c._k === v) return;
      c._k = v;
      setX(c, k ? 'scale(' + (1 - k * 0.05).toFixed(4) + ')' : '');
      stackShades[i].style.opacity = (k * 0.55).toFixed(3);
    });
  }

  // Apple-style reading light: in the two lead paragraphs each word lights up as you scroll through it.
  // The words stay real text for screen readers; without motion they are simply all lit.
  var hls = [];
  if (motionOK && canIO) {
    each(document.querySelectorAll('[data-hl]'), function (el) {
      var words = el.textContent.replace(/^\s+|\s+$/g, '').split(/\s+/), ws = [];
      el.textContent = '';
      each(words, function (w, i) {
        var sp = document.createElement('span');
        sp.className = 'hw';
        sp.appendChild(document.createTextNode(w));
        el.appendChild(sp);
        if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
        ws.push(sp);
      });
      hls.push({ el: el, ws: ws, n: -1 });
    });
    if (hls.length) docEl.classList.add('hl-on');
  }
  function updHl(vh) {
    each(hls, function (h) {
      var r = h.el.getBoundingClientRect();
      if (r.bottom < -40 || r.top > vh + 40) return;
      var p = clamp((vh * 0.88 - r.top) / (vh * 0.4 + r.height), 0, 1);
      var n = Math.round(p * h.ws.length);
      if (n === h.n) return;
      each(h.ws, function (w, i) { w.classList.toggle('on', i < n); });
      h.n = n;
    });
  }

  // Apple-style photo reveal: the team-mat photo grows from an inset frame to the full column as it scrolls in.
  // Tablets and up only (on phones it lives in the swipe strip). Transform only.
  var growPic = document.querySelector('.g-wide picture');
  var growOn = !!(motionOK && growPic && window.matchMedia && window.matchMedia('(min-width: 640px)').matches);
  if (growOn) docEl.classList.add('grow');
  function updGrow(vh) {
    var r = growPic.parentNode.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    var p = clamp((vh - r.top) / (vh * 0.75), 0, 1);
    p = p * p * (3 - 2 * p);
    setX(growPic, p < 1 ? 'scale(' + (0.86 + 0.14 * p).toFixed(4) + ')' : '');
  }

  // The car on scroll, real renders only. 01: as the hero scrolls away the camera rises over the car: the side
  // view tips away and the team's top-down render takes its place, same length, nose still pointing left.
  // 05: in the contact chapter it rolls in and parks (drives off when a message is sent).
  var heroCar = document.querySelector('.hero-car'), hMove = document.querySelector('.hero-move'),
    hTrack = document.querySelector('.hero-car .track'), hSide = document.querySelector('.hero-side'), hPlan = null;
  var parkEl = document.querySelector('.park'), parkCar = document.querySelector('.park-car');
  var rideOn = !!(motionOK && heroCar && hMove && hSide);
  function put(el, v) { if (el._v === v) return; el._v = v; setX(el, v); }
  function op(el, v) { v = v.toFixed(3); if (el && el._o !== v) { el._o = v; el.style.opacity = v; } }
  if (rideOn) {
    // The top view only loads after the page has (nothing it shows is needed for the first paint)
    var addPlan = function () {
      var pic = document.createElement('picture');
      pic.className = 'hero-plan';
      pic.setAttribute('aria-hidden', 'true');
      pic.innerHTML = '<source type="image/webp" srcset="images/sa-x-plan.webp?v=37"><img src="images/sa-x-plan.png?v=37" width="996" height="383" alt="">';
      hMove.appendChild(pic);
      hPlan = pic;
      docEl.classList.add('rise');
      motionReq();
    };
    if (document.readyState === 'complete') setTimeout(addPlan, 0);
    else window.addEventListener('load', function () { setTimeout(addPlan, 0); });
  }
  function updRide(vh) {
    var r, p, e;
    // 01: measured from the top of the page, so the car is always home at rest (on phones it sits high on the first screen)
    r = heroCar.getBoundingClientRect();
    var sy = window.pageYOffset || docEl.scrollTop || 0;
    p = clamp(sy / Math.max(200, r.top + sy + r.height * 0.9), 0, 1);
    e = p * p * (3 - 2 * p);
    if (hPlan) {
      // the side view tips down and fades; the plan view opens up from a thin sliver, like a camera rising over it
      var a = clamp((e - 0.1) / 0.32, 0, 1), b = clamp((e - 0.36) / 0.4, 0, 1); // one car at a time: a short handover, never a double image
      put(hSide, a > 0 ? 'scale(' + (1 - 0.06 * a).toFixed(4) + ',' + (1 - 0.55 * a).toFixed(4) + ')' : '');
      op(hSide, 1 - a);
      put(hPlan, b < 1 ? 'scale(' + (0.94 + 0.06 * b).toFixed(4) + ',' + (0.25 + 0.75 * b).toFixed(4) + ')' : '');
      op(hPlan, b);
    }
    op(hTrack, 1 - clamp(p * 2.2, 0, 1));
    if (parkEl && !parkCar.classList.contains('gone')) {
      r = parkEl.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh + 100) {
        p = clamp((vh - r.top) / (vh * 0.55), 0, 1);
        e = 1 - Math.pow(1 - p, 3); // rolls in and brakes to a stop
        put(parkCar, e < 1 ? 'translate3d(' + ((1 - e) * (parkCar.offsetWidth + 24)).toFixed(1) + 'px,0,0)' : '');
      }
    }
  }

  var motionTicking = false;
  function motionFrame() {
    motionTicking = false;
    var vh = window.innerHeight;
    if (pinOn) updPin(vh);
    if (stackOn) updStack(vh);
    if (hls.length) updHl(vh);
    if (growOn) updGrow(vh);
    if (rideOn) updRide(vh);
    if (holoScroll) holoScroll(vh);
  }
  function motionReq() {
    if (motionTicking) return;
    motionTicking = true;
    window.requestAnimationFrame(motionFrame);
  }
  if (pinOn || stackOn || holoScroll || hls.length || growOn || rideOn) {
    window.addEventListener('scroll', motionReq, { passive: true });
    window.addEventListener('resize', function () {
      // Only a width change re-sizes the pin, so the phone toolbar sliding in and out does not make it jump.
      if (pinOn && window.innerWidth !== lastW) { lastW = window.innerWidth; sizePin(); }
      motionReq();
    });
    window.addEventListener('load', function () { if (pinOn) sizePin(); motionReq(); });
    motionFrame();
  }

  // On the car (partners): pick a partner and the front wing photo zooms to their logo while the rest dims.
  // Never past 1.25 screen pixels per photo pixel, so the logos stay sharp. Tap the same partner again to zoom out.
  (function () {
    var fig = document.querySelector('.oncar'), picks = fig && fig.querySelector('.oc-picks');
    if (!picks) return;
    var frame = fig.querySelector('.oc-frame'), zoom = fig.querySelector('.oc-zoom'), focus = fig.querySelector('.oc-focus');
    var btns = picks.querySelectorAll('button'), IW = 2576, IH = 1449, cur = -1;
    picks.hidden = false;
    var show = function (i) {
      cur = i;
      each(btns, function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      if (i < 0) { fig.classList.remove('oc-on'); setX(zoom, ''); return; }
      var r = btns[i].getAttribute('data-oc').split(',');
      var x = +r[0], y = +r[1], w = +r[2], h = +r[3], FW = frame.offsetWidth, FH = frame.offsetHeight, f = FW / IW;
      // the logo fills about 60% of the frame (80% on phones), capped at 1.25 css px per photo px
      var z = Math.max(1, Math.min(FW * (FW < 640 ? 0.8 : 0.6) / (w * f), FH * 0.7 / (h * f), 1.25 / f));
      var tx = FW / 2 - (x + w / 2) * f * z, ty = FH / 2 - (y + h / 2) * f * z;
      tx = Math.min(0, Math.max(FW - FW * z, tx)); ty = Math.min(0, Math.max(FH - FH * z, ty));
      setX(zoom, 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + z.toFixed(4) + ')');
      var px = 12 / (f * z); // 12 screen px of breathing room round the logo, in photo px
      focus.style.left = ((x - px) / IW * 100).toFixed(2) + '%'; focus.style.top = ((y - px) / IH * 100).toFixed(2) + '%';
      focus.style.width = ((w + 2 * px) / IW * 100).toFixed(2) + '%'; focus.style.height = ((h + 2 * px) / IH * 100).toFixed(2) + '%';
      fig.classList.add('oc-on');
    };
    each(btns, function (b, i) { b.addEventListener('click', function () { show(cur === i ? -1 : i); }); });
    var lastOW = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth !== lastOW) { lastOW = window.innerWidth; if (cur >= 0) show(cur); } });
  })();

  // Views (council v13): one stage, one car, and the camera moves round it: side, rear three-quarter, then it rises
  // over the car (top) and pushes in on the front wing logos. Only the team's real renders, lined up on one ground line.
  // Tablets and up: the stage pins and scroll moves the camera. Phones: no second pin; a swipe moves it.
  // No JS, reduced motion and print: the three views side by side.
  var cam = document.querySelector('.cam');
  var camStage = cam && cam.querySelector('.cam-stage');
  var camOn = !!(motionOK && camStage && camStage.querySelectorAll('.cam-v').length === 3);
  if (camOn) {
    var camPin = cam.querySelector('.cam-pin');
    var camVs = camStage.querySelectorAll('.cam-v'), camImgs = camStage.querySelectorAll('.cam-v img');
    var camBtns = cam.querySelectorAll('.cam-steps button'), camLine = cam.querySelector('.cam-line i');
    var camMark = cam.querySelector('.cm-cam'), camRead = document.querySelector('.cam-read');
    var camCount = camRead && camRead.querySelector('.cam-count'), camName = camRead && camRead.querySelector('.cam-name');
    var CAM_NAMES = ['Side', 'Rear three-quarter', 'Top', 'Front wing'];
    // image px: [width, height, alpha bottom, centre x] (side, rear) and the wing box in the top view
    var SIDE = [739, 274, 261, 369], REAR = [649, 321, 308, 324], TOP = [889, 1385, 1365];
    var WING = { x: 443, y: 1211, w: 781, h: 314 };
    var camScroll = !!(canSticky && window.matchMedia && window.matchMedia('(min-width: 640px)').matches);
    var camT = 0, camShown = -1, camGeo = null, camDist = 1, camTop = 0, camAnim = null;
    docEl.classList.add('cam-live');
    cam.classList.add(camScroll ? 'cam-scroll' : 'cam-swipe');
    if (camScroll) docEl.classList.add('cam-scroll');
    var place = function (img, w, h, l, t) {
      img.style.width = w.toFixed(1) + 'px'; img.style.height = h.toFixed(1) + 'px';
      img.style.left = l.toFixed(1) + 'px'; img.style.top = t.toFixed(1) + 'px';
    };
    var camSize = function () {
      var vw = window.innerWidth, vh = window.innerHeight, navH = nav.offsetHeight;
      var W = camStage.offsetWidth;
      var H = Math.round(Math.min(W * (vw < 640 ? 0.78 : 0.5625), 520, camScroll ? vh - navH - 120 : 9999));
      H = Math.max(H, 220);
      camStage.style.height = H + 'px';
      var G = H * 0.8, s, w, g = {};
      // side
      w = Math.min(W * 0.86, SIDE[0], H * 0.6 * SIDE[0] / SIDE[1]); s = w / SIDE[0];
      place(camImgs[0], w, SIDE[1] * s, W / 2 - SIDE[3] * s, G - SIDE[2] * s);
      // rear three-quarter
      w = Math.min(W * 0.74, REAR[0], H * 0.66 * REAR[0] / REAR[1]); s = w / REAR[0];
      place(camImgs[1], w, REAR[1] * s, W / 2 - REAR[3] * s, G - REAR[2] * s);
      // top: nose down, cut off at the cockpit (faded), wing near the foot
      var th = Math.min(H * 0.92, TOP[1]); s = th / TOP[1];
      var tl = W / 2 - TOP[0] * s / 2, tt = H * 0.96 - TOP[2] * s;
      place(camImgs[2], TOP[0] * s, th, tl, tt);
      // the push-in: wing as wide as the stage allows without going past about 1.25x its real pixels
      var ww = WING.w * s;
      var z = Math.min(W * 0.9, WING.w * 1.25, H * 0.7 * WING.w / WING.h) / ww;
      g.z = Math.max(1, z);
      g.ox = WING.x * s; g.oy = WING.y * s;
      g.dx = W / 2 - (tl + g.ox); g.dy = H * 0.52 - (tt + g.oy);
      g.W = W; g.H = H;
      camImgs[2].style.webkitTransformOrigin = camImgs[2].style.transformOrigin = g.ox.toFixed(1) + 'px ' + g.oy.toFixed(1) + 'px';
      camGeo = g;
      if (camScroll) {
        camTop = Math.max(navH + 8, Math.round(navH + (vh - navH - camPin.offsetHeight) / 2));
        camPin.style.top = camTop + 'px';
        camDist = Math.round(vh * 1.5);
        cam.style.height = (camPin.offsetHeight + camDist) + 'px';
      }
      camShown = -1;
      camDraw(camT);
    };
    var fade = function (d) { d = Math.abs(d); return d <= 0.34 ? 1 : (d >= 0.5 ? 0 : 1 - (d - 0.34) / 0.16); };
    var two = function (n) { return '0' + n; };
    // plan-view camera mark: round the side to the back, up over the middle, then forward to the nose
    var markAt = function (t) {
      var a, x, y;
      if (t <= 1) { a = (90 - 60 * t) * Math.PI / 180; x = 32 + 24 * Math.cos(a); y = 32 + 24 * Math.sin(a); }
      else if (t <= 2) { var u = t - 1; x = 52.8 + (32 - 52.8) * u; y = 44 + (32 - 44) * u; }
      else { x = 32 - 16 * (t - 2); y = 32; }
      camMark.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')');
    };
    var camDraw = function (t) {
      var g = camGeo; if (!g) return;
      var d, o, tf;
      // 0 side and 1 rear: the camera swings round, so the car slides across and the shot cuts on the way
      d = t; o = fade(d);
      tf = o > 0 ? 'translate3d(' + (-d * g.W * 0.1).toFixed(1) + 'px,0,0) scale(' + (1 - 0.04 * Math.abs(d)).toFixed(4) + ')' : 'none';
      camVs[0].style.opacity = o.toFixed(3); setX(camVs[0], tf);
      d = t - 1; o = fade(d);
      var tx = d < 0 ? -d * g.W * 0.1 : 0, dy = d > 0 ? d * g.H * 0.12 : 0; // in from the right, out downwards as the camera rises
      tf = o > 0 ? 'translate3d(' + tx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0) scale(' + (1 - 0.04 * Math.abs(d)).toFixed(4) + ')' : 'none';
      camVs[1].style.opacity = o.toFixed(3); setX(camVs[1], tf);
      // 2 top: the camera rises (the car comes down into frame), then 3: it pushes in on the wing, same picture
      d = t - 2; o = d >= 0 ? 1 : fade(d);
      camVs[2].style.opacity = o.toFixed(3);
      setX(camVs[2], d < 0 && o > 0 ? 'translate3d(0,' + (d * g.H * 0.12).toFixed(1) + 'px,0)' : 'none');
      var u = clamp(d, 0, 1); u = u * u * (3 - 2 * u);
      setX(camImgs[2], u > 0 ? 'translate3d(' + (u * g.dx).toFixed(1) + 'px,' + (u * g.dy).toFixed(1) + 'px,0) scale(' + (1 + (g.z - 1) * u).toFixed(4) + ')' : 'none');
      setX(camLine, 'scaleX(' + (t / 3).toFixed(4) + ')');
      markAt(t);
      var k = Math.round(t);
      if (k !== camShown) {
        camShown = k;
        each(camBtns, function (b, i) { b.setAttribute('aria-pressed', i === k ? 'true' : 'false'); });
        if (camCount) { camCount.textContent = two(k + 1) + ' / 04'; camName.textContent = CAM_NAMES[k]; }
      }
    };
    // scroll: pinned, with a short hold at each view
    var camFromScroll = function () {
      var r = cam.getBoundingClientRect();
      if (r.bottom < -50 || r.top > window.innerHeight + 50) return;
      var p = clamp((camTop - r.top) / camDist, 0, 1) * 3;
      var k = Math.min(2, Math.floor(p)), f = p - k;
      f = clamp((f - 0.12) / 0.76, 0, 1);
      camT = k + f * f * (3 - 2 * f);
      camDraw(camT);
    };
    var camGo = function (to) {
      if (camScroll) {
        var r = cam.getBoundingClientRect(), y = (window.pageYOffset || docEl.scrollTop) + r.top - camTop;
        var f = to === 0 ? 0 : to === 3 ? 1 : (to / 3);
        window.scrollTo(0, Math.round(y + f * camDist + (to > 0 && to < 3 ? 2 : 0)));
        return;
      }
      var from = camT, t0 = null;
      if (camAnim) window.cancelAnimationFrame(camAnim);
      var step = function (ts) {
        if (t0 === null) t0 = ts;
        var q = clamp((ts - t0) / 520, 0, 1); q = 1 - Math.pow(1 - q, 3);
        camT = from + (to - from) * q; camDraw(camT);
        camAnim = q < 1 ? window.requestAnimationFrame(step) : null;
      };
      camAnim = window.requestAnimationFrame(step);
    };
    each(camBtns, function (b) { b.addEventListener('click', function () { camGo(+b.getAttribute('data-cam')); }); });
    if (camScroll) {
      window.addEventListener('scroll', function () { window.requestAnimationFrame(camFromScroll); }, { passive: true });
    } else {
      // swipe: the camera follows the finger, then settles on the nearest view (or the next one on a flick)
      var sx = 0, sy = 0, st0 = 0, sTime = 0, sDrag = false, sAxis = 0;
      camStage.addEventListener('touchstart', function (e) {
        var p = e.touches[0]; sx = p.clientX; sy = p.clientY; st0 = camT; sTime = Date.now(); sDrag = true; sAxis = 0;
        if (camAnim) { window.cancelAnimationFrame(camAnim); camAnim = null; }
      }, { passive: true });
      camStage.addEventListener('touchmove', function (e) {
        if (!sDrag) return;
        var p = e.touches[0], dx = p.clientX - sx, dy = p.clientY - sy;
        if (!sAxis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) sAxis = Math.abs(dx) > Math.abs(dy) ? 1 : 2;
        if (sAxis !== 1) return;
        camT = clamp(st0 - dx / (camGeo.W * 0.7), 0, 3); camDraw(camT);
      }, { passive: true });
      var sEnd = function (e) {
        if (!sDrag) return; sDrag = false;
        if (sAxis !== 1) { if (Math.abs(camT - Math.round(camT)) > 0.001) camGo(Math.round(camT)); return; }
        var p = (e.changedTouches && e.changedTouches[0]) || { clientX: sx }, dx = p.clientX - sx;
        var dt = Math.max(1, Date.now() - sTime), v = dx / dt, to = Math.round(camT);
        if ((Math.abs(v) > 0.3 || (Math.abs(dx) > 40 && dt < 350)) && to === Math.round(st0)) to = Math.round(st0) + (v < 0 ? 1 : -1);
        camGo(clamp(to, 0, 3));
      };
      camStage.addEventListener('touchend', sEnd, { passive: true });
      camStage.addEventListener('touchcancel', sEnd, { passive: true });
    }
    var camW = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth !== camW) { camW = window.innerWidth; camSize(); if (camScroll) camFromScroll(); } });
    window.addEventListener('load', function () { camSize(); if (camScroll) camFromScroll(); });
    camSize();
    if (camScroll) camFromScroll();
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

  // Footer clock: the time in Kuala Lumpur (UTC+8, no daylight saving), updated each minute.
  var klT = document.getElementById('kl-time');
  if (klT) {
    var tickKL = function () {
      var d = new Date(Date.now() + 8 * 3600000), h = d.getUTCHours(), m = d.getUTCMinutes();
      var hh = (h < 10 ? '0' : '') + h, mm = (m < 10 ? '0' : '') + m;
      klT.textContent = hh + ':' + mm;
      klT.setAttribute('datetime', hh + ':' + mm + '+08:00');
      setTimeout(tickKL, 60000 - Date.now() % 60000 + 50);
    };
    tickKL();
    klT.parentNode.hidden = false;
  }

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
