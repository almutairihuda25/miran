// End-to-end checks for the app: serves www/ on localhost and drives Chromium with Playwright.
// Run: npm test            (set SHOTS=dir to save screenshots)
const {chromium, devices} = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..', 'www');
const PORT = +process.env.PORT || 8790;
const URL0 = `http://localhost:${PORT}/`;
const SHOTS = process.env.SHOTS;
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json'};

const server = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
  if (f.endsWith(path.sep) || f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, b) => {
    if (e) { r.writeHead(404); return r.end(); }
    r.writeHead(200, {'content-type': TYPES[path.extname(f)] || 'application/octet-stream'});
    r.end(b);
  });
});

const fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); console.log((ok ? '  ok   ' : '  FAIL ') + msg); };
const AR = '٠١٢٣٤٥٦٧٨٩';
const num = t => t.replace(/[٠-٩]/g, c => AR.indexOf(c));
const shot = async (el, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await el.screenshot({path: path.join(SHOTS, name + '.png')}); } };

async function main() {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {});
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
  const external = [];
  ctx.on('request', q => { if (!q.url().startsWith(URL0) && !q.url().startsWith('data:') && !q.url().startsWith('blob:')) external.push(q.url()); });
  const p = await ctx.newPage();
  const errors = [], dialogs = [];
  p.on('pageerror', e => errors.push('page error: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  p.on('dialog', d => { dialogs.push(d.message()); d.accept(); });
  await p.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI)); });
  await p.goto(URL0); await p.waitForTimeout(800);

  const card = () => p.$eval('#card', e => e.innerText);
  const fbClass = () => p.$eval('#fb', e => e.className).catch(() => '');
  const box = async () => p.evaluate(() => { const c = document.getElementById('trc').getBoundingClientRect(); return {x: c.left, y: c.top, w: c.width}; });
  const level = async (stage, g) => { await p.click(`[data-stage="${stage}"]`); if (g != null) await p.click(`[data-g="${g}"]`); };
  const openSkill = async id => { await p.click(`[data-id="${id}"]`); await p.waitForTimeout(40); };

  console.log('Load');
  check((await p.title()).length > 0, 'page loads');
  check(external.length === 0, 'no requests leave the device ' + external.slice(0, 2).join(' '));

  console.log('Every level and skill');
  let answered = 0;
  for (const stage of ['early', 'kg', 'pri']) {
    await level(stage);
    const gs = await p.$$eval('.chip', x => x.map(e => e.dataset.g));
    for (const g of gs) {
      await p.click(`[data-g="${g}"]`);
      const ids = await p.$$eval('.sk', x => x.map(e => e.dataset.id));
      check(ids.length > 0, `level ${g} has skills (${ids.length})`);
      for (const id of ids) {
        await openSkill(id);
        for (let k = 0; k < 2; k++) {
          if (!(await p.$('#go')) || await p.$eval('#go', e => e.disabled)) break;
          if (await p.$('#trc')) { const b = await box(); await p.mouse.move(b.x + 80, b.y + 80); await p.mouse.down(); await p.mouse.move(b.x + 200, b.y + 200, {steps: 5}); await p.mouse.up(); }
          else if (await p.$('#qb .slot') || await p.$('#qb .bin')) {
            for (let z = 0; z < 8; z++) { const t = await p.$('[data-drop="pool"] .lt'); if (!t) break; await t.click(); const tg = await p.$('#qb .slot:empty') || await p.$(`#qb .bin[data-drop="${z % 2}"]`); if (!tg) break; await tg.click(); }
          }
          else if (await p.$('#ans')) await p.fill('#ans', '3');
          else if (await p.$('#qb .opt')) await p.click('#qb .opt');
          if (await p.$('#qb .p.tap')) await p.click('#qb .p.tap');
          await p.click('#go'); await p.waitForTimeout(50); answered++;
          const t = await card();
          if (/NaN|undefined|\bnull\b|\[object/.test(t)) errors.push(`${g}/${id}: ${t.slice(0, 120)}`);
          if (await p.$('#got')) await p.click('#got');
          else if ((await fbClass()).includes('ok')) await p.waitForTimeout(400);
        }
      }
    }
  }
  check(answered > 200, `answered ${answered} questions`);

  console.log('Tracing');
  await level('early', 'a3'); await openSkill('trace');
  for (let i = 0; i < 60; i++) { if ((await p.$eval('.ins span', e => e.textContent)).includes('المستقيم')) break; await openSkill('trace'); }
  check((await p.$eval('.ins span', e => e.textContent)).includes('المستقيم'), 'a straight-line tracing question comes up');
  {
    const b = await box(), s = b.w / 300;
    await p.mouse.move(b.x + 50 * s, b.y + 150 * s); await p.mouse.down(); await p.mouse.move(b.x + 250 * s, b.y + 150 * s, {steps: 30}); await p.mouse.up();
    await p.click('#go'); await p.waitForTimeout(200);
    check((await fbClass()).includes('ok'), 'a correct straight line is accepted');
    await p.waitForTimeout(1500);
  }
  const b2 = await box(); await p.mouse.move(b2.x + 20, b2.y + 20); await p.mouse.down(); await p.mouse.move(b2.x + 40, b2.y + 30, {steps: 3}); await p.mouse.up();
  await p.click('#go'); await p.waitForTimeout(200);
  check(!(await fbClass()).includes('ok') && (await p.$eval('#msg', e => e.textContent)).length > 0, 'a scribble is not accepted and the child is asked to try again');

  console.log('Picture puzzle');
  await level('early', 'a4'); await openSkill('jigsaw'); await shot(await p.$('#card'), 'jigsaw');
  const n = await p.$$eval('#qb .slot', x => x.length);
  for (let j = 0; j < n; j++) { await p.click(`[data-drop="pool"] .lt[aria-label="قطعة ${AR[j + 1]}"]`); await p.click(`#qb .slot[data-drop="${j}"]`); }
  await p.click('#go'); await p.waitForTimeout(200);
  check((await fbClass()).includes('ok'), `pieces in order complete the picture (${n} pieces)`);
  await p.waitForTimeout(1500);

  console.log('Shadow matching (gentle retries)');
  await level('early', 'a2'); await openSkill('shadow'); await shot(await p.$('#card'), 'shadow');
  let solved = false;
  for (let attempt = 0; attempt < 12 && !solved; attempt++) {
    const bins = await p.$$eval('#qb .bin', x => x.length);
    for (let z = 0; z < 6; z++) { const t = await p.$('[data-drop="pool"] .lt'); if (!t) break; await t.click(); await p.click(`#qb .bin[data-drop="${(z + attempt) % bins}"]`); }
    await p.click('#go'); await p.waitForTimeout(150);
    solved = (await fbClass()).includes('ok');
  }
  check(solved, 'shadow matching can be solved; wrong tiles come back to try again');
  await p.waitForTimeout(1500);

  console.log('Find the coloured shape');
  await level('early', 'a3'); await openSkill('find2'); await shot(await p.$('#card'), 'find2');
  const q = await p.$eval('.ins span', e => e.textContent);
  check(/^أين (ال|الشكل ال).+ (ال).+؟$/.test(q), 'question names a shape and a colour: ' + q);

  console.log('Long vowels (madd)');
  const heard = () => p.$$eval('#qb [data-say]', x => x.map(e => e.dataset.say).find(t => !/[ :،]/.test(t)));
  const MARK = /.[\u064B-\u0652]*/g, MADD = [['ا', '\u064E'], ['و', '\u064F'], ['ي', '\u0650']];
  const maddAt = w => { const g = w.match(MARK); return g.map((y, i) => i > 0 && MADD.some(m => y == m[0] && g[i - 1].endsWith(m[1])) ? i : -1).filter(i => i >= 0); };
  await level('kg', 'k2'); await openSkill('madd'); await shot(await p.$('#card'), 'madd');
  for (let i = 0; i < 3; i++) {
    const syl = await heard();
    check(/^.[\u064E\u064F\u0650][اوي]$/.test(syl), 'the heard syllable is a letter, a vowel and its long letter: ' + syl);
    await p.click(`#qb .opt[data-o="${syl}"]`); await p.click('#go'); await p.waitForTimeout(150);
    check((await fbClass()).includes('ok'), 'choosing the heard syllable is correct');
    await p.waitForFunction(() => !document.getElementById('fb').className.includes('ok'), null, {timeout: 5000});
  }
  await openSkill('mfind'); await shot(await p.$('#card'), 'mfind');
  const fw = await heard(), fa = maddAt(fw);
  await p.click(`#qb .opt[data-o="${fa[0]}"]`); await p.click('#go'); await p.waitForTimeout(150);
  check((await fbClass()).includes('ok'), 'tapping the long-vowel letter in ' + fw + ' is correct');
  await p.waitForTimeout(1500);
  const MFW = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8').match(/const MFW=(\[.*?\]);/)[1].replace(/'/g, '"'));
  const bad = MFW.filter(w => maddAt(w).length != 1);
  check(bad.length === 0, `each of the ${MFW.length} words has exactly one long-vowel letter ` + bad.join(' '));
  await level('pri', 1); await openSkill('msyl');
  for (let k = 0; k < 2; k++) {
    const w = await heard(), labels = await p.$$eval('[data-drop="pool"] .lt', x => x.map(e => e.getAttribute('aria-label')));
    const order = (rest, used) => { if (!rest) return []; for (let i = 0; i < labels.length; i++) if (!used.includes(i) && rest.startsWith(labels[i])) { const o = order(rest.slice(labels[i].length), [...used, i]); if (o) return [i, ...o]; } return null; };
    const o = order(w, []);
    for (let j = 0; j < o.length; j++) { await p.click(`[data-drop="pool"] .lt[data-t="${o[j]}"]`); await p.click(`#qb .slot[data-drop="${j}"]`); }
    await shot(await p.$('#card'), 'msyl');
    await p.click('#go'); await p.waitForTimeout(150);
    check((await fbClass()).includes('ok'), 'syllables in order build the word ' + o.map(i => labels[i]).join('|'));
    await p.waitForFunction(() => !document.getElementById('fb').className.includes('ok'), null, {timeout: 5000});
  }

  console.log('Times tables');
  await level('pri', 3); await openSkill('mflu');
  for (let i = 0; i < 6; i++) {
    const nums = await p.$$eval('#qb .eq bdi.n', x => x.map(e => e.textContent));
    const [a, b] = nums.map(t => +num(t));
    await p.fill('#ans', String(a * b)); await p.click('#go'); await p.waitForTimeout(150);
    check((await fbClass()).includes('ok'), `fact ${a} × ${b} answered correctly`);
    await p.waitForFunction(() => !document.getElementById('fb').className.includes('ok'), null, {timeout: 5000});
  }
  const mf = await p.evaluate(() => JSON.parse(localStorage.getItem('miran6')).mf || {});
  check(Object.keys(mf).length >= 3, 'practised facts are remembered for spaced review');
  await shot(await p.$('#card'), 'mflu');
  await openSkill('mtab');
  const tn = (await p.$$eval('#qb .eq bdi.n', x => x.map(e => +e.textContent.replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c))))).filter(x => !isNaN(x));
  await p.fill('#ans', String((tn[0] || 1) * (tn[1] || 1) + 1)); await p.click('#go'); await p.waitForTimeout(150);
  check((await p.$eval('#fb', e => e.innerText)).includes('تذكّر'), 'a wrong times-table answer explains the strategy');
  await shot(await p.$('#card'), 'mtab-feedback');
  await p.click('#got');
  await openSkill('mgrid'); await shot(await p.$('#card'), 'mgrid');
  check(await p.$('#qb table.mg #ans') !== null, 'multiplication grid shows a blank cell to fill');

  console.log('Stickers');
  const stars = await p.evaluate(() => JSON.parse(localStorage.getItem('miran6')).stars || 0);
  check(stars >= 5, `correct answers earn stars (${stars})`);
  await p.click('#stk'); await p.waitForTimeout(100);
  check(await p.$('#md:not([hidden]) .album') !== null, 'the sticker album opens');
  await p.click('#md [data-close]');

  console.log('Settings for grown-ups');
  await p.click('#setb');
  const gq = await p.$eval('#mdx b', e => e.textContent);
  const [ga, gb] = gq.split('×').map(t => +num(t.trim()));
  await p.fill('#gatein', '1'); await p.click('#gatef button'); await p.waitForTimeout(80);
  check(await p.$('[data-digits]') === null, 'a wrong answer does not open the settings');
  await p.fill('#gatein', String(ga * gb)); await p.click('#gatef button'); await p.waitForTimeout(80);
  check(await p.$('[data-digits]') !== null, 'the grown-up question opens the settings');
  await p.click('[data-digits="en"]'); await p.waitForTimeout(80);
  check(/[0-9]/.test(await p.$eval('#score', e => e.textContent)), 'Western digits can be chosen');
  await p.click('[data-digits="ar"]'); await p.waitForTimeout(80);
  check(/[٠-٩]/.test(await p.$eval('#score', e => e.textContent)), 'Arabic-Indic digits can be chosen');

  console.log('Institution curriculum');
  await p.click('#admin');
  await p.fill('#pin1', '2468'); await p.fill('#pin2', '2468'); await p.click('#pinf button'); await p.waitForTimeout(200);
  check(await p.$('#newcur') !== null, 'a PIN is created and opens curriculum management');
  const stored = await p.evaluate(() => localStorage.getItem('miran-curricula'));
  check(!stored.includes('2468'), 'the PIN itself is never stored');
  await p.click('#newcur'); await p.fill('#cname', 'منهج روضة النور'); await p.fill('#corg', 'روضة النور');
  await p.click('[data-edlv="a3"]');
  const removed = await p.$eval('[data-ren="0"]', e => e.placeholder);
  await p.click('[data-rm="0"]');
  await p.click('#newcs');
  await p.fill('#cst', '<img src=x onerror=alert(1)>حروف المدرسة');
  await p.fill('#csq', 'س: ما أول حرف في كلمة «باب»؟\n- ت\n- ب *\n- ن\nشرح: «باب» تبدأ بحرف الباء.\n\nس: ٢ + ٢ =\nج: ٤');
  await p.click('#cssave'); await p.waitForTimeout(80);
  await p.click('#savecur'); await p.waitForTimeout(80);
  check((await p.$eval('#mdx', e => e.innerText)).includes('حُفظ المنهج'), 'the curriculum is saved');
  await p.click('#md [data-close]');
  await p.click('#setb'); const g2 = await p.$eval('#mdx b', e => e.textContent).then(t => t.split('×').map(x => +num(x.trim())));
  await p.fill('#gatein', String(g2[0] * g2[1])); await p.click('#gatef button'); await p.waitForTimeout(80);
  await p.click('[data-usecur]:not([data-usecur="general"])'); await p.click('#md [data-close]');
  await level('early', 'a3');
  const titles = await p.$$eval('.sk b', x => x.map(e => e.textContent));
  check(titles.some(t => t.includes('حروف المدرسة')), 'the institution skill appears for its level');
  check(!titles.includes(removed), `a removed skill is hidden ("${removed}")`);
  check(await p.$('#skills img') === null && dialogs.every(m => m !== '1'), 'text from a curriculum cannot inject markup or scripts');
  await p.click('.sk:last-child');
  const opt = await p.$('#qb .opt'); if (opt) await opt.click(); else await p.fill('#ans', '4');
  await p.click('#go'); await p.waitForTimeout(150);
  check((await card()).length > 0, 'an institution question can be answered');
  await shot(await p.$('#card'), 'custom-skill');

  console.log('Import checks');
  await p.click('#setb'); const g3 = await p.$eval('#mdx b', e => e.textContent).then(t => t.split('×').map(x => +num(x.trim())));
  await p.fill('#gatein', String(g3[0] * g3[1])); await p.click('#gatef button'); await p.waitForTimeout(80);
  await p.click('#admin'); await p.waitForTimeout(50);
  if (await p.$('#pin1')) { await p.fill('#pin1', '2468'); await p.click('#pinf button'); await p.waitForTimeout(200); }
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cur-'));
  fs.writeFileSync(path.join(tmp, 'bad.json'), '{not json');
  await p.setInputFiles('#impcur', path.join(tmp, 'bad.json')); await p.waitForTimeout(200);
  check((await p.$eval('#mdx', e => e.innerText)).includes('تعذّر الاستيراد'), 'a broken file is refused with a message');
  fs.writeFileSync(path.join(tmp, 'evil.json'), JSON.stringify({format: 'miran-curriculum', name: 'x', levels: {__proto__: {a3: [{id: 'color'}]}, a3: [{id: 'color'}, {id: '../../etc'}]}, custom: [{id: 'c-x', title: 't', subject: 'لغة عربية', questions: [{q: 'q', type: 'choice', options: ['a'], answer: 5}]}]}));
  await p.setInputFiles('#impcur', path.join(tmp, 'evil.json')); await p.waitForTimeout(200);
  check((await p.$eval('#mdx', e => e.innerText)).includes('تعذّر الاستيراد'), 'an invalid curriculum is refused');
  fs.writeFileSync(path.join(tmp, 'ok.json'), JSON.stringify({format: 'miran-curriculum', id: 'school-b', name: 'منهج ب', levels: {a3: [{id: 'color', title: 'ألوان المدرسة'}, {id: 'nosuch'}]}, custom: []}));
  await p.setInputFiles('#impcur', path.join(tmp, 'ok.json')); await p.waitForTimeout(200);
  check((await p.$eval('#mdx', e => e.innerText)).includes('استُورد'), 'a valid curriculum file is imported');
  await p.click('#md [data-close]');

  console.log('PIN lockout');
  await p.click('#setb'); const g4 = await p.$eval('#mdx b', e => e.textContent).then(t => t.split('×').map(x => +num(x.trim())));
  await p.fill('#gatein', String(g4[0] * g4[1])); await p.click('#gatef button'); await p.waitForTimeout(80);
  await p.evaluate(() => location.reload()); await p.waitForTimeout(600);
  await p.click('#setb'); const g5 = await p.$eval('#mdx b', e => e.textContent).then(t => t.split('×').map(x => +num(x.trim())));
  await p.fill('#gatein', String(g5[0] * g5[1])); await p.click('#gatef button'); await p.waitForTimeout(80);
  await p.click('#admin');
  for (let i = 0; i < 5 && await p.$('#pin1'); i++) { await p.fill('#pin1', '0000'); await p.click('#pinf button'); await p.waitForTimeout(150); }
  await p.click('#md [data-close]').catch(() => {});
  await p.click('#setb'); const g6 = await p.$eval('#mdx b', e => e.textContent).then(t => t.split('×').map(x => +num(x.trim())));
  await p.fill('#gatein', String(g6[0] * g6[1])); await p.click('#gatef button'); await p.waitForTimeout(80);
  await p.click('#admin'); await p.waitForTimeout(80);
  check((await p.$eval('#mdx', e => e.innerText)).includes('محاولات كثيرة'), 'five wrong PINs lock management for a minute');
  await p.click('#md [data-close]');
  // back to the general curriculum for the remaining checks
  await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('miran-curricula')); c.active = 'general'; localStorage.setItem('miran-curricula', JSON.stringify(c)); location.reload(); });
  await p.waitForTimeout(600);

  console.log('Parent report');
  await p.click('#repb'); await p.waitForTimeout(100);
  check(!/NaN|undefined/.test(await p.$eval('#repx', e => e.innerText)), 'the parent report shows clean numbers');
  await p.keyboard.press('Escape');

  console.log('Offline');
  const csp = await p.evaluate(() => window.__csp);
  check(csp.length === 0, 'no Content-Security-Policy violations ' + csp.slice(0, 3).join(', '));
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(500);
  await ctx.setOffline(true); await p.reload(); await p.waitForTimeout(800);
  check((await p.$$('.sk')).length > 0, 'the app opens with no internet');
  await ctx.setOffline(false);

  if (SHOTS) {
    const ip = await browser.newPage({...devices['iPad (gen 7)']});
    await ip.goto(URL0); await ip.waitForTimeout(800); await ip.screenshot({path: path.join(SHOTS, 'ipad.png')});
    await ip.close();
  }

  check(errors.length === 0, 'no script errors ' + errors.slice(0, 5).join(' | '));
  await browser.close(); server.close();
  console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nAll checks passed');
  process.exit(fails.length ? 1 : 0);
}
main().catch(e => { console.error(e); server.close(); process.exit(1); });
