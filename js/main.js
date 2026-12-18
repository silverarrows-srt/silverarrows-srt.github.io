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
  function sizePin() {
    var vh = window.innerHeight, navH = nav.offsetHeight;
    var sh = stage.offsetHeight;
    pinTop = Math.max(navH + 8, Math.round(navH + (vh - navH - sh) / 2));
    pinDist = Math.round(vh * 1.5);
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
  function updPin(vh) {
    if (!driven && figEl.getBoundingClientRect().top < vh * 0.78) {
      driven = true;
      stage.classList.add('driven');
      setTimeout(function () { arrived = true; ground.classList.add('on'); startAir(); if (dial) dial.intro(); motionReq(); }, 1050);
    }
    if (!arrived) return;
    // p: 0 when the stage pins (fully on screen), 1 when it lets go
    var p = clamp((pinTop - pin.getBoundingClientRect().top) / pinDist, 0, 1);
    if (dial) dial.set(0.45 + 0.55 * clamp(p / 0.4, 0, 1));
    if (p > 0.5) cos[0].classList.add('on');
    if (p > 0.62) cos[1].classList.add('on');
    if (p > 0.74) cos[2].classList.add('on');
  }

  // The instrument over the car (like animejs.com: one object that changes as you scroll), built with anime.js v3.
  // Scroll builds it: the arch draws, the ticks stagger in, the needle sweeps to the real top speed (80 km/h).
  // Then the ticks light in real time, once, over the real best lap (1.371 s) while the timer counts.
  // It only ever moves forward. Without anime.js, JS, motion or sticky support it simply shows complete.
  var dial = null;
  var DCX = 369.5, DCY = 279, DR = 420;
  function dialPt(v, r) { var t = Math.PI * (1 - v / 100); return [DCX + r * Math.cos(t), DCY - r * Math.sin(t)]; }
  function dialArc(v1) {
    var a = dialPt(0, DR), b = dialPt(v1, DR);
    return 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' A' + DR + ' ' + DR + ' 0 0 1 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1);
  }
  function makeDial(svg) {
    var A = window.anime;
    var arch = svg.querySelector('.d-arch'), fill = svg.querySelector('.d-fill'), needle = svg.querySelector('.d-needle');
    var ticks = svg.querySelectorAll('.d-ticks line');
    var labs = stage.querySelectorAll('.dl'), lapBox = stage.querySelector('.d-lap'), lapT = lapBox.querySelector('.d-t');
    var st = { arch: 0, v: 0 }, lap = { t: 0 }, lapDone = false;
    var lapG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    lapG.setAttribute('class', 'd-lap-g');
    each(ticks, function (t) { var c = t.cloneNode(false); c.removeAttribute('class'); c.style.opacity = 0; lapG.appendChild(c); });
    svg.appendChild(lapG);
    function render() {
      arch.setAttribute('d', st.arch > 0.002 ? dialArc(st.arch * 100) : 'M0 0');
      fill.setAttribute('d', st.v > 0.05 ? dialArc(st.v) : 'M0 0');
      var n0 = dialPt(st.v, DR - 30), n1 = dialPt(st.v, DR + 4);
      needle.setAttribute('x1', n0[0].toFixed(1)); needle.setAttribute('y1', n0[1].toFixed(1));
      needle.setAttribute('x2', n1[0].toFixed(1)); needle.setAttribute('y2', n1[1].toFixed(1));
      needle.style.opacity = st.v > 0.05 ? 1 : 0;
      // only the label the needle has most recently passed is lit, so it ends on 80 alone
      each(labs, function (l) { var v = +l.getAttribute('data-v'); l.classList.toggle('lit', st.v >= v - 0.25 && st.v < v + 19.75); });
    }
    each(ticks, function (t) { t.style.opacity = 0; });
    each(labs, function (l) { l.style.opacity = 0; });
    lapBox.style.opacity = 0;
    lapT.textContent = '0.000';
    render();
    var tl = A.timeline({ autoplay: false, easing: 'linear', update: render });
    tl.add({ targets: st, arch: [0, 1], duration: 320, easing: 'easeInOutSine' }, 0)
      .add({ targets: ticks, opacity: [0, 1], duration: 90, delay: A.stagger(4.4) }, 40)
      .add({ targets: labs, opacity: [0, 1], duration: 140, delay: A.stagger(40) }, 260)
      .add({ targets: st, v: [0, 80], duration: 420, easing: 'easeInOutCubic' }, 480)
      .add({ targets: lapBox, opacity: [0, 1], duration: 120 }, 880);
    function runLap() {
      lapDone = true;
      lapBox.classList.add('run');
      A.timeline({ easing: 'linear' })
        .add({ targets: lapG.childNodes, opacity: [{ value: 1, duration: 30 }, { value: 0, duration: 520, easing: 'easeOutQuad' }], delay: A.stagger(1371 / 50) }, 0)
        .add({ targets: lap, t: [0, 1.371], duration: 1371,
          update: function () { lapT.textContent = lap.t.toFixed(3); },
          complete: function () { lapT.textContent = '1.371'; lapBox.classList.remove('run'); } }, 0);
    }
    // Scroll sets a target; the dial eases toward it and never goes back.
    var qT = 0, qC = 0, running = false, dur = tl.duration;
    function step() {
      qC += (qT - qC) * 0.14;
      if (qT - qC < 0.001) qC = qT;
      tl.seek(qC * dur);
      if (qC >= 0.999 && !lapDone) runLap();
      if (qC < qT) window.requestAnimationFrame(step); else running = false;
    }
    return {
      // the car has arrived: the arch and ticks draw in by themselves (about a second)
      intro: function () {
        var io = { q: qC };
        A({ targets: io, q: 0.45, duration: 1100, easing: 'easeInOutSine', update: function () {
          if (io.q <= qC) return;
          qC = io.q; if (qT < qC) qT = qC;
          tl.seek(qC * dur);
        } });
      },
      // scrolling sweeps the needle to 80, then the lap runs
      set: function (q) {
        if (q <= qT) return;
        qT = q;
        if (!running) { running = true; window.requestAnimationFrame(step); }
      }
    };
  }
  if (pinOn) {
    stage.classList.remove('reveal');
    docEl.classList.add('pin');
    figEl = stage.querySelector('.car-figure');
    cos = stage.querySelectorAll('.co');
    ground = stage.querySelector('.bp-ground');
    var dialSvg = stage.querySelector('.dial');
    if (dialSvg && window.anime && window.anime.timeline) dial = makeDial(dialSvg);
    var pinImg = stage.querySelector('img');
    if (pinImg && !pinImg.complete) pinImg.addEventListener('load', function () { sizePin(); motionFrame(); });
    lastW = window.innerWidth;
    sizePin();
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
