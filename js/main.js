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
        form.reset();
        note.textContent = '';
        done.hidden = false;
      })
      .catch(function (err) {
        if (navigator.onLine === false) { waitForNetwork(); return; }
        var reason = err && err.message && !/^\d+$/.test(err.message) && err.name !== 'TypeError' ? err.message + ' ' : '';
        note.innerHTML = 'Could not send. ' + reason.replace(/</g, '&lt;') + 'Your message is still here. Press Send again, or message us on ' + INSTAGRAM + '.';
      })
      .then(function () {
        clearTimeout(slow);
        sending = false;
        sendBtn.classList.remove('busy');
        sendBtn.removeAttribute('aria-busy');
        label.textContent = 'Send message';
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
  // then the render develops over it behind a scan line as you scroll. Built only here, in pin mode.
  var cad = null;
  function sizePin() {
    var vh = window.innerHeight, navH = nav.offsetHeight;
    var sh = stage.offsetHeight;
    pinTop = Math.max(navH + 8, Math.round(navH + (vh - navH - sh) / 2));
    pinDist = Math.round(vh * 1.2);
    stage.style.top = pinTop + 'px';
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
    // Start once the car is on screen: the whole car when it can draw itself, or its top for the drive-in
    var fr = figEl.getBoundingClientRect();
    if (!driven && (cad ? (fr.bottom < vh * 0.96 || p > 0.3) : fr.top < vh * 0.78)) {
      driven = true;
      if (cad) {
        if (p >= 1) { cad.draw.seek(cad.draw.duration); cad.drawn = true; cad.dT = cad.dC = 1; }
        else cad.draw.play();
      } else {
        stage.classList.add('driven');
        setTimeout(arrive, 1050);
      }
    }
    if (cad && cad.drawn && !arrived) {
      // The render develops behind the scan line as you scroll; smoothed, never faster than about 0.8 s, never backwards
      cad.dT = Math.max(cad.dT, clamp((p - 0.36) / 0.3, 0, 1));
      var gap = cad.dT - cad.dC;
      if (gap > 0) cad.dC = Math.min(cad.dT, cad.dC + clamp(gap * 0.12, 0.003, 0.02));
      cad.dev(cad.dC);
      if (cad.dC >= 1) arrive(); else if (gap > 0) motionReq();
    }
    if (!arrived) return;
    if (p > 0.72) cos[0].classList.add('on');
    if (p > 0.81) cos[1].classList.add('on');
    if (p > 0.9) cos[2].classList.add('on');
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
    // Two clip pairs: the drawing shows right of the scan line, the render left of it
    function pair(cls) {
      var o = document.createElement('div'), i = document.createElement('div');
      o.className = cls; i.className = cls + 'i'; o.appendChild(i);
      return o;
    }
    var cw = pair('cad-w'), dw = pair('dev');
    cw.firstChild.appendChild(svg);
    pic.parentNode.insertBefore(dw, pic);
    dw.firstChild.appendChild(pic);
    figEl.insertBefore(cw, dw);
    var scan = document.createElement('span');
    scan.className = 'scan';
    figEl.insertBefore(scan, dw.nextSibling);
    var sil = svg.querySelectorAll('.cad-sil path'), lines = svg.querySelectorAll('.cad-in path'),
      fine = svg.querySelectorAll('.cad-d path');
    var fill = svg.querySelector('.cad-fill');
    var c = { drawn: false, dT: 0, dC: 0 };
    c.dev = function (d) {
      var x = (d * 100).toFixed(3);
      setX(dw, 'translate3d(' + (x - 100) + '%,0,0)');
      setX(dw.firstChild, 'translate3d(' + (100 - x) + '%,0,0)');
      setX(cw, 'translate3d(' + x + '%,0,0)');
      setX(cw.firstChild, 'translate3d(' + (-x) + '%,0,0)');
      scan.style.left = x + '%';
      scan.style.opacity = d > 0 && d < 1 ? '1' : '0';
    };
    c.dev(0);
    function markX(l) {
      var x = 0;
      try { x = l.getBBox().x; } catch (e) {}
      l.setAttribute('data-x', x);
    }
    each(lines, markX);
    each(fine, markX);
    // Like a technical drawing being made: outline first, then the main parts, then the hairline detail
    function byX(base, span) {
      return function (el) { return base + parseFloat(el.getAttribute('data-x')) / 739 * span; };
    }
    c.draw = A.timeline({ autoplay: false, complete: function () { c.drawn = true; motionReq(); } })
      .add({ targets: sil, strokeDashoffset: [A.setDashoffset, 0], duration: 1700, easing: 'easeInOutSine' }, 0)
      .add({ targets: lines, strokeDashoffset: [A.setDashoffset, 0], duration: 600, easing: 'easeOutSine',
        delay: byX(250, 1100) }, 0)
      .add({ targets: fine, strokeDashoffset: [A.setDashoffset, 0], duration: 500, easing: 'easeOutSine',
        delay: byX(650, 1100) }, 0)
      .add({ targets: fill, opacity: [0, 1], duration: 500, easing: 'linear' }, 1450);
    c.draw.seek(0);
    stage.classList.add('cad-on');
    cad = c;
  }
  function loadCad() {
    if (!window.anime || !window.XMLHttpRequest) return;
    var x = new XMLHttpRequest();
    x.open('GET', 'images/sa-x-lines.svg?v=12');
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

  // Footer: the page lifts away to show it, but only when the whole footer fits on the screen.
  var foot = document.querySelector('.footer');
  function fitFoot() { if (foot) docEl.classList.toggle('reveal-foot', foot.offsetHeight <= window.innerHeight - nav.offsetHeight); }
  fitFoot();
  window.addEventListener('resize', fitFoot);
  window.addEventListener('load', fitFoot);

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
