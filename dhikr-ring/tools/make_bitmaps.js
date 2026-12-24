// يولّد firmware/bitmaps.h: أسماء الأذكار والأرقام كصور أحادية اللون (1-bit).
// شاشة الخاتم لا تعرف وصل الحروف العربية، لذلك يرسم المتصفح النص موصولًا ثم نحفظه صورة.
// التشغيل: node dhikr-ring/tools/make_bitmaps.js  (يتطلب npm install في جذر المستودع)
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

// الشاشة تعرض نوع الذكر فقط (كلمة) وتحته العدد، ولا تعرض نص الذكر.
// لإضافة نوع: أضف سطرًا هنا وأعد التشغيل. id مفتاح الحفظ في الذاكرة: لا تغيّره ولا تعِد استخدامه.
// target: يهتز الخاتم عند كل مضاعف له، و0 يعني عدًّا مفتوحًا.
const ADHKAR = [
  { id: 1, text: 'تسبيح', target: 33 },
  { id: 2, text: 'تحميد', target: 33 },
  { id: 3, text: 'تكبير', target: 33 },
  { id: 4, text: 'تهليل', target: 0 },
  { id: 5, text: 'استغفار', target: 100 },
  { id: 6, text: 'حوقلة', target: 0 },
  { id: 7, text: 'صلوات', target: 0 },
];
const W = 72, NAME_H = 16;
const font = path.join(__dirname, '../../www/fonts/tajawal-arabic-700-normal.woff2');

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const url = 'data:font/woff2;base64,' + fs.readFileSync(font).toString('base64');
  const render = (text, maxW, h, maxSize) => p.evaluate(async ([url, text, maxW, h, maxSize]) => {
    if (!window.ready) {
      const f = new FontFace('T', `url(${url})`); await f.load(); document.fonts.add(f); window.ready = 1;
    }
    const c = document.createElement('canvas'); c.width = 400; c.height = 100;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.direction = 'rtl'; g.textAlign = 'center';
    for (let size = maxSize; size > 5; size -= 0.5) {
      g.fillStyle = '#000'; g.fillRect(0, 0, 400, 100);
      g.fillStyle = '#fff'; g.font = `${size}px T`; g.fillText(text, 200, 60);
      const d = g.getImageData(0, 0, 400, 100).data, on = (x, y) => d[(y * 400 + x) * 4] > 105;
      let x0 = 400, x1 = -1, y0 = 100, y1 = -1;
      for (let y = 0; y < 100; y++) for (let x = 0; x < 400; x++) if (on(x, y)) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      const w = x1 - x0 + 1, hh = y1 - y0 + 1;
      if (w > maxW || hh > h) continue;
      const rows = [];
      for (let y = 0; y < hh; y++) rows.push(Array.from({ length: w }, (_, x) => on(x0 + x, y0 + y) ? 1 : 0));
      return { w, h: hh, rows, size, base: 60 - y0 };
    }
    throw new Error('النص أطول من الشاشة: ' + text);
  }, [url, text, maxW, h, maxSize]);

  // صفوف أفقية، البت الأعلى أولًا
  const pack = r => r.rows.flatMap(row => {
    const out = [];
    for (let i = 0; i < row.length; i += 8) out.push(row.slice(i, i + 8).reduce((a, v, k) => a | v << (7 - k), 0));
    return out;
  });
  let o = '// ملف مولَّد بواسطة tools/make_bitmaps.js: لا تعدّله يدويًا\n#pragma once\n#include <stdint.h>\n\n' +
    'struct Bitmap { uint8_t w, h, base; const uint8_t* bits; };  // base: المسافة من أعلى الصورة إلى سطر الكتابة\n' +
    'struct Dhikr { uint8_t id; uint16_t target; Bitmap name; };\n\n';
  const emit = (n, r) => { o += `static const uint8_t ${n}[] = {${pack(r).join(',')}};\n`; return `{${r.w},${r.h},${r.base},${n}}`; };
  const show = r => console.log(r.size, r.w + 'x' + r.h + '\n' + r.rows.map(x => x.map(v => v ? '█' : ' ').join('')).join('\n'));

  const names = [];
  for (const d of ADHKAR) { const r = await render(d.text, W, NAME_H, 18); show(r); names.push([d, emit('name_' + d.id, r)]); }
  const digitSet = async (n, w, h) => {
    const out = [];
    for (let i = 0; i < 10; i++) { const r = await render(String.fromCharCode(0x660 + i), w, h, 44); show(r); out.push(emit(n + i, r)); }
    return out.join(', ');
  };
  const big = await digitSet('big_', 17, 22), small = await digitSet('small_', 11, 13);
  const total = await render('الإجمالي', W, 15, 17); show(total);
  const t = emit('label_total', total);
  o += `\nstatic const Dhikr ADHKAR[] = {\n${names.map(([d, b]) => `  {${d.id}, ${d.target}, ${b}},  // ${d.text}`).join('\n')}\n};\n`;
  o += `static const Bitmap BIG[10] = {${big}};\nstatic const Bitmap SMALL[10] = {${small}};\nstatic const Bitmap TOTAL_LABEL = ${t};\n`;
  fs.writeFileSync(path.join(__dirname, '../firmware/bitmaps.h'), o);
  await b.close();
})();
