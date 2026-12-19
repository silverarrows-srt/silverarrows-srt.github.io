const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8790/', { waitUntil: 'load' });
  await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; const r=document.querySelector('.cam').getBoundingClientRect(); scrollBy(0, r.top-120); });
  await p.waitForTimeout(300);
  const cdp = await ctx.newCDPSession(p);
  const box = await (await p.$('.cam-stage')).boundingBox();
  const y = box.y + box.height/2;
  async function drag(x0, x1, steps, ms) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
    for (let i=1;i<=steps;i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0+(x1-x0)*i/steps, y }] }); await p.waitForTimeout(ms/steps); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(700);
    return p.evaluate(() => document.querySelector('.cam-count').textContent + ' ' + [].map.call(document.querySelectorAll('.cam-v'), v => (+v.style.opacity).toFixed(2)).join('/'));
  }
  console.log('slow half drag left', await drag(300, 150, 10, 600));
  console.log('flick left', await drag(300, 240, 3, 60));
  console.log('slow drag left', await drag(330, 60, 12, 700));
  console.log('drag past end', await drag(330, 30, 10, 500));
  console.log('flick right', await drag(100, 180, 3, 60));
  const sy0 = await p.evaluate(() => scrollY);
  // vertical drag should not move the camera
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y }] });
  for (let i=1;i<=6;i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 203, y: y-20*i }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForTimeout(500);
  console.log('vertical', await p.evaluate(() => document.querySelector('.cam-count').textContent), 'scrolled', (await p.evaluate(() => scrollY)) - sy0);
  console.log('errors', errs);
  // reduced motion static
  const c2 = await b.newContext({ viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce' });
  const q = await c2.newPage(); await q.goto('http://localhost:8790/', { waitUntil: 'load' });
  console.log('rm classes', await q.evaluate(() => document.documentElement.className));
  await (await q.$('.cam')).scrollIntoViewIfNeeded(); await q.waitForTimeout(500);
  await (await q.$('.cam')).screenshot({ path: 'cam_rm.png' });
  await b.close();
})();
