const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [w,h] of [[1440,900],[320,640],[390,844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto('http://localhost:8790/', { waitUntil: 'load' });
    await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
    const rows = await p.evaluate(() => { const l=document.querySelectorAll('.cam-steps li'); return [].map.call(l, x=>Math.round(x.getBoundingClientRect().top)); });
    console.log(w, 'step rows', rows.join(','));
    if (w === 1440) {
      const top = await p.evaluate(() => { const c=document.querySelector('.cam'); return c.getBoundingClientRect().top + scrollY; });
      const pinTop = await p.evaluate(() => parseFloat(document.querySelector('.cam-pin').style.top));
      const dist = await p.evaluate(() => document.querySelector('.cam').offsetHeight - document.querySelector('.cam-pin').offsetHeight);
      const out=[];
      for (const f of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
        await p.evaluate(y => window.scrollTo(0, y), Math.round(top - pinTop + f * dist));
        await p.waitForTimeout(120);
        out.push(f+':'+await p.evaluate(() => [].map.call(document.querySelectorAll('.cam-v'), v => (+v.style.opacity).toFixed(2)).join('/') + ' ' + document.querySelector('.cam-count').textContent + ' pinY ' + Math.round(document.querySelector('.cam-pin').getBoundingClientRect().top)));
        if (f === 0.2 || f === 0.5) await (await p.$('.cam-pin')).screenshot({ path: 'mid_' + f + '.png' });
      }
      console.log(out.join('\n'));
    } else {
      await (await p.$('.cam-bar')).screenshot({ path: 'bar_' + w + '.png' });
    }
    await p.close();
  }
  await b.close();
})();
