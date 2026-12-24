// node dhikr-ring/tests/simulator.js : يشغّل المحاكي (نواة الخاتم نفسها) ويضغط الأزرار فعليًا
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 720, height: 900 } });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.route(/^https?:/, r => r.abort());
  await p.goto('file://' + path.join(__dirname, '../simulator/index.html'));
  const lcd = () => p.getAttribute('#lcd', 'aria-label'), shot = n => process.argv[2] && p.screenshot({ path: `${process.argv[2]}/${n}.png` });
  const press = async (k, ms = 40) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); await p.waitForTimeout(40); };
  await p.waitForSelector('#mem li');
  for (let i = 0; i < 33; i++) await press('Space');
  assert.equal(await lcd(), 'تسبيح ٣٣'); assert(await p.$('.buzz')); await shot('count');
  await p.click('#b', { delay: 40 }); await p.click('#a', { delay: 40 }); assert.equal(await lcd(), 'تحميد ١');
  await p.reload(); await p.waitForSelector('#mem li'); assert.equal(await lcd(), 'تحميد ١');  // الذاكرة
  await p.keyboard.down('m'); await p.waitForTimeout(1800); await shot('total'); await p.waitForTimeout(1500); await p.keyboard.up('m');
  assert.equal(await lcd(), 'تحميد ٠');
  assert((await p.textContent('#mem')).includes('الإجمالي ٣٣'));
  await p.waitForTimeout(15300); assert.equal(await lcd(), 'الشاشة مطفأة');
  await press('Space'); assert.equal(await lcd(), 'تحميد ١');  // أول ضغطة توقظ وتُحسب
  await p.setViewportSize({ width: 360, height: 760 }); await shot('phone');
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []); console.log('simulator passed'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
