const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [w, h] of [[1440, 900], [820, 1180], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => errs.push(w + ' ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(w + ' ' + m.text()); });
    await p.goto('http://localhost:8790/', { waitUntil: 'load' });
    await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
    const live = await p.evaluate(() => [document.documentElement.className, document.querySelector('.cam').className]);
    console.log(w, live.join(' | '));
    for (let k = 0; k < 4; k++) {
      await p.click('.cam-steps button[data-cam="' + k + '"]');
      await p.waitForTimeout(900);
      if (k === 0) { await p.evaluate(() => { const r = document.querySelector('.views-head').getBoundingClientRect(); if (window.innerWidth < 640) window.scrollBy(0, r.top - 70); }); await p.waitForTimeout(400); }
      const info = await p.evaluate(() => ({ read: document.querySelector('.cam-read').textContent, ops: [].map.call(document.querySelectorAll('.cam-v'), v => v.style.opacity).join(','), sw: document.documentElement.scrollWidth }));
      console.log(' stop', k, JSON.stringify(info));
      const st = await p.$('.cam-pin');
      await st.screenshot({ path: `cam_${w}_${k}.png` });
    }
    // mid-transition frame
    await p.close();
  }
  console.log('errors', errs);
  await b.close();
})();
