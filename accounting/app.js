'use strict';
/* محاسب الأزياء: محاسبة مبسّطة بالقيد المزدوج لمحلات الملابس والأزياء.
   مصدر الحقيقة الوحيد هو "المستندات" (فواتير، مشتريات، مصروفات...)، ومنها تُبنى
   القيود والمخزون والأرصدة في كل مرة، فلا يختل التوازن عند الحذف أو التعديل. */

const KEY = 'azyaa-accounting-v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r2 = n => { n = +n || 0; return Math.sign(n) * Math.round((Math.abs(n) + 1e-9) * 100) / 100; };
const fmt = n => r2(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = n => `<span dir="ltr">${fmt(n)}</span>`;
const qfmt = n => (+n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
const today = () => new Date().toLocaleDateString('en-CA');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => { const n = parseFloat(String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(',', '.')); return isFinite(n) ? n : 0; };
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); };
const monthStart = d => d.slice(0, 8) + '01';
const dd = d => `<span dir="ltr">${esc(d)}</span>`;

/* ---------- دليل الحسابات ----------
   النوع: A أصل، L التزام، E حقوق ملكية، R إيراد، X مصروف
   المجموعة تحدد مكان الحساب في القوائم المالية وعنصر XBRL المقابل */
const GROUPS = {
  cash: 'النقد وما في حكمه', ar: 'ذمم مدينة', inv: 'المخزون', vatin: 'ضريبة مدخلات', prepaid: 'أصول متداولة أخرى', ppe: 'أصول ثابتة',
  ap: 'ذمم دائنة', vatout: 'ضريبة مخرجات', accrued: 'مستحقات', zakatpay: 'زكاة مستحقة', ocl: 'التزامات متداولة أخرى',
  capital: 'رأس المال', re: 'أرباح مبقاة',
  sales: 'المبيعات', returns: 'مردودات المبيعات', othinc: 'إيرادات أخرى',
  cogs: 'تكلفة المبيعات', dist: 'مصروفات بيع وتوزيع', admin: 'مصروفات إدارية وعمومية', zakat: 'الزكاة'
};
const ACCOUNTS = [
  ['1101', 'الصندوق (النقدية)', 'A', 'cash'],
  ['1102', 'البنك وحساب الشبكة (مدى)', 'A', 'cash'],
  ['1201', 'العملاء (ذمم مدينة)', 'A', 'ar'],
  ['1301', 'مخزون الملابس والأزياء', 'A', 'inv'],
  ['1401', 'ضريبة القيمة المضافة - المشتريات', 'A', 'vatin'],
  ['1402', 'مصروفات مدفوعة مقدماً', 'A', 'prepaid'],
  ['1501', 'أثاث وديكور وتجهيزات المحل', 'A', 'ppe'],
  ['1502', 'مجمع إهلاك الأثاث والتجهيزات', 'A', 'ppe'],
  ['2101', 'الموردون (ذمم دائنة)', 'L', 'ap'],
  ['2201', 'ضريبة القيمة المضافة - المبيعات', 'L', 'vatout'],
  ['2301', 'رواتب ومصروفات مستحقة', 'L', 'accrued'],
  ['2401', 'الزكاة المستحقة', 'L', 'zakatpay'],
  ['3101', 'رأس المال', 'E', 'capital'],
  ['3201', 'الأرباح المبقاة', 'E', 're'],
  ['3901', 'الأرصدة الافتتاحية', 'E', 're'],
  ['4101', 'المبيعات', 'R', 'sales'],
  ['4102', 'مردودات المبيعات', 'R', 'returns'],
  ['4201', 'إيرادات أخرى', 'R', 'othinc'],
  ['5101', 'تكلفة البضاعة المباعة', 'X', 'cogs'],
  ['6101', 'رواتب وأجور الموظفين', 'X', 'dist'],
  ['6102', 'إيجار المحل', 'X', 'dist'],
  ['6103', 'تسويق وإعلانات', 'X', 'dist'],
  ['6104', 'أكياس وتغليف', 'X', 'dist'],
  ['6105', 'شحن وتوصيل', 'X', 'dist'],
  ['6106', 'عمولات البيع والمنصات', 'X', 'dist'],
  ['6201', 'كهرباء وماء واتصالات', 'X', 'admin'],
  ['6202', 'رسوم بنكية وعمولات الشبكة', 'X', 'admin'],
  ['6203', 'رسوم حكومية وتراخيص وتأشيرات', 'X', 'admin'],
  ['6204', 'صيانة ونظافة', 'X', 'admin'],
  ['6205', 'أدوات مكتبية وبرامج', 'X', 'admin'],
  ['6206', 'إهلاك الأثاث والتجهيزات', 'X', 'admin'],
  ['6299', 'مصروفات أخرى', 'X', 'admin'],
  ['7101', 'الزكاة', 'X', 'zakat']
];
const PAY = { cash: 'نقداً', card: 'شبكة / مدى', bank: 'تحويل بنكي', credit: 'آجل' };
const KIND = {
  sale: ['فاتورة مبيعات', 'INV'], return: ['مرتجع مبيعات', 'RET'], purchase: ['فاتورة مشتريات', 'PUR'], expense: ['مصروف', 'EXP'],
  receipt: ['سند قبض', 'RCV'], payment: ['سند صرف', 'PAY'], capital: ['إيداع رأس مال', 'CAP'], transfer: ['تحويل نقدية', 'TRF'],
  vatpay: ['سداد ضريبة القيمة المضافة', 'VAT'], journal: ['قيد يدوي', 'JV']
};
const CATS = ['نسائي', 'رجالي', 'أطفال', 'عبايات', 'أحذية', 'حقائب', 'إكسسوارات', 'أخرى'];

/* ---------- الحالة والتخزين ---------- */
function defaults() {
  return {
    v: 1,
    settings: { name: '', cr: '', vat: '', address: '', phone: '', startDate: new Date().getFullYear() + '-01-01', vatRate: 15, inclusive: true, footer: 'شكراً لتسوقكم معنا', lowStock: 3 },
    accounts: ACCOUNTS.map(([code, name, type, grp]) => ({ code, name, type, grp })),
    products: [], parties: [], docs: [], seq: {}
  };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) { /* بيانات تالفة */ }
  return defaults();
}
let S = load();
let M = null;
let saveWarned = false;
function save() {
  M = null;
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { if (!saveWarned) { saveWarned = true; toast('تعذّر الحفظ على هذا الجهاز. نزّل نسخة احتياطية من الإعدادات', 1); } }
}
/* نافذة تأكيد داخل الصفحة (بديل confirm) */
let askYes = null;
function ask(msg, yes, label = 'تأكيد') {
  askYes = yes;
  $('#ask').innerHTML = `<div class="ov" style="z-index:60"><div class="md" role="alertdialog"><p style="font-size:16px;margin-top:0">${esc(msg)}</p>
    <div class="ft"><button class="btn p" data-act="ask-yes">${esc(label)}</button><button class="btn" data-act="ask-no">إلغاء</button></div></div></div>`;
  $('#ask .btn.p').focus();
}
function model() { return M || (M = build()); }
const acc = code => S.accounts.find(a => a.code === code);
const accName = code => acc(code)?.name || code;
const prod = id => S.products.find(p => p.id === id);
const party = id => S.parties.find(p => p.id === id);
const pname = p => p ? p.name + ([p.size, p.color].filter(Boolean).length ? ' (' + [p.size, p.color].filter(Boolean).join(' / ') + ')' : '') : '—';
function nextNo(kind) { S.seq[kind] = (S.seq[kind] || 0) + 1; return KIND[kind][1] + '-' + String(S.seq[kind]).padStart(5, '0'); }

/* ---------- المحرك المحاسبي ---------- */
function calcLines(lines, inclusive, rate) {
  let base = 0, vat = 0;
  const out = lines.map(l => {
    const amt = r2(num(l.qty) * num(l.price) * (1 - num(l.disc) / 100));
    let b, v;
    if (inclusive) { b = r2(amt / (1 + rate)); v = r2(amt - b); } else { b = amt; v = r2(amt * rate); }
    base += b; vat += v;
    return { ...l, amt, base: b, vat: v, total: r2(b + v) };
  });
  return { lines: out, base: r2(base), vat: r2(vat), total: r2(base + vat) };
}
function payAcc(pay, side) {
  if (pay === 'cash') return '1101';
  if (pay === 'card' || pay === 'bank') return '1102';
  return side === 'in' ? '1201' : '2101';
}
function docOrder(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.ts || 0) - (b.ts || 0); }

function build() {
  const st = {}; S.products.forEach(p => st[p.id] = { qty: 0, avg: 0, sold: 0, soldValue: 0 });
  const entries = [], info = {}, partyBal = {}, running = {};
  const post = (doc, date, memo, lines) => {
    lines = lines.map(l => ({ acc: l.acc, dr: r2(l.dr), cr: r2(l.cr), party: l.party || null })).filter(l => l.dr || l.cr);
    if (!lines.length) return;
    entries.push({ doc, date, memo, lines });
    lines.forEach(l => {
      running[l.acc] = r2((running[l.acc] || 0) + l.dr - l.cr);
      if (l.party) partyBal[l.party] = r2((partyBal[l.party] || 0) + l.dr - l.cr);
    });
  };
  // مخزون افتتاحي
  S.products.forEach(p => {
    const q = num(p.openQty);
    if (q > 0) {
      st[p.id].qty = q; st[p.id].avg = num(p.openCost);
      const v = r2(q * num(p.openCost));
      post(null, S.settings.startDate, 'مخزون افتتاحي: ' + pname(p), [{ acc: '1301', dr: v }, { acc: '3901', cr: v }]);
    }
  });
  for (const d of [...S.docs].sort(docOrder)) {
    const rate = num(d.rate) / 100;
    const title = KIND[d.kind][0] + ' ' + d.no;
    if (d.kind === 'sale') {
      const c = calcLines(d.lines, d.inclusive, rate); let cost = 0;
      c.lines.forEach(l => {
        const s = st[l.pid]; if (!s) { l.cost = 0; return; }
        l.cost = r2(num(l.qty) * s.avg); cost += l.cost;
        s.qty -= num(l.qty); s.sold += num(l.qty); s.soldValue += l.base;
      });
      cost = r2(cost);
      const pa = payAcc(d.pay, 'in');
      post(d.id, d.date, title, [{ acc: pa, dr: c.total, party: pa === '1201' ? d.partyId : null }, { acc: '4101', cr: c.base }, { acc: '2201', cr: c.vat }, { acc: '5101', dr: cost }, { acc: '1301', cr: cost }]);
      info[d.id] = { ...c, cost };
    } else if (d.kind === 'return') {
      const sale = info[d.refId];
      const c = calcLines(d.lines, d.inclusive, rate); let cost = 0;
      c.lines.forEach(l => {
        const s = st[l.pid]; const sl = sale?.lines[l.idx];
        const unit = sl && num(sl.qty) ? sl.cost / num(sl.qty) : (s ? s.avg : 0);
        l.cost = r2(num(l.qty) * unit); cost += l.cost;
        if (s) { const q0 = Math.max(s.qty, 0); s.avg = (q0 + num(l.qty)) > 0 ? (q0 * s.avg + l.cost) / (q0 + num(l.qty)) : s.avg; s.qty += num(l.qty); s.sold -= num(l.qty); s.soldValue -= l.base; }
      });
      cost = r2(cost);
      const pa = payAcc(d.pay, 'in');
      post(d.id, d.date, title, [{ acc: '4102', dr: c.base }, { acc: '2201', dr: c.vat }, { acc: pa, cr: c.total, party: pa === '1201' ? d.partyId : null }, { acc: '1301', dr: cost }, { acc: '5101', cr: cost }]);
      info[d.id] = { ...c, cost };
    } else if (d.kind === 'purchase') {
      let base = 0;
      const lines = d.lines.map(l => { const b = r2(num(l.qty) * num(l.cost)); base += b; return { ...l, base: b }; });
      base = r2(base);
      const vat = d.vatable ? r2(base * rate) : 0, total = r2(base + vat);
      lines.forEach(l => {
        const s = st[l.pid]; if (!s) return;
        const q0 = Math.max(s.qty, 0), q = num(l.qty);
        s.avg = q0 + q > 0 ? (q0 * s.avg + l.base) / (q0 + q) : s.avg; s.qty += q;
      });
      const pa = payAcc(d.pay, 'out');
      post(d.id, d.date, title, [{ acc: '1301', dr: base }, { acc: '1401', dr: vat }, { acc: pa, cr: total, party: pa === '2101' ? d.partyId : null }]);
      info[d.id] = { lines, base, vat, total };
    } else if (d.kind === 'expense') {
      const total = r2(num(d.amount)), vat = d.hasVat ? r2(total * rate / (1 + rate)) : 0, base = r2(total - vat);
      const pa = payAcc(d.pay, 'out');
      post(d.id, d.date, title + ' - ' + accName(d.acc), [{ acc: d.acc, dr: base }, { acc: '1401', dr: vat }, { acc: pa, cr: total, party: pa === '2101' ? d.partyId : null }]);
      info[d.id] = { base, vat, total };
    } else if (d.kind === 'receipt') {
      const a = r2(num(d.amount));
      post(d.id, d.date, title, [{ acc: payAcc(d.pay), dr: a }, { acc: '1201', cr: a, party: d.partyId }]);
      info[d.id] = { total: a };
    } else if (d.kind === 'payment') {
      const a = r2(num(d.amount));
      post(d.id, d.date, title, [{ acc: '2101', dr: a, party: d.partyId }, { acc: payAcc(d.pay), cr: a }]);
      info[d.id] = { total: a };
    } else if (d.kind === 'capital') {
      const a = r2(num(d.amount));
      post(d.id, d.date, title, [{ acc: payAcc(d.pay), dr: a }, { acc: '3101', cr: a }]);
      info[d.id] = { total: a };
    } else if (d.kind === 'transfer') {
      const a = r2(num(d.amount));
      post(d.id, d.date, title, [{ acc: d.to, dr: a }, { acc: d.from, cr: a }]);
      info[d.id] = { total: a };
    } else if (d.kind === 'vatpay') {
      const out = -(running['2201'] || 0), inp = running['1401'] || 0, net = r2(out - inp);
      post(d.id, d.date, title, [{ acc: '2201', dr: out }, { acc: '1401', cr: inp }, net >= 0 ? { acc: '1102', cr: net } : { acc: '1102', dr: -net }]);
      info[d.id] = { out, inp, total: net };
    } else if (d.kind === 'journal') {
      post(d.id, d.date, title + (d.note ? ' - ' + d.note : ''), d.lines.map(l => ({ acc: l.acc, dr: num(l.dr), cr: num(l.cr) })));
      info[d.id] = { total: r2(d.lines.reduce((s, l) => s + num(l.dr), 0)) };
    }
  }
  Object.values(st).forEach(s => { s.qty = Math.round(s.qty * 1000) / 1000; s.value = r2(Math.max(s.qty, 0) * s.avg); });
  return { entries, info, st, partyBal };
}

/* أرصدة خام (مدين - دائن) لفترة */
function rawBalances(from, to) {
  const b = {};
  for (const e of model().entries) {
    if ((from && e.date < from) || (to && e.date > to)) continue;
    for (const l of e.lines) b[l.acc] = (b[l.acc] || 0) + l.dr - l.cr;
  }
  for (const k in b) b[k] = r2(b[k]);
  return b;
}
const natural = (a, raw) => ['A', 'X'].includes(a.type) ? raw : -raw;
function grpSum(b, grp) { return r2(S.accounts.filter(a => a.grp === grp).reduce((s, a) => s + natural(a, b[a.code] || 0), 0)); }
function grpAccounts(b, grp) { return S.accounts.filter(a => a.grp === grp && r2(b[a.code] || 0)).map(a => ({ a, v: natural(a, b[a.code]) })); }

function incomeStatement(from, to) {
  const b = rawBalances(from, to);
  const sales = grpSum(b, 'sales'), returns = -grpSum(b, 'returns');
  const revenue = r2(sales - returns), cogs = grpSum(b, 'cogs'), gross = r2(revenue - cogs);
  const dist = grpSum(b, 'dist'), admin = grpSum(b, 'admin'), othinc = grpSum(b, 'othinc');
  const operating = r2(gross - dist - admin + othinc);
  const zakat = grpSum(b, 'zakat'), net = r2(operating - zakat);
  return { b, sales, returns, revenue, cogs, gross, dist, admin, othinc, operating, beforeZakat: operating, zakat, net, distList: grpAccounts(b, 'dist'), adminList: grpAccounts(b, 'admin') };
}
function balanceSheet(asOf) {
  const b = rawBalances(null, asOf);
  const cash = grpSum(b, 'cash'), ar = grpSum(b, 'ar'), inv = grpSum(b, 'inv'), prepaid = grpSum(b, 'prepaid');
  const vatNet = r2(grpSum(b, 'vatout') - grpSum(b, 'vatin'));
  const vatAsset = vatNet < 0 ? -vatNet : 0, vatLiab = vatNet > 0 ? vatNet : 0;
  const otherCA = r2(prepaid + vatAsset);
  const ca = r2(cash + ar + inv + otherCA), ppe = grpSum(b, 'ppe'), assets = r2(ca + ppe);
  const ap = grpSum(b, 'ap'), accrued = grpSum(b, 'accrued'), zakatpay = grpSum(b, 'zakatpay'), ocl = grpSum(b, 'ocl');
  const otherCL = r2(vatLiab + ocl);
  const cl = r2(ap + accrued + zakatpay + otherCL), liab = cl;
  const capital = grpSum(b, 'capital');
  let cum = 0; S.accounts.filter(a => a.type === 'R' || a.type === 'X').forEach(a => cum -= (b[a.code] || 0));
  const re = r2(grpSum(b, 're') + cum);
  const equity = r2(capital + re), le = r2(liab + equity);
  return { b, cash, ar, inv, prepaid, vatAsset, vatLiab, otherCA, ca, ppe, assets, ap, accrued, zakatpay, ocl, otherCL, cl, liab, capital, re, profitToDate: r2(cum), equity, le, ok: Math.abs(assets - le) < 0.011 };
}

/* ---------- واجهة: أدوات عامة ---------- */
let route = 'home', tab = {}, cart = null, draft = null, modalSave = null;
const VIEWS = [
  ['home', 'الرئيسية', '🏠'], ['pos', 'بيع جديد', '🛍️'], ['sales', 'الفواتير والمرتجعات', '🧾'], ['purchases', 'المشتريات', '📦'],
  ['expenses', 'المصروفات', '💸'], ['products', 'الأصناف والمخزون', '👗'], ['parties', 'العملاء والموردون', '👥'], ['cash', 'الصندوق والبنك', '🏦'],
  '-', ['reports', 'التقارير المالية', '📊'], ['vat', 'ضريبة القيمة المضافة', '🧮'], ['xbrl', 'تصدير XBRL', '🏛️'],
  '-', ['journal', 'القيود ودليل الحسابات', '📒'], ['settings', 'الإعدادات والنسخ الاحتياطي', '⚙️']
];
function toast(msg, bad) {
  $$('.toast').forEach(x => x.remove());
  const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), bad ? 4500 : 2600);
}
function modal(title, body, { onSave, saveLabel = 'حفظ', wide, extra = '' } = {}) {
  modalSave = onSave || null;
  $('#modal').innerHTML = `<div class="ov"><div class="md ${wide ? 'w' : ''}" role="dialog" aria-label="${esc(title)}">
    <h2>${esc(title)}</h2><div id="mb">${body}</div>
    <div class="ft">${onSave ? `<button class="btn p" data-act="msave">${esc(saveLabel)}</button>` : ''}${extra}<button class="btn" data-act="mclose">${onSave ? 'إلغاء' : 'إغلاق'}</button></div></div></div>`;
  const f = $('#mb input:not([type=checkbox]), #mb select'); if (f) f.focus();
}
function closeModal() { $('#modal').innerHTML = ''; modalSave = null; draft = null; }
const val = id => { const el = document.getElementById(id); return el ? (el.type === 'checkbox' ? el.checked : el.value.trim()) : ''; };
const opt = (v, label, sel) => `<option value="${esc(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${esc(label)}</option>`;
const field = (id, label, value = '', type = 'text', attrs = '') => `<div class="f"><label for="${id}">${label}</label><input id="${id}" type="${type}" value="${esc(value)}" ${attrs}></div>`;
const payOptions = (sel, allowCredit = true) => Object.entries(PAY).filter(([k]) => allowCredit || k !== 'credit').map(([k, v]) => opt(k, v, sel)).join('');
const partyOptions = (kind, sel, blank = '— اختر —') => opt('', blank, sel) + S.parties.filter(p => p.kind === kind).map(p => opt(p.id, p.name, sel)).join('');
function go(r) { route = r; location.hash = r; render(); window.scrollTo(0, 0); }
function download(name, text, type = 'text/plain') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function csv(rows) { return '﻿' + rows.map(r => r.map(c => { c = String(c ?? ''); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(',')).join('\n'); }
function tableToCsv(tbl) { return csv($$('tr', tbl).map(tr => $$('th,td', tr).map(td => td.innerText.replace(/\s+/g, ' ').trim()))); }
function printHtml(html) { $('#print').innerHTML = html; setTimeout(() => window.print(), 50); }
function periodPicker(key, from, to) {
  return `<div class="row" style="margin-bottom:14px">
    <div><label>من</label><input type="date" id="${key}-from" value="${from}" data-ch="period" data-k="${key}"></div>
    <div><label>إلى</label><input type="date" id="${key}-to" value="${to}" data-ch="period" data-k="${key}"></div>
    <div style="align-self:flex-end" class="row">
      <button class="btn s" data-act="qp" data-k="${key}" data-p="month">هذا الشهر</button>
      <button class="btn s" data-act="qp" data-k="${key}" data-p="last">الشهر الماضي</button>
      <button class="btn s" data-act="qp" data-k="${key}" data-p="quarter">هذا الربع</button>
      <button class="btn s" data-act="qp" data-k="${key}" data-p="year">السنة المالية</button>
    </div></div>`;
}
const periods = {};
function period(key) {
  if (!periods[key]) periods[key] = { from: fyStart(), to: today() };
  return periods[key];
}
function fyStart() { const s = S.settings.startDate || today(); const t = today(); let y = +t.slice(0, 4); const md = s.slice(5); if (t.slice(5) < md) y--; const c = y + '-' + md; return c < s ? s : c; }

/* ---------- الشاشات ---------- */
const V = {};

V.home = () => {
  const m = model(), t = today(), ms = monthStart(t);
  const sumSales = (from, to) => S.docs.filter(d => (d.kind === 'sale' || d.kind === 'return') && d.date >= from && d.date <= to)
    .reduce((s, d) => s + (d.kind === 'sale' ? 1 : -1) * (m.info[d.id]?.total || 0), 0);
  const isM = incomeStatement(ms, t), bs = balanceSheet(t);
  const cnt = S.docs.filter(d => d.kind === 'sale' && d.date === t).length;
  const low = S.products.filter(p => (m.st[p.id]?.qty ?? 0) <= num(S.settings.lowStock)).slice(0, 8);
  const recent = [...S.docs].sort(docOrder).reverse().slice(0, 8);
  const top = S.products.map(p => ({ p, s: m.st[p.id] })).filter(x => x.s.sold > 0).sort((a, b) => b.s.soldValue - a.s.soldValue).slice(0, 5);
  const setup = !S.settings.name || !S.products.length;
  return `<h1>${esc(S.settings.name || 'أهلاً بك')} 👋</h1><p class="sub">ملخص أعمالك اليوم ${dd(t)}</p>
  ${setup ? `<div class="card"><h2>ابدأ في ٣ خطوات</h2><ol class="steps">
    <li>${S.settings.name ? '✅' : '⬜'} أدخل <a href="#settings">بيانات الشركة والرقم الضريبي</a></li>
    <li>${S.docs.some(d => d.kind === 'capital') ? '✅' : '⬜'} سجّل <a href="#cash">رأس المال أو الرصيد النقدي الحالي</a></li>
    <li>${S.products.length ? '✅' : '⬜'} أضف <a href="#products">أصنافك</a> أو سجّل <a href="#purchases">فاتورة شراء</a> للبضاعة</li></ol>
    <div class="row"><span class="muted">تريد التجربة أولاً؟</span><button class="btn" data-act="demo">تحميل بيانات تجريبية</button></div></div>` : ''}
  <div class="quick">
    <button class="btn p" data-act="go" data-r="pos"><b>🛍️ بيع جديد</b><span>فاتورة ضريبية مبسطة</span></button>
    <button class="btn" data-act="new-purchase"><b>📦 شراء بضاعة</b><span>من مورد، يُضاف للمخزون</span></button>
    <button class="btn" data-act="new-expense"><b>💸 تسجيل مصروف</b><span>إيجار، رواتب، كهرباء...</span></button>
    <button class="btn" data-act="go" data-r="reports"><b>📊 الأرباح والقوائم</b><span>دخل، ميزانية، XBRL</span></button>
  </div>
  <div class="grid g4" style="margin-bottom:16px">
    <div class="kpi"><div class="l">مبيعات اليوم (شامل الضريبة)</div><div class="v">${fmt(sumSales(t, t))}</div><div class="n">${cnt} فاتورة</div></div>
    <div class="kpi"><div class="l">مبيعات الشهر (شامل الضريبة)</div><div class="v">${fmt(sumSales(ms, t))}</div><div class="n">صافي بدون ضريبة ${fmt(isM.revenue)}</div></div>
    <div class="kpi"><div class="l">صافي ربح الشهر</div><div class="v" style="color:${isM.net < 0 ? 'var(--bad)' : 'var(--ok)'}">${fmt(isM.net)}</div><div class="n">هامش مجمل الربح ${isM.revenue ? Math.round(isM.gross / isM.revenue * 100) : 0}%</div></div>
    <div class="kpi"><div class="l">النقد (الصندوق + البنك)</div><div class="v">${fmt(bs.cash)}</div><div class="n">مخزون بالتكلفة ${fmt(bs.inv)}</div></div>
  </div>
  <div class="grid g2">
    <div class="card"><h2>آخر العمليات</h2>${recent.length ? `<table>${recent.map(d => `<tr><td>${esc(KIND[d.kind][0])}<div class="muted" style="font-size:12px">${esc(d.no)} · ${dd(d.date)}</div></td><td class="num">${fmt(m.info[d.id]?.total)}</td></tr>`).join('')}</table>` : '<div class="empty">لا توجد عمليات بعد</div>'}</div>
    <div>
      <div class="card"><h2>تنبيهات</h2>
        ${bs.vatLiab > 0 ? `<div class="note warn" style="margin-bottom:8px">ضريبة قيمة مضافة مستحقة للهيئة: <b>${money(bs.vatLiab)}</b> ر.س · <a href="#vat">التفاصيل</a></div>` : ''}
        ${low.length ? `<div class="note bad">أصناف قاربت على النفاد:<br>${low.map(p => `${esc(pname(p))}: <b>${qfmt(m.st[p.id].qty)}</b>`).join('، ')}</div>` : '<div class="note ok">المخزون في وضع جيد</div>'}
      </div>
      <div class="card"><h2>الأكثر مبيعاً</h2>${top.length ? `<table>${top.map(x => `<tr><td>${esc(pname(x.p))}</td><td class="num">${qfmt(x.s.sold)} قطعة</td><td class="num">${fmt(x.s.soldValue)}</td></tr>`).join('')}</table>` : '<div class="empty">لا مبيعات بعد</div>'}</div>
    </div>
  </div>`;
};

/* --- نقطة البيع --- */
function newCart() { return { lines: [], pay: 'cash', partyId: '', date: today(), note: '', q: '', cat: '' }; }
V.pos = () => {
  if (!cart) cart = newCart();
  const m = model(), q = cart.q.toLowerCase();
  const list = S.products.filter(p => (!cart.cat || p.category === cart.cat) && (!q || (p.name + ' ' + p.sku + ' ' + p.color + ' ' + p.size).toLowerCase().includes(q)));
  const cats = [...new Set(S.products.map(p => p.category).filter(Boolean))];
  return `<h1>بيع جديد</h1><p class="sub">اضغط على الصنف لإضافته، أو امسح الباركود / اكتب رمز الصنف واضغط Enter</p>
  <div class="pos"><div class="card">
    <div class="row" style="margin-bottom:10px"><input id="pos-q" placeholder="🔎 ابحث بالاسم أو الرمز أو اللون..." value="${esc(cart.q)}" data-in="posq" style="flex:1" autocomplete="off"></div>
    <div class="tabs"><a class="${!cart.cat ? 'on' : ''}" data-act="poscat" data-c="">الكل</a>${cats.map(c => `<a class="${cart.cat === c ? 'on' : ''}" data-act="poscat" data-c="${esc(c)}">${esc(c)}</a>`).join('')}</div>
    <div class="prods">${list.map(p => { const s = m.st[p.id]; return `<button class="prod ${s.qty <= 0 ? 'out' : ''}" data-act="add" data-id="${p.id}"><b>${esc(p.name)}</b><div class="m">${esc([p.size, p.color].filter(Boolean).join(' · ') || p.category || '')}</div><div class="m">متوفر: ${qfmt(s.qty)}</div><div class="pr">${fmt(p.price)}</div></button>`; }).join('') || `<div class="empty">لا أصناف. <a href="#products">أضف أصنافاً</a></div>`}</div>
  </div>
  <div class="card" id="cart">${cartHtml()}</div></div>`;
};
function cartHtml() {
  const rate = num(S.settings.vatRate) / 100, c = calcLines(cart.lines, S.settings.inclusive, rate), m = model();
  return `<h2>الفاتورة</h2>
  ${cart.lines.length ? `<div class="tbl"><table class="cart"><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>خصم %</th><th class="num">الإجمالي</th><th></th></tr>
  ${c.lines.map((l, i) => { const p = prod(l.pid), s = m.st[l.pid]; return `<tr><td>${esc(pname(p))}${s && s.qty < num(l.qty) ? '<div><span class="pill warn">الكمية بالمخزون ' + qfmt(s.qty) + '</span></div>' : ''}</td>
    <td><input type="number" min="0" step="1" value="${esc(l.qty)}" data-in="cl" data-i="${i}" data-f="qty" style="width:58px"></td>
    <td><input type="number" min="0" step="0.01" value="${esc(l.price)}" data-in="cl" data-i="${i}" data-f="price"></td>
    <td><input type="number" min="0" max="100" step="1" value="${esc(l.disc || 0)}" data-in="cl" data-i="${i}" data-f="disc" style="width:54px"></td>
    <td class="num">${fmt(l.amt)}</td><td><button class="btn ghost s d" data-act="rm" data-i="${i}" title="حذف">✕</button></td></tr>`; }).join('')}</table></div>` : '<div class="empty">السلة فارغة</div>'}
  <div class="totals" style="margin:12px 0">
    <div><span>الإجمالي قبل الضريبة</span><b>${money(c.base)}</b></div>
    <div><span>ضريبة القيمة المضافة ${num(S.settings.vatRate)}%</span><b>${money(c.vat)}</b></div>
    <div class="g"><span>المطلوب</span><span>${money(c.total)} ر.س</span></div>
  </div>
  <label>طريقة الدفع</label>
  <div class="paybtns" style="margin-bottom:10px">${Object.entries(PAY).map(([k, v]) => `<button class="btn ${cart.pay === k ? 'on' : ''}" data-act="pay" data-p="${k}">${v}</button>`).join('')}</div>
  <div class="grid g2"><div class="f"><label>العميل ${cart.pay === 'credit' ? '(مطلوب للآجل)' : '(اختياري)'}</label><select data-ch="cartparty">${partyOptions('customer', cart.partyId, 'عميل نقدي')}</select></div>
  <div class="f"><label>التاريخ</label><input type="date" value="${cart.date}" data-ch="cartdate"></div></div>
  <div class="row"><button class="btn p big" data-act="checkout" style="flex:1">💾 حفظ الفاتورة وطباعتها</button><button class="btn" data-act="clearcart">تفريغ</button></div>
  <p class="muted" style="font-size:12px;margin:8px 0 0">${S.settings.inclusive ? 'أسعار البيع شاملة للضريبة' : 'أسعار البيع غير شاملة للضريبة'}، يمكن تغيير ذلك من الإعدادات.</p>`;
}
function addToCart(pid) {
  const p = prod(pid); if (!p) return;
  const ex = cart.lines.find(l => l.pid === pid && !num(l.disc));
  if (ex) ex.qty = num(ex.qty) + 1; else cart.lines.push({ pid, qty: 1, price: num(p.price), disc: 0 });
  $('#cart').innerHTML = cartHtml();
}
function checkout() {
  if (!cart.lines.length) return toast('السلة فارغة', 1);
  if (cart.lines.some(l => num(l.qty) <= 0)) return toast('الكمية يجب أن تكون أكبر من صفر', 1);
  if (cart.pay === 'credit' && !cart.partyId) return toast('اختر العميل للبيع الآجل', 1);
  const d = { id: uid(), ts: Date.now(), kind: 'sale', no: nextNo('sale'), date: cart.date || today(), pay: cart.pay, partyId: cart.partyId || null,
    rate: num(S.settings.vatRate), inclusive: !!S.settings.inclusive, lines: cart.lines.map(l => ({ pid: l.pid, qty: num(l.qty), price: num(l.price), disc: num(l.disc) })) };
  S.docs.push(d); save(); cart = newCart(); render();
  toast('تم حفظ الفاتورة ' + d.no);
  showInvoice(d.id);
}
function invoiceHtml(d) {
  const s = S.settings, c = model().info[d.id], p = party(d.partyId), isRet = d.kind === 'return';
  return `<div class="inv">
    <h2>${esc(s.name || 'اسم المتجر')}</h2>
    <div class="c">${esc(s.address)}${s.phone ? ' · ' + esc(s.phone) : ''}</div>
    <div class="c">الرقم الضريبي: ${esc(s.vat || '—')}${s.cr ? ' · س.ت: ' + esc(s.cr) : ''}</div>
    <h3 class="c">${isRet ? 'إشعار دائن (مرتجع)' : 'فاتورة ضريبية مبسطة'}</h3>
    <div>رقم: <b>${esc(d.no)}</b> · التاريخ: ${dd(d.date)}${isRet ? ' · عن فاتورة ' + esc(S.docs.find(x => x.id === d.refId)?.no || '') : ''}</div>
    <div>الدفع: ${esc(PAY[d.pay])}${p ? ' · العميل: ' + esc(p.name) : ''}</div>
    <table style="margin-top:8px"><tr><th>الصنف</th><th>كمية</th><th class="num">سعر</th><th class="num">المبلغ</th></tr>
    ${c.lines.map(l => `<tr><td>${esc(pname(prod(l.pid)))}${num(l.disc) ? ' <small>(خصم ' + num(l.disc) + '%)</small>' : ''}</td><td>${qfmt(l.qty)}</td><td class="num">${fmt(l.price)}</td><td class="num">${fmt(l.amt)}</td></tr>`).join('')}
    <tr class="tt"><td colspan="3">الإجمالي غير شامل الضريبة</td><td class="num">${fmt(c.base)}</td></tr>
    <tr class="tt"><td colspan="3">ضريبة القيمة المضافة ${num(d.rate)}%</td><td class="num">${fmt(c.vat)}</td></tr>
    <tr class="tt"><td colspan="3">الإجمالي شامل الضريبة</td><td class="num">${fmt(c.total)}</td></tr></table>
    <p class="c">${esc(s.footer)}</p></div>`;
}
function showInvoice(id) {
  const d = S.docs.find(x => x.id === id); if (!d) return;
  modal(KIND[d.kind][0] + ' ' + d.no, invoiceHtml(d), { extra: `<button class="btn p" data-act="print-inv" data-id="${id}">🖨️ طباعة</button>` });
}

/* --- الفواتير والمرتجعات --- */
V.sales = () => {
  const m = model(), t = tab.sales || 'sale', q = (tab.salesq || '').toLowerCase();
  const docs = S.docs.filter(d => d.kind === t && (!q || (d.no + ' ' + (party(d.partyId)?.name || '')).toLowerCase().includes(q))).sort(docOrder).reverse();
  return `<h1>الفواتير والمرتجعات</h1><p class="sub">لعمل مرتجع: اختر الفاتورة ثم اضغط «مرتجع»</p>
  <div class="row" style="margin-bottom:12px"><div class="tabs" style="margin:0"><a class="${t === 'sale' ? 'on' : ''}" data-act="tab" data-t="sales" data-v="sale">فواتير المبيعات</a><a class="${t === 'return' ? 'on' : ''}" data-act="tab" data-t="sales" data-v="return">المرتجعات</a></div>
  <span class="sp"></span><input placeholder="🔎 رقم الفاتورة أو العميل" value="${esc(tab.salesq || '')}" data-in="salesq" style="max-width:260px"></div>
  <div class="tbl"><table><tr><th>الرقم</th><th>التاريخ</th><th>العميل</th><th>الدفع</th><th class="num">قبل الضريبة</th><th class="num">الضريبة</th><th class="num">الإجمالي</th><th class="num">الربح</th><th></th></tr>
  ${docs.map(d => { const c = m.info[d.id]; return `<tr><td>${esc(d.no)}</td><td>${dd(d.date)}</td><td>${esc(party(d.partyId)?.name || 'نقدي')}</td><td>${esc(PAY[d.pay])}</td>
    <td class="num">${fmt(c.base)}</td><td class="num">${fmt(c.vat)}</td><td class="num"><b>${fmt(c.total)}</b></td><td class="num">${fmt((t === 'sale' ? 1 : -1) * (c.base - c.cost))}</td>
    <td class="row" style="flex-wrap:nowrap"><button class="btn s" data-act="inv" data-id="${d.id}">عرض</button>${t === 'sale' ? `<button class="btn s" data-act="ret" data-id="${d.id}">مرتجع</button>` : ''}<button class="btn s d" data-act="del" data-id="${d.id}">حذف</button></td></tr>`; }).join('') || '<tr><td colspan="9" class="empty">لا يوجد</td></tr>'}
  </table></div>`;
};
function returnDialog(saleId) {
  const sale = S.docs.find(d => d.id === saleId), c = model().info[saleId];
  const done = {}; S.docs.filter(d => d.kind === 'return' && d.refId === saleId).forEach(r => r.lines.forEach(l => done[l.idx] = (done[l.idx] || 0) + num(l.qty)));
  modal('مرتجع من الفاتورة ' + sale.no, `<p class="muted">حدد الكميات المرتجعة. سيُعاد المبلغ بنفس طريقة الدفع أو حسب اختيارك، وتعود القطع للمخزون.</p>
  <div class="tbl"><table><tr><th>الصنف</th><th>المباع</th><th>سبق إرجاعه</th><th>الكمية المرتجعة</th></tr>
  ${c.lines.map((l, i) => `<tr><td>${esc(pname(prod(l.pid)))}</td><td>${qfmt(l.qty)}</td><td>${qfmt(done[i] || 0)}</td><td><input type="number" min="0" max="${num(l.qty) - (done[i] || 0)}" value="0" id="rq-${i}" style="width:80px"></td></tr>`).join('')}</table></div>
  <div class="grid g2" style="margin-top:12px"><div class="f"><label>طريقة رد المبلغ</label><select id="r-pay">${payOptions(sale.pay, !!sale.partyId)}</select></div>${field('r-date', 'التاريخ', today() < sale.date ? sale.date : today(), 'date')}</div>`, {
    saveLabel: 'حفظ المرتجع', onSave: () => {
      const lines = []; c.lines.forEach((l, i) => { const q = num(val('rq-' + i)); if (q > 0) lines.push({ idx: i, pid: l.pid, qty: q, price: l.price, disc: l.disc, max: num(l.qty) - (done[i] || 0) }); });
      if (!lines.length) return toast('أدخل كمية مرتجعة', 1);
      if (lines.some(l => l.qty > l.max + 1e-9)) return toast('الكمية المرتجعة أكبر من المتاح', 1);
      const date = val('r-date'); if (date < sale.date) return toast('تاريخ المرتجع قبل تاريخ الفاتورة', 1);
      const pay = val('r-pay');
      const d = { id: uid(), ts: Date.now(), kind: 'return', no: nextNo('return'), refId: saleId, date, pay, partyId: sale.partyId, rate: sale.rate, inclusive: sale.inclusive, lines: lines.map(({ max, ...l }) => l) };
      S.docs.push(d); save(); closeModal(); render(); toast('تم حفظ المرتجع ' + d.no); showInvoice(d.id);
    }
  });
}
function deleteDoc(id) {
  const d = S.docs.find(x => x.id === id); if (!d) return;
  if (d.kind === 'sale' && S.docs.some(x => x.kind === 'return' && x.refId === id)) return toast('لا يمكن حذف فاتورة لها مرتجعات. احذف المرتجعات أولاً', 1);
  ask(`حذف ${KIND[d.kind][0]} ${d.no}؟ سيُعاد احتساب المخزون والأرصدة تلقائياً.`, () => { S.docs = S.docs.filter(x => x.id !== id); save(); render(); toast('تم الحذف'); }, 'حذف');
}

/* --- المشتريات --- */
V.purchases = () => {
  const m = model(), docs = S.docs.filter(d => d.kind === 'purchase').sort(docOrder).reverse();
  return `<div class="row"><div><h1>المشتريات</h1><p class="sub">كل شراء للبضاعة يُضاف للمخزون وتُحسب تكلفة القطعة بالمتوسط المرجح تلقائياً</p></div><span class="sp"></span><button class="btn p" data-act="new-purchase">+ فاتورة شراء</button></div>
  <div class="tbl"><table><tr><th>الرقم</th><th>التاريخ</th><th>المورد</th><th>رقم فاتورة المورد</th><th>الدفع</th><th class="num">قبل الضريبة</th><th class="num">الضريبة</th><th class="num">الإجمالي</th><th></th></tr>
  ${docs.map(d => { const c = m.info[d.id]; return `<tr><td>${esc(d.no)}</td><td>${dd(d.date)}</td><td>${esc(party(d.partyId)?.name || '—')}</td><td>${esc(d.ref || '')}</td><td>${esc(PAY[d.pay])}</td><td class="num">${fmt(c.base)}</td><td class="num">${fmt(c.vat)}</td><td class="num"><b>${fmt(c.total)}</b></td>
  <td class="row" style="flex-wrap:nowrap"><button class="btn s" data-act="view-purchase" data-id="${d.id}">عرض</button><button class="btn s d" data-act="del" data-id="${d.id}">حذف</button></td></tr>`; }).join('') || '<tr><td colspan="9" class="empty">لا مشتريات بعد</td></tr>'}</table></div>`;
};
function purchaseDialog() {
  draft = { lines: [{ pid: '', qty: 1, cost: 0 }] };
  modal('فاتورة شراء بضاعة', `<div class="grid g3">
    <div class="f"><label>المورد</label><div class="row" style="flex-wrap:nowrap"><select id="pu-party">${partyOptions('supplier', '')}</select><button class="btn s" data-act="quick-party" data-k="supplier" title="مورد جديد">+</button></div></div>
    ${field('pu-date', 'التاريخ', today(), 'date')}${field('pu-ref', 'رقم فاتورة المورد', '')}</div>
    <div class="grid g3"><div class="f"><label>طريقة الدفع</label><select id="pu-pay">${payOptions('credit')}</select></div>
    <div class="f"><label>&nbsp;</label><label class="chk"><input type="checkbox" id="pu-vat" checked data-ch="pu-tot"> المورد مسجل في ضريبة القيمة المضافة</label></div></div>
    <div class="tbl"><table><thead><tr><th>الصنف</th><th>الكمية</th><th>تكلفة القطعة (قبل الضريبة)</th><th class="num">المبلغ</th><th></th></tr></thead><tbody id="pu-lines"></tbody></table></div>
    <div class="row" style="margin-top:8px"><button class="btn s" data-act="pu-add">+ سطر</button><button class="btn s" data-act="quick-product">+ صنف جديد</button><span class="sp"></span><div id="pu-tot"></div></div>`, {
    wide: true, saveLabel: 'حفظ فاتورة الشراء', onSave: () => {
      const lines = draft.lines.filter(l => l.pid && num(l.qty) > 0).map(l => ({ pid: l.pid, qty: num(l.qty), cost: num(l.cost) }));
      if (!lines.length) return toast('أضف صنفاً واحداً على الأقل', 1);
      const pay = val('pu-pay'), partyId = val('pu-party');
      if (pay === 'credit' && !partyId) return toast('اختر المورد للشراء الآجل', 1);
      const d = { id: uid(), ts: Date.now(), kind: 'purchase', no: nextNo('purchase'), date: val('pu-date') || today(), pay, partyId: partyId || null, ref: val('pu-ref'), vatable: val('pu-vat'), rate: num(S.settings.vatRate), lines };
      S.docs.push(d); save(); closeModal(); render(); toast('تم حفظ فاتورة الشراء ' + d.no);
    }
  });
  puRender();
}
function puRender() {
  const pOpts = sel => opt('', '— اختر الصنف —', sel) + S.products.map(p => opt(p.id, pname(p) + (p.sku ? ' · ' + p.sku : ''), sel)).join('');
  $('#pu-lines').innerHTML = draft.lines.map((l, i) => `<tr><td><select data-ch="pul" data-i="${i}" data-f="pid">${pOpts(l.pid)}</select></td>
    <td><input type="number" min="0" value="${esc(l.qty)}" data-in="pul" data-i="${i}" data-f="qty" style="width:80px"></td>
    <td><input type="number" min="0" step="0.01" value="${esc(l.cost)}" data-in="pul" data-i="${i}" data-f="cost" style="width:120px"></td>
    <td class="num" id="pul-${i}">${fmt(num(l.qty) * num(l.cost))}</td><td><button class="btn ghost s d" data-act="pu-rm" data-i="${i}">✕</button></td></tr>`).join('');
  puTotals();
}
function puTotals() {
  const base = r2(draft.lines.reduce((s, l) => s + r2(num(l.qty) * num(l.cost)), 0)), vat = val('pu-vat') ? r2(base * num(S.settings.vatRate) / 100) : 0;
  draft.lines.forEach((l, i) => { const c = $('#pul-' + i); if (c) c.textContent = fmt(num(l.qty) * num(l.cost)); });
  $('#pu-tot').innerHTML = `قبل الضريبة ${money(base)} + ضريبة ${money(vat)} = <b>${money(base + vat)}</b> ر.س`;
}
function viewPurchase(id) {
  const d = S.docs.find(x => x.id === id), c = model().info[id];
  modal(d.no + ' · ' + (party(d.partyId)?.name || ''), `<p>التاريخ ${dd(d.date)} · ${esc(PAY[d.pay])}${d.ref ? ' · فاتورة المورد ' + esc(d.ref) : ''}</p>
  <div class="tbl"><table><tr><th>الصنف</th><th>الكمية</th><th class="num">التكلفة</th><th class="num">المبلغ</th></tr>${c.lines.map(l => `<tr><td>${esc(pname(prod(l.pid)))}</td><td>${qfmt(l.qty)}</td><td class="num">${fmt(l.cost)}</td><td class="num">${fmt(l.base)}</td></tr>`).join('')}
  <tr class="tot"><td colspan="3">الضريبة</td><td class="num">${fmt(c.vat)}</td></tr><tr class="grand"><td colspan="3">الإجمالي</td><td class="num">${fmt(c.total)}</td></tr></table></div>`);
}

/* --- المصروفات --- */
const expenseAccounts = () => S.accounts.filter(a => ['dist', 'admin', 'zakat', 'ppe', 'prepaid'].includes(a.grp) && a.code !== '1502');
V.expenses = () => {
  const m = model(), p = period('exp'), docs = S.docs.filter(d => d.kind === 'expense' && d.date >= p.from && d.date <= p.to).sort(docOrder).reverse();
  const byAcc = {}; docs.forEach(d => byAcc[d.acc] = (byAcc[d.acc] || 0) + m.info[d.id].base);
  const total = Object.values(byAcc).reduce((a, b) => a + b, 0);
  return `<div class="row"><div><h1>المصروفات</h1><p class="sub">الإيجار والرواتب والكهرباء والتسويق وشراء الأثاث والتجهيزات</p></div><span class="sp"></span><button class="btn p" data-act="new-expense">+ مصروف جديد</button></div>
  ${periodPicker('exp', p.from, p.to)}
  <div class="grid g2"><div class="tbl"><table><tr><th>الرقم</th><th>التاريخ</th><th>البند</th><th>البيان</th><th class="num">المبلغ</th><th></th></tr>
  ${docs.map(d => `<tr><td>${esc(d.no)}</td><td>${dd(d.date)}</td><td>${esc(accName(d.acc))}</td><td>${esc(d.note || '')}${d.hasVat ? ' <span class="pill">شامل ضريبة ' + fmt(m.info[d.id].vat) + '</span>' : ''}</td><td class="num"><b>${fmt(m.info[d.id].total)}</b></td><td><button class="btn s d" data-act="del" data-id="${d.id}">حذف</button></td></tr>`).join('') || '<tr><td colspan="6" class="empty">لا مصروفات في هذه الفترة</td></tr>'}</table></div>
  <div class="card"><h2>توزيع المصروفات (بدون الضريبة)</h2>${Object.entries(byAcc).sort((a, b) => b[1] - a[1]).map(([a, v]) => `<div style="margin-bottom:10px"><div class="row"><span>${esc(accName(a))}</span><span class="sp"></span>${money(v)}</div><div class="bar"><i style="width:${total ? v / total * 100 : 0}%"></i></div></div>`).join('') || '<div class="empty">—</div>'}</div></div>`;
};
function expenseDialog() {
  const groups = [['dist', 'مصروفات البيع'], ['admin', 'مصروفات إدارية'], ['zakat', 'الزكاة'], ['ppe', 'شراء أصول (أثاث، ديكور، أجهزة)'], ['prepaid', 'مدفوع مقدماً']];
  modal('تسجيل مصروف', `<div class="f"><label>البند</label><select id="ex-acc">${groups.map(([g, l]) => `<optgroup label="${l}">${expenseAccounts().filter(a => a.grp === g).map(a => opt(a.code, a.name)).join('')}</optgroup>`).join('')}</select></div>
    <div class="grid g2">${field('ex-amt', 'المبلغ المدفوع (الإجمالي)', '', 'number', 'min="0" step="0.01"')}${field('ex-date', 'التاريخ', today(), 'date')}</div>
    <div class="grid g2"><div class="f"><label>دُفع من</label><select id="ex-pay">${payOptions('cash')}</select></div><div class="f"><label>المورد (للآجل)</label><select id="ex-party">${partyOptions('supplier', '')}</select></div></div>
    <label class="chk f"><input type="checkbox" id="ex-vat"> المبلغ يشمل ضريبة قيمة مضافة (فاتورة ضريبية من مورد مسجل)</label>
    ${field('ex-note', 'البيان', '', 'text', 'placeholder="مثال: إيجار شهر مارس"')}
    <p class="muted" style="font-size:13px">الرواتب والإيجار والرسوم الحكومية عادة <b>بدون</b> ضريبة. الكهرباء والتسويق والصيانة عادة <b>بضريبة</b>.</p>`, {
    saveLabel: 'حفظ المصروف', onSave: () => {
      const amount = num(val('ex-amt')); if (amount <= 0) return toast('أدخل المبلغ', 1);
      const pay = val('ex-pay'), partyId = val('ex-party'); if (pay === 'credit' && !partyId) return toast('اختر المورد للمصروف الآجل', 1);
      const d = { id: uid(), ts: Date.now(), kind: 'expense', no: nextNo('expense'), date: val('ex-date') || today(), acc: val('ex-acc'), amount, hasVat: val('ex-vat'), pay, partyId: partyId || null, note: val('ex-note'), rate: num(S.settings.vatRate) };
      S.docs.push(d); save(); closeModal(); render(); toast('تم حفظ المصروف');
    }
  });
}

/* --- الأصناف --- */
V.products = () => {
  const m = model(), q = (tab.prodq || '').toLowerCase();
  const list = S.products.filter(p => !q || (p.name + ' ' + p.sku + ' ' + p.category + ' ' + p.color + ' ' + p.size).toLowerCase().includes(q));
  const tv = S.products.reduce((s, p) => s + m.st[p.id].value, 0), tq = S.products.reduce((s, p) => s + Math.max(m.st[p.id].qty, 0), 0);
  const rv = S.products.reduce((s, p) => s + Math.max(m.st[p.id].qty, 0) * num(p.price), 0);
  return `<div class="row"><div><h1>الأصناف والمخزون</h1><p class="sub">كل مقاس أو لون له سعر أو مخزون مختلف يُسجّل صنفاً مستقلاً</p></div><span class="sp"></span>
    <button class="btn" data-act="export-products">⬇️ Excel</button><button class="btn p" data-act="edit-product">+ صنف جديد</button></div>
  <div class="grid g3" style="margin-bottom:14px"><div class="kpi"><div class="l">عدد القطع بالمخزون</div><div class="v">${qfmt(tq)}</div></div>
  <div class="kpi"><div class="l">قيمة المخزون بالتكلفة</div><div class="v">${fmt(tv)}</div></div><div class="kpi"><div class="l">قيمة المخزون بسعر البيع</div><div class="v">${fmt(rv)}</div></div></div>
  <input placeholder="🔎 بحث" value="${esc(tab.prodq || '')}" data-in="prodq" style="max-width:300px;margin-bottom:10px">
  <div class="tbl"><table id="prod-tbl"><tr><th>الرمز</th><th>الصنف</th><th>الفئة</th><th>المقاس</th><th>اللون</th><th class="num">التكلفة</th><th class="num">سعر البيع</th><th class="num">الهامش</th><th class="num">الكمية</th><th class="num">القيمة</th><th></th></tr>
  ${list.map(p => { const s = m.st[p.id], cost = s.avg || num(p.openCost), net = S.settings.inclusive ? num(p.price) / (1 + num(S.settings.vatRate) / 100) : num(p.price);
    return `<tr><td>${esc(p.sku)}</td><td><b>${esc(p.name)}</b></td><td>${esc(p.category)}</td><td>${esc(p.size)}</td><td>${esc(p.color)}</td><td class="num">${fmt(cost)}</td><td class="num">${fmt(p.price)}</td>
    <td class="num">${net ? Math.round((net - cost) / net * 100) : 0}%</td><td class="num">${s.qty <= num(S.settings.lowStock) ? `<span class="pill ${s.qty <= 0 ? 'bad' : 'warn'}">${qfmt(s.qty)}</span>` : qfmt(s.qty)}</td><td class="num">${fmt(s.value)}</td>
    <td class="row" style="flex-wrap:nowrap"><button class="btn s" data-act="edit-product" data-id="${p.id}">تعديل</button><button class="btn s" data-act="copy-product" data-id="${p.id}" title="نسخ لمقاس أو لون آخر">نسخ</button></td></tr>`; }).join('') || '<tr><td colspan="11" class="empty">لا أصناف بعد</td></tr>'}</table></div>`;
};
function productDialog(id, copyFrom, after) {
  const src = prod(id || copyFrom) || {}, p = id ? src : { ...src, id: '', sku: '', size: copyFrom ? '' : src.size, openQty: 0 };
  const used = id && S.docs.some(d => (d.lines || []).some(l => l.pid === id));
  modal(id ? 'تعديل صنف' : 'صنف جديد', `<div class="grid g2">${field('p-name', 'اسم الصنف', p.name || '', 'text', 'placeholder="مثال: عباية كريب مطرزة"')}${field('p-sku', 'الرمز / الباركود', p.sku || '')}</div>
    <div class="grid g3"><div class="f"><label>الفئة</label><input id="p-cat" list="cats" value="${esc(p.category || '')}"><datalist id="cats">${CATS.map(c => `<option value="${c}">`).join('')}</datalist></div>${field('p-size', 'المقاس', p.size || '', 'text', 'placeholder="S, M, 52, 38..."')}${field('p-color', 'اللون', p.color || '')}</div>
    <div class="grid g2">${field('p-price', `سعر البيع ${S.settings.inclusive ? '(شامل الضريبة)' : '(قبل الضريبة)'}`, p.price ?? '', 'number', 'min="0" step="0.01"')}</div>
    <div class="card" style="background:#faf7f6"><b>رصيد افتتاحي</b> <span class="muted">(للبضاعة الموجودة عندك قبل بدء استخدام البرنامج فقط، أما البضاعة الجديدة فسجّلها كفاتورة شراء)</span>
    <div class="grid g2" style="margin-top:8px">${field('p-oq', 'الكمية الافتتاحية', p.openQty || 0, 'number', 'min="0"')}${field('p-oc', 'تكلفة القطعة', p.openCost || 0, 'number', 'min="0" step="0.01"')}</div></div>`, {
    saveLabel: 'حفظ', extra: id && !used ? `<button class="btn d" data-act="del-product" data-id="${id}">حذف الصنف</button>` : '',
    onSave: () => {
      const name = val('p-name'); if (!name) return toast('اكتب اسم الصنف', 1);
      const sku = val('p-sku'); if (sku && S.products.some(x => x.sku === sku && x.id !== id)) return toast('الرمز مستخدم لصنف آخر', 1);
      const data = { name, sku, category: val('p-cat'), size: val('p-size'), color: val('p-color'), price: num(val('p-price')), openQty: num(val('p-oq')), openCost: num(val('p-oc')) };
      let pid = id;
      if (id) Object.assign(prod(id), data); else { pid = uid(); S.products.push({ id: pid, ...data }); }
      save(); closeModal(); if (after) after(pid); else render(); toast('تم حفظ الصنف');
    }
  });
}

/* --- العملاء والموردون --- */
V.parties = () => {
  const m = model(), k = tab.parties || 'customer';
  const list = S.parties.filter(p => p.kind === k);
  const bal = p => k === 'customer' ? (m.partyBal[p.id] || 0) : -(m.partyBal[p.id] || 0);
  return `<div class="row"><div><h1>العملاء والموردون</h1><p class="sub">متابعة الديون: ما لك عند العملاء وما عليك للموردين</p></div><span class="sp"></span><button class="btn p" data-act="edit-party" data-k="${k}">+ ${k === 'customer' ? 'عميل' : 'مورد'} جديد</button></div>
  <div class="tabs"><a class="${k === 'customer' ? 'on' : ''}" data-act="tab" data-t="parties" data-v="customer">العملاء</a><a class="${k === 'supplier' ? 'on' : ''}" data-act="tab" data-t="parties" data-v="supplier">الموردون</a></div>
  <div class="tbl"><table><tr><th>الاسم</th><th>الجوال</th><th>الرقم الضريبي</th><th class="num">${k === 'customer' ? 'المستحق لنا' : 'المستحق علينا'}</th><th></th></tr>
  ${list.map(p => `<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.phone)}</td><td>${esc(p.vat)}</td><td class="num">${bal(p) ? `<b>${fmt(bal(p))}</b>` : '<span class="muted">0.00</span>'}</td>
  <td class="row" style="flex-wrap:nowrap"><button class="btn s" data-act="pay-party" data-id="${p.id}">${k === 'customer' ? 'قبض دفعة' : 'سداد دفعة'}</button><button class="btn s" data-act="stmt" data-id="${p.id}">كشف حساب</button><button class="btn s" data-act="edit-party" data-id="${p.id}" data-k="${k}">تعديل</button></td></tr>`).join('') || '<tr><td colspan="5" class="empty">لا يوجد</td></tr>'}
  </table></div>`;
};
function partyDialog(kind, id, after) {
  const p = party(id) || {};
  modal((id ? 'تعديل ' : 'إضافة ') + (kind === 'customer' ? 'عميل' : 'مورد'), `${field('pt-name', 'الاسم', p.name || '')}<div class="grid g2">${field('pt-phone', 'الجوال', p.phone || '', 'tel')}${field('pt-vat', 'الرقم الضريبي (اختياري)', p.vat || '')}</div>`, {
    onSave: () => {
      const name = val('pt-name'); if (!name) return toast('اكتب الاسم', 1);
      let pid = id;
      if (id) Object.assign(p, { name, phone: val('pt-phone'), vat: val('pt-vat') });
      else { pid = uid(); S.parties.push({ id: pid, kind, name, phone: val('pt-phone'), vat: val('pt-vat') }); }
      save(); if (after) { after(pid); } else { closeModal(); render(); } toast('تم الحفظ');
    }
  });
}
function partyPayDialog(id) {
  const p = party(id), isC = p.kind === 'customer', bal = (isC ? 1 : -1) * (model().partyBal[id] || 0);
  modal((isC ? 'قبض دفعة من ' : 'سداد دفعة إلى ') + p.name, `<p>الرصيد الحالي: <b>${money(bal)}</b> ر.س</p><div class="grid g2">${field('pp-amt', 'المبلغ', bal > 0 ? r2(bal) : '', 'number', 'min="0" step="0.01"')}${field('pp-date', 'التاريخ', today(), 'date')}</div>
    <div class="f"><label>${isC ? 'استُلم في' : 'دُفع من'}</label><select id="pp-pay">${payOptions('cash', false)}</select></div>${field('pp-note', 'ملاحظة', '')}`, {
    onSave: () => {
      const amount = num(val('pp-amt')); if (amount <= 0) return toast('أدخل المبلغ', 1);
      const kind = isC ? 'receipt' : 'payment';
      S.docs.push({ id: uid(), ts: Date.now(), kind, no: nextNo(kind), date: val('pp-date') || today(), partyId: id, amount, pay: val('pp-pay'), note: val('pp-note') });
      save(); closeModal(); render(); toast('تم تسجيل ' + KIND[kind][0]);
    }
  });
}
function statementDialog(id) {
  const p = party(id), sign = p.kind === 'customer' ? 1 : -1; let run = 0;
  const rows = model().entries.filter(e => e.lines.some(l => l.party === id)).map(e => {
    const v = e.lines.filter(l => l.party === id).reduce((s, l) => s + l.dr - l.cr, 0); run += v;
    return `<tr><td>${dd(e.date)}</td><td>${esc(e.memo)}</td><td class="num">${v * sign > 0 ? fmt(Math.abs(v)) : ''}</td><td class="num">${v * sign < 0 ? fmt(Math.abs(v)) : ''}</td><td class="num">${fmt(run * sign)}</td></tr>`;
  });
  const html = `<div class="doc-print"><h2>كشف حساب: ${esc(p.name)}</h2><p class="muted">${esc(S.settings.name)} · ${dd(today())}</p><div class="tbl"><table><tr><th>التاريخ</th><th>البيان</th><th class="num">${p.kind === 'customer' ? 'عليه' : 'له'}</th><th class="num">${p.kind === 'customer' ? 'سدّد' : 'سدّدنا'}</th><th class="num">الرصيد</th></tr>${rows.join('') || '<tr><td colspan="5" class="empty">لا حركات آجلة</td></tr>'}</table></div></div>`;
  modal('كشف حساب', html, { wide: true, extra: `<button class="btn p" data-act="print-modal">🖨️ طباعة</button>` });
}

/* --- الصندوق والبنك --- */
V.cash = () => {
  const m = model(), bs = balanceSheet(today());
  const b = rawBalances(null, today());
  const rows = m.entries.filter(e => e.lines.some(l => l.acc === '1101' || l.acc === '1102')).slice(-60).reverse();
  return `<div class="row"><div><h1>الصندوق والبنك</h1><p class="sub">أين أموالك الآن، وكل حركة دخلت أو خرجت</p></div></div>
  <div class="grid g3" style="margin-bottom:14px"><div class="kpi"><div class="l">الصندوق (كاش المحل)</div><div class="v">${fmt(b['1101'] || 0)}</div></div><div class="kpi"><div class="l">البنك والشبكة</div><div class="v">${fmt(b['1102'] || 0)}</div></div><div class="kpi"><div class="l">الإجمالي</div><div class="v">${fmt(bs.cash)}</div></div></div>
  <div class="row" style="margin-bottom:14px"><button class="btn p" data-act="capital">+ إيداع رأس مال / رصيد افتتاحي</button><button class="btn" data-act="transfer" data-f="1101" data-t="1102">إيداع الكاش في البنك</button><button class="btn" data-act="transfer" data-f="1102" data-t="1101">سحب من البنك للصندوق</button></div>
  <div class="tbl"><table><tr><th>التاريخ</th><th>البيان</th><th class="num">الصندوق</th><th class="num">البنك</th></tr>
  ${rows.map(e => { const v = a => r2(e.lines.filter(l => l.acc === a).reduce((s, l) => s + l.dr - l.cr, 0)); const c = v('1101'), k = v('1102');
    return `<tr><td>${dd(e.date)}</td><td>${esc(e.memo)}</td><td class="num" style="color:${c < 0 ? 'var(--bad)' : 'var(--ok)'}">${c ? fmt(c) : ''}</td><td class="num" style="color:${k < 0 ? 'var(--bad)' : 'var(--ok)'}">${k ? fmt(k) : ''}</td></tr>`; }).join('') || '<tr><td colspan="4" class="empty">لا حركات</td></tr>'}</table></div>`;
};
function capitalDialog() {
  modal('إيداع رأس مال', `<p class="muted">استخدمه لتسجيل المبلغ الذي بدأت به الشركة، أو أي زيادة في رأس المال من الشركاء.</p><div class="grid g2">${field('c-amt', 'المبلغ', '', 'number', 'min="0" step="0.01"')}${field('c-date', 'التاريخ', S.docs.length ? today() : S.settings.startDate, 'date')}</div>
  <div class="f"><label>أُودع في</label><select id="c-pay">${opt('bank', 'البنك')}${opt('cash', 'الصندوق')}</select></div>`, {
    onSave: () => {
      const amount = num(val('c-amt')); if (amount <= 0) return toast('أدخل المبلغ', 1);
      S.docs.push({ id: uid(), ts: Date.now(), kind: 'capital', no: nextNo('capital'), date: val('c-date') || today(), amount, pay: val('c-pay') });
      save(); closeModal(); render(); toast('تم التسجيل');
    }
  });
}
function transferDialog(from, to) {
  modal(`تحويل من ${accName(from)} إلى ${accName(to)}`, `<div class="grid g2">${field('t-amt', 'المبلغ', '', 'number', 'min="0" step="0.01"')}${field('t-date', 'التاريخ', today(), 'date')}</div>`, {
    onSave: () => {
      const amount = num(val('t-amt')); if (amount <= 0) return toast('أدخل المبلغ', 1);
      S.docs.push({ id: uid(), ts: Date.now(), kind: 'transfer', no: nextNo('transfer'), date: val('t-date') || today(), amount, from, to });
      save(); closeModal(); render(); toast('تم التحويل');
    }
  });
}

/* --- التقارير --- */
const REPORTS = [['is', 'قائمة الدخل (الأرباح والخسائر)'], ['bs', 'الميزانية العمومية (المركز المالي)'], ['tb', 'ميزان المراجعة'], ['gl', 'كشف حساب (دفتر الأستاذ)'], ['items', 'ربحية الأصناف'], ['inv', 'جرد المخزون']];
V.reports = () => {
  const r = tab.reports || 'is', p = period('rep');
  let body = '';
  if (r === 'is') body = isTable(incomeStatement(p.from, p.to), p);
  if (r === 'bs') body = bsTable(balanceSheet(p.to), p.to);
  if (r === 'tb') body = tbTable(p);
  if (r === 'gl') body = glTable(p);
  if (r === 'items') body = itemsTable(p);
  if (r === 'inv') body = invTable();
  return `<h1>التقارير المالية</h1><p class="sub">تُبنى تلقائياً من عملياتك اليومية. يمكن طباعتها أو تصديرها إلى Excel</p>
  <div class="tabs">${REPORTS.map(([k, l]) => `<a class="${r === k ? 'on' : ''}" data-act="tab" data-t="reports" data-v="${k}">${l}</a>`).join('')}</div>
  ${r !== 'inv' ? periodPicker('rep', p.from, p.to) : ''}
  <div class="row" style="margin-bottom:10px"><span class="sp"></span><button class="btn" data-act="rep-csv">⬇️ Excel (CSV)</button><button class="btn" data-act="rep-print">🖨️ طباعة</button></div>
  <div class="card" id="report">${body}</div>`;
};
const L = (label, v, cls = '', ind) => `<tr class="${cls}"><td class="${ind ? 'ind' : ''}">${label}</td><td class="num">${fmt(v)}</td></tr>`;
function repHead(title, sub) { return `<div style="text-align:center;margin-bottom:12px"><h2 style="margin:0">${esc(S.settings.name || '')}</h2><div><b>${title}</b></div><div class="muted">${sub} · المبالغ بالريال السعودي</div></div>`; }
function isTable(i, p) {
  return `${repHead('قائمة الدخل', `للفترة من ${dd(p.from)} إلى ${dd(p.to)}`)}<table>
  ${L('المبيعات', i.sales, '', 1)}${L('يُطرح: مردودات المبيعات', -i.returns, '', 1)}${L('صافي المبيعات (الإيرادات)', i.revenue, 'tot')}
  ${L('تكلفة البضاعة المباعة', -i.cogs, '', 1)}${L('مجمل الربح', i.gross, 'tot')}
  <tr class="head"><td colspan="2">مصروفات البيع والتوزيع</td></tr>${i.distList.map(x => L(esc(x.a.name), -x.v, '', 1)).join('')}${L('إجمالي مصروفات البيع والتوزيع', -i.dist, 'tot')}
  <tr class="head"><td colspan="2">المصروفات الإدارية والعمومية</td></tr>${i.adminList.map(x => L(esc(x.a.name), -x.v, '', 1)).join('')}${L('إجمالي المصروفات الإدارية', -i.admin, 'tot')}
  ${i.othinc ? L('إيرادات أخرى', i.othinc, '', 1) : ''}${L('الربح من العمليات قبل الزكاة', i.operating, 'tot')}
  ${L('الزكاة', -i.zakat, '', 1)}${L('صافي الربح (الخسارة)', i.net, 'grand')}</table>
  <p class="muted" style="font-size:13px">هامش مجمل الربح: ${i.revenue ? (i.gross / i.revenue * 100).toFixed(1) : 0}% · هامش صافي الربح: ${i.revenue ? (i.net / i.revenue * 100).toFixed(1) : 0}%</p>`;
}
function bsTable(b, asOf) {
  return `${repHead('قائمة المركز المالي (الميزانية العمومية)', `كما في ${dd(asOf)}`)}<table>
  <tr class="head"><td colspan="2">الأصول المتداولة</td></tr>${L('النقد وما في حكمه', b.cash, '', 1)}${L('العملاء (ذمم مدينة)', b.ar, '', 1)}${L('المخزون', b.inv, '', 1)}${b.otherCA ? L('أصول متداولة أخرى' + (b.vatAsset ? ' (تشمل ضريبة قيمة مضافة مستردة)' : ''), b.otherCA, '', 1) : ''}${L('إجمالي الأصول المتداولة', b.ca, 'tot')}
  <tr class="head"><td colspan="2">الأصول غير المتداولة</td></tr>${L('الأثاث والتجهيزات بالصافي', b.ppe, '', 1)}${L('إجمالي الأصول غير المتداولة', b.ppe, 'tot')}
  ${L('إجمالي الأصول', b.assets, 'grand')}
  <tr class="head"><td colspan="2">الالتزامات المتداولة</td></tr>${L('الموردون (ذمم دائنة)', b.ap, '', 1)}${b.accrued ? L('رواتب ومصروفات مستحقة', b.accrued, '', 1) : ''}${L('ضريبة القيمة المضافة المستحقة', b.vatLiab, '', 1)}${b.ocl ? L('التزامات متداولة أخرى', b.ocl, '', 1) : ''}${b.zakatpay ? L('الزكاة المستحقة', b.zakatpay, '', 1) : ''}${L('إجمالي الالتزامات', b.liab, 'tot')}
  <tr class="head"><td colspan="2">حقوق الملكية</td></tr>${L('رأس المال', b.capital, '', 1)}${L('الأرباح المبقاة (شاملة ربح الفترة)', b.re, '', 1)}${L('إجمالي حقوق الملكية', b.equity, 'tot')}
  ${L('إجمالي الالتزامات وحقوق الملكية', b.le, 'grand')}</table>
  <div class="note ${b.ok ? 'ok' : 'bad'}" style="margin-top:10px">${b.ok ? '✅ الميزانية متوازنة: الأصول = الالتزامات + حقوق الملكية' : '⚠️ الميزانية غير متوازنة، راجع القيود اليدوية'}</div>`;
}
function tbTable(p) {
  const open = rawBalances(null, addDays(p.from, -1)), mv = {}, dr = {}, cr = {};
  model().entries.forEach(e => { if (e.date < p.from || e.date > p.to) return; e.lines.forEach(l => { dr[l.acc] = (dr[l.acc] || 0) + l.dr; cr[l.acc] = (cr[l.acc] || 0) + l.cr; mv[l.acc] = 1; }); });
  let t = [0, 0, 0, 0, 0, 0];
  const rows = S.accounts.filter(a => mv[a.code] || r2(open[a.code])).map(a => {
    const o = r2(open[a.code] || 0), d = r2(dr[a.code] || 0), c = r2(cr[a.code] || 0), cl = r2(o + d - c);
    const v = [o > 0 ? o : 0, o < 0 ? -o : 0, d, c, cl > 0 ? cl : 0, cl < 0 ? -cl : 0]; v.forEach((x, i) => t[i] += x);
    return `<tr><td>${a.code}</td><td>${esc(a.name)}</td>${v.map(x => `<td class="num">${x ? fmt(x) : ''}</td>`).join('')}</tr>`;
  });
  return `${repHead('ميزان المراجعة', `للفترة من ${dd(p.from)} إلى ${dd(p.to)}`)}<div class="tbl"><table><tr><th>الرمز</th><th>الحساب</th><th class="num">افتتاحي مدين</th><th class="num">افتتاحي دائن</th><th class="num">حركة مدين</th><th class="num">حركة دائن</th><th class="num">ختامي مدين</th><th class="num">ختامي دائن</th></tr>${rows.join('')}<tr class="grand"><td colspan="2">الإجمالي</td>${t.map(x => `<td class="num">${fmt(x)}</td>`).join('')}</tr></table></div>`;
}
function glTable(p) {
  const code = tab.glacc || '1101', a = acc(code), sign = ['A', 'X'].includes(a.type) ? 1 : -1;
  let run = sign * (rawBalances(null, addDays(p.from, -1))[code] || 0);
  const rows = model().entries.filter(e => e.date >= p.from && e.date <= p.to && e.lines.some(l => l.acc === code)).map(e => {
    const d = e.lines.filter(l => l.acc === code).reduce((s, l) => s + l.dr, 0), c = e.lines.filter(l => l.acc === code).reduce((s, l) => s + l.cr, 0);
    run += sign * (d - c);
    return `<tr><td>${dd(e.date)}</td><td>${esc(e.memo)}</td><td class="num">${d ? fmt(d) : ''}</td><td class="num">${c ? fmt(c) : ''}</td><td class="num">${fmt(run)}</td></tr>`;
  });
  return `<div class="f" style="max-width:360px"><label>الحساب</label><select data-ch="glacc">${S.accounts.map(x => opt(x.code, x.code + ' - ' + x.name, code)).join('')}</select></div>
  ${repHead('كشف حساب: ' + esc(a.name), `للفترة من ${dd(p.from)} إلى ${dd(p.to)}`)}<div class="tbl"><table><tr><th>التاريخ</th><th>البيان</th><th class="num">مدين</th><th class="num">دائن</th><th class="num">الرصيد</th></tr>
  <tr><td></td><td>رصيد أول المدة</td><td></td><td></td><td class="num">${fmt(sign * (rawBalances(null, addDays(p.from, -1))[code] || 0))}</td></tr>${rows.join('')}</table></div>`;
}
function itemsTable(p) {
  const m = model(), agg = {};
  S.docs.filter(d => (d.kind === 'sale' || d.kind === 'return') && d.date >= p.from && d.date <= p.to).forEach(d => {
    const sg = d.kind === 'sale' ? 1 : -1;
    m.info[d.id].lines.forEach(l => { const a = agg[l.pid] || (agg[l.pid] = { q: 0, rev: 0, cost: 0 }); a.q += sg * num(l.qty); a.rev += sg * l.base; a.cost += sg * l.cost; });
  });
  const rows = Object.entries(agg).sort((a, b) => (b[1].rev - b[1].cost) - (a[1].rev - a[1].cost));
  const cat = {}; rows.forEach(([pid, a]) => { const c = prod(pid)?.category || 'أخرى'; cat[c] = cat[c] || { rev: 0, prof: 0 }; cat[c].rev += a.rev; cat[c].prof += a.rev - a.cost; });
  return `${repHead('ربحية الأصناف', `للفترة من ${dd(p.from)} إلى ${dd(p.to)}`)}<div class="tbl"><table><tr><th>الصنف</th><th class="num">الكمية المباعة</th><th class="num">صافي المبيعات</th><th class="num">التكلفة</th><th class="num">الربح</th><th class="num">الهامش</th></tr>
  ${rows.map(([pid, a]) => `<tr><td>${esc(pname(prod(pid)))}</td><td class="num">${qfmt(a.q)}</td><td class="num">${fmt(a.rev)}</td><td class="num">${fmt(a.cost)}</td><td class="num"><b>${fmt(a.rev - a.cost)}</b></td><td class="num">${a.rev ? Math.round((a.rev - a.cost) / a.rev * 100) : 0}%</td></tr>`).join('') || '<tr><td colspan="6" class="empty">لا مبيعات في الفترة</td></tr>'}</table></div>
  <h3>حسب الفئة</h3><div class="tbl"><table><tr><th>الفئة</th><th class="num">صافي المبيعات</th><th class="num">الربح</th></tr>${Object.entries(cat).map(([c, v]) => `<tr><td>${esc(c)}</td><td class="num">${fmt(v.rev)}</td><td class="num">${fmt(v.prof)}</td></tr>`).join('')}</table></div>`;
}
function invTable() {
  const m = model(); let tq = 0, tv = 0;
  const rows = S.products.map(p => { const s = m.st[p.id]; tq += Math.max(s.qty, 0); tv += s.value; return `<tr><td>${esc(p.sku)}</td><td>${esc(pname(p))}</td><td>${esc(p.category)}</td><td class="num">${qfmt(s.qty)}</td><td class="num">${fmt(s.avg)}</td><td class="num">${fmt(s.value)}</td><td></td></tr>`; });
  return `${repHead('جرد المخزون', `كما في ${dd(today())} · التكلفة بالمتوسط المرجح`)}<div class="tbl"><table><tr><th>الرمز</th><th>الصنف</th><th>الفئة</th><th class="num">الكمية بالنظام</th><th class="num">متوسط التكلفة</th><th class="num">القيمة</th><th>الجرد الفعلي</th></tr>${rows.join('')}<tr class="grand"><td colspan="3">الإجمالي</td><td class="num">${qfmt(tq)}</td><td></td><td class="num">${fmt(tv)}</td><td></td></tr></table></div>`;
}

/* --- ضريبة القيمة المضافة --- */
function vatSummary(from, to) {
  const m = model(), r = { sales: 0, salesVat: 0, ret: 0, retVat: 0, pur: 0, purVat: 0, exp: 0, expVat: 0, nonVat: 0 };
  S.docs.filter(d => d.date >= from && d.date <= to).forEach(d => {
    const c = m.info[d.id];
    if (d.kind === 'sale') { r.sales += c.base; r.salesVat += c.vat; }
    if (d.kind === 'return') { r.ret += c.base; r.retVat += c.vat; }
    if (d.kind === 'purchase') { if (d.vatable) { r.pur += c.base; r.purVat += c.vat; } else r.nonVat += c.base; }
    if (d.kind === 'expense') { if (d.hasVat) { r.exp += c.base; r.expVat += c.vat; } else r.nonVat += c.total; }
  });
  for (const k in r) r[k] = r2(r[k]);
  r.out = r2(r.salesVat - r.retVat); r.inp = r2(r.purVat + r.expVat); r.net = r2(r.out - r.inp);
  return r;
}
V.vat = () => {
  const p = period('vat'), v = vatSummary(p.from, p.to), bs = balanceSheet(today());
  const pays = S.docs.filter(d => d.kind === 'vatpay').sort(docOrder).reverse();
  return `<h1>ضريبة القيمة المضافة</h1><p class="sub">ملخص جاهز لتعبئة الإقرار الضريبي في بوابة هيئة الزكاة والضريبة والجمارك</p>
  ${periodPicker('vat', p.from, p.to)}
  <div class="card" id="report">${repHead('ملخص إقرار ضريبة القيمة المضافة', `للفترة من ${dd(p.from)} إلى ${dd(p.to)}`)}
  <div class="tbl"><table><tr><th>البند في الإقرار</th><th class="num">المبلغ (بدون الضريبة)</th><th class="num">التعديلات</th><th class="num">ضريبة القيمة المضافة</th></tr>
  <tr><td>١. المبيعات الخاضعة للنسبة الأساسية</td><td class="num">${fmt(v.sales)}</td><td class="num">${fmt(-v.ret)}</td><td class="num">${fmt(v.out)}</td></tr>
  <tr class="tot"><td>إجمالي المبيعات</td><td class="num">${fmt(v.sales)}</td><td class="num">${fmt(-v.ret)}</td><td class="num">${fmt(v.out)}</td></tr>
  <tr><td>٧. المشتريات الخاضعة للنسبة الأساسية (بضاعة)</td><td class="num">${fmt(v.pur)}</td><td class="num"></td><td class="num">${fmt(v.purVat)}</td></tr>
  <tr><td>٧. المشتريات الخاضعة للنسبة الأساسية (مصروفات)</td><td class="num">${fmt(v.exp)}</td><td class="num"></td><td class="num">${fmt(v.expVat)}</td></tr>
  <tr><td class="muted">مشتريات ومصروفات غير خاضعة (لا تُدرج كضريبة مدخلات)</td><td class="num muted">${fmt(v.nonVat)}</td><td></td><td></td></tr>
  <tr class="tot"><td>إجمالي المشتريات</td><td class="num">${fmt(v.pur + v.exp)}</td><td></td><td class="num">${fmt(v.inp)}</td></tr>
  <tr class="grand"><td>صافي الضريبة المستحقة للفترة ${v.net < 0 ? '(مبلغ مسترد)' : ''}</td><td></td><td></td><td class="num">${fmt(v.net)}</td></tr></table></div></div>
  <div class="card"><h2>سداد الضريبة</h2><p>رصيد الضريبة المستحق حالياً في الدفاتر: <b>${money(bs.vatLiab - bs.vatAsset)}</b> ر.س</p>
  <p class="muted">بعد سدادك للإقرار في بوابة الهيئة، سجّل السداد هنا لتصفير حسابات الضريبة (يُخصم من البنك).</p>
  <div class="row"><input type="date" id="vp-date" value="${today()}" style="max-width:180px"><button class="btn p" data-act="vatpay">تسجيل سداد الضريبة</button></div>
  ${pays.length ? `<h3>السدادات السابقة</h3><table>${pays.map(d => `<tr><td>${esc(d.no)}</td><td>${dd(d.date)}</td><td class="num">${fmt(model().info[d.id].total)}</td><td><button class="btn s d" data-act="del" data-id="${d.id}">حذف</button></td></tr>`).join('')}</table>` : ''}</div>`;
};

/* --- XBRL --- */
const IFRS_NS = 'https://xbrl.ifrs.org/taxonomy/2024-03-27/ifrs-full';
const IFRS_XSD = 'https://xbrl.ifrs.org/taxonomy/2024-03-27/full_ifrs_entry_point_2024-03-27.xsd';
function xbrlFacts(from, to) {
  const i = incomeStatement(from, to), b = balanceSheet(to);
  return {
    i, b, facts: [
      ['Revenue', 'D', 'الإيرادات (صافي المبيعات)', i.revenue],
      ['CostOfSales', 'D', 'تكلفة المبيعات', i.cogs],
      ['GrossProfit', 'D', 'مجمل الربح', i.gross],
      ['OtherIncome', 'D', 'إيرادات أخرى', i.othinc],
      ['DistributionCosts', 'D', 'مصروفات البيع والتوزيع', i.dist],
      ['AdministrativeExpense', 'D', 'المصروفات الإدارية والعمومية', i.admin],
      ['ProfitLossFromOperatingActivities', 'D', 'الربح من العمليات', i.operating],
      ['ProfitLossBeforeTax', 'D', 'الربح قبل الزكاة', i.beforeZakat],
      ['IncomeTaxExpenseContinuingOperations', 'D', 'الزكاة', i.zakat],
      ['ProfitLoss', 'D', 'صافي الربح (الخسارة)', i.net],
      ['ComprehensiveIncome', 'D', 'إجمالي الدخل الشامل', i.net],
      ['CashAndCashEquivalents', 'I', 'النقد وما في حكمه', b.cash],
      ['TradeAndOtherCurrentReceivables', 'I', 'الذمم المدينة التجارية', b.ar],
      ['Inventories', 'I', 'المخزون', b.inv],
      ['OtherCurrentAssets', 'I', 'أصول متداولة أخرى', b.otherCA],
      ['CurrentAssets', 'I', 'إجمالي الأصول المتداولة', b.ca],
      ['PropertyPlantAndEquipment', 'I', 'الممتلكات والمعدات', b.ppe],
      ['NoncurrentAssets', 'I', 'إجمالي الأصول غير المتداولة', b.ppe],
      ['Assets', 'I', 'إجمالي الأصول', b.assets],
      ['TradeAndOtherCurrentPayables', 'I', 'الذمم الدائنة التجارية والمستحقات', r2(b.ap + b.accrued)],
      ['CurrentTaxLiabilities', 'I', 'الزكاة المستحقة', b.zakatpay],
      ['OtherCurrentLiabilities', 'I', 'التزامات متداولة أخرى (تشمل ضريبة القيمة المضافة)', b.otherCL],
      ['CurrentLiabilities', 'I', 'إجمالي الالتزامات المتداولة', b.cl],
      ['Liabilities', 'I', 'إجمالي الالتزامات', b.liab],
      ['IssuedCapital', 'I', 'رأس المال', b.capital],
      ['RetainedEarnings', 'I', 'الأرباح المبقاة', b.re],
      ['Equity', 'I', 'إجمالي حقوق الملكية', b.equity],
      ['EquityAndLiabilities', 'I', 'إجمالي حقوق الملكية والالتزامات', b.le]
    ]
  };
}
function xbrlXml(from, to) {
  const s = S.settings, { facts } = xbrlFacts(from, to), id = esc(s.cr || s.vat || 'UNKNOWN');
  const ctx = (cid, period) => `  <xbrli:context id="${cid}">\n    <xbrli:entity><xbrli:identifier scheme="https://mc.gov.sa/cr">${id}</xbrli:identifier></xbrli:entity>\n    <xbrli:period>${period}</xbrli:period>\n  </xbrli:context>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- أُنشئ بواسطة محاسب الأزياء ${today()} | ${esc(s.name)} | القوائم المالية للفترة ${from} إلى ${to} -->
<xbrli:xbrl xmlns:xbrli="http://www.xbrl.org/2003/instance" xmlns:link="http://www.xbrl.org/2003/linkbase" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:iso4217="http://www.xbrl.org/2003/iso4217" xmlns:ifrs-full="${IFRS_NS}">
  <link:schemaRef xlink:type="simple" xlink:href="${IFRS_XSD}"/>
${ctx('D', `<xbrli:startDate>${from}</xbrli:startDate><xbrli:endDate>${to}</xbrli:endDate>`)}
${ctx('I', `<xbrli:instant>${to}</xbrli:instant>`)}
  <xbrli:unit id="SAR"><xbrli:measure>iso4217:SAR</xbrli:measure></xbrli:unit>
  <ifrs-full:NameOfReportingEntityOrOtherMeansOfIdentification contextRef="D">${esc(s.name)}</ifrs-full:NameOfReportingEntityOrOtherMeansOfIdentification>
  <ifrs-full:DomicileOfEntity contextRef="D">المملكة العربية السعودية</ifrs-full:DomicileOfEntity>
  <ifrs-full:DescriptionOfPresentationCurrency contextRef="D">SAR</ifrs-full:DescriptionOfPresentationCurrency>
  <ifrs-full:DescriptionOfNatureOfEntitysOperationsAndPrincipalActivities contextRef="D">بيع الملابس والأزياء بالتجزئة</ifrs-full:DescriptionOfNatureOfEntitysOperationsAndPrincipalActivities>
${facts.map(([el, c, , v]) => `  <ifrs-full:${el} contextRef="${c}" unitRef="SAR" decimals="2">${r2(v).toFixed(2)}</ifrs-full:${el}>`).join('\n')}
</xbrli:xbrl>
`;
}
V.xbrl = () => {
  const p = period('xbrl'), { facts, b } = xbrlFacts(p.from, p.to), s = S.settings;
  const miss = [!s.name && 'اسم الشركة', !s.cr && 'رقم السجل التجاري'].filter(Boolean);
  return `<h1>تصدير القوائم المالية بصيغة XBRL</h1><p class="sub">ملف XBRL (لغة تقارير الأعمال الموسعة) مبني على تصنيف المعايير الدولية IFRS، وهو الأساس الذي تعتمده منصة «قوائم» في وزارة التجارة</p>
  ${miss.length ? `<div class="note warn" style="margin-bottom:14px">أكمل من <a href="#settings">الإعدادات</a>: ${miss.join('، ')}</div>` : ''}
  ${periodPicker('xbrl', p.from, p.to)}
  <div class="row" style="margin-bottom:12px"><button class="btn p big" data-act="xbrl-dl">⬇️ تنزيل ملف XBRL</button><button class="btn" data-act="xbrl-csv">⬇️ جدول الربط (Excel)</button><span class="note ${b.ok ? 'ok' : 'bad'}">${b.ok ? '✅ القوائم متوازنة وجاهزة' : '⚠️ الميزانية غير متوازنة'}</span></div>
  <div class="grid g2"><div class="tbl"><table id="xbrl-tbl"><tr><th>البند</th><th>عنصر IFRS في XBRL</th><th>السياق</th><th class="num">القيمة</th></tr>
  ${facts.map(([el, c, l, v]) => `<tr><td>${l}</td><td dir="ltr" style="text-align:left;font-size:12px">ifrs-full:${el}</td><td>${c === 'D' ? 'فترة' : 'لحظة'}</td><td class="num">${fmt(v)}</td></tr>`).join('')}</table></div>
  <div><div class="card"><h2>معاينة الملف</h2><pre class="xml">${esc(xbrlXml(p.from, p.to))}</pre></div>
  <div class="note"><b>ملاحظات مهمة:</b><ul style="margin:6px 0 0;padding-right:18px">
  <li>الملف يحتوي القوائم الأساسية (الدخل والمركز المالي) بعناصر تصنيف IFRS الكامل وبالريال السعودي.</li>
  <li>منصة «قوائم» تطلب أيضاً الإيضاحات وقائمة التدفقات النقدية والتغيرات في حقوق الملكية، وتقرير المراجع للشركات الملزمة بالمراجعة. استخدم هذا الملف وجدول الربط لتعبئة النموذج بسرعة.</li>
  <li>الشركات المصنّفة «منشآت صغيرة ومتوسطة» قد تُطالب بتصنيف IFRS للمنشآت الصغيرة والمتوسطة، والأرقام نفسها تُنقل إليه.</li></ul></div></div></div>`;
};

/* --- القيود ودليل الحسابات --- */
V.journal = () => {
  const m = model(), t = tab.journal || 'coa', b = rawBalances(null, today());
  const body = t === 'coa' ? `<div class="row" style="margin-bottom:10px"><span class="sp"></span><button class="btn" data-act="new-account">+ حساب جديد</button></div>
    <div class="tbl"><table><tr><th>الرمز</th><th>الحساب</th><th>النوع</th><th>التصنيف في القوائم</th><th class="num">الرصيد</th></tr>
    ${S.accounts.map(a => `<tr><td>${a.code}</td><td>${esc(a.name)}</td><td>${{ A: 'أصول', L: 'التزامات', E: 'حقوق ملكية', R: 'إيرادات', X: 'مصروفات' }[a.type]}</td><td><span class="pill">${GROUPS[a.grp]}</span></td><td class="num">${fmt(natural(a, b[a.code] || 0))}</td></tr>`).join('')}</table></div>`
    : `<div class="row" style="margin-bottom:10px"><span class="muted">جميع القيود تُنشأ تلقائياً من العمليات. القيد اليدوي للمحاسب (إهلاك، تسويات، زكاة...)</span><span class="sp"></span><button class="btn p" data-act="new-journal">+ قيد يدوي</button></div>
    <div class="tbl"><table><tr><th>التاريخ</th><th>البيان</th><th>الحساب</th><th class="num">مدين</th><th class="num">دائن</th><th></th></tr>
    ${[...m.entries].reverse().slice(0, 200).map(e => e.lines.map((l, i) => `<tr${i === 0 ? ' style="border-top:2px solid var(--line)"' : ''}><td>${i === 0 ? dd(e.date) : ''}</td><td>${i === 0 ? esc(e.memo) : ''}</td><td>${l.dr ? '' : '&nbsp;&nbsp;&nbsp;&nbsp;'}${esc(accName(l.acc))}</td><td class="num">${l.dr ? fmt(l.dr) : ''}</td><td class="num">${l.cr ? fmt(l.cr) : ''}</td><td>${i === 0 && e.doc && S.docs.find(d => d.id === e.doc)?.kind === 'journal' ? `<button class="btn s d" data-act="del" data-id="${e.doc}">حذف</button>` : ''}</td></tr>`).join('')).join('') || '<tr><td colspan="6" class="empty">لا قيود</td></tr>'}</table></div>`;
  return `<h1>القيود ودليل الحسابات</h1><p class="sub">للمحاسب أو المراجع: كل عملية في البرنامج تُترجم إلى قيد مزدوج متوازن</p>
  <div class="tabs"><a class="${t === 'coa' ? 'on' : ''}" data-act="tab" data-t="journal" data-v="coa">دليل الحسابات</a><a class="${t === 'je' ? 'on' : ''}" data-act="tab" data-t="journal" data-v="je">دفتر اليومية</a></div>${body}`;
};
function journalDialog() {
  draft = { lines: [{ acc: '', dr: '', cr: '' }, { acc: '', dr: '', cr: '' }] };
  modal('قيد يدوي', `<div class="grid g2">${field('j-date', 'التاريخ', today(), 'date')}${field('j-note', 'البيان', '', 'text', 'placeholder="مثال: إهلاك الأثاث لسنة ' + new Date().getFullYear() + '"')}</div>
  <div class="tbl"><table><thead><tr><th>الحساب</th><th>مدين</th><th>دائن</th><th></th></tr></thead><tbody id="j-lines"></tbody></table></div>
  <div class="row" style="margin-top:8px"><button class="btn s" data-act="j-add">+ سطر</button><span class="sp"></span><span id="j-tot"></span></div>`, {
    wide: true, saveLabel: 'حفظ القيد', onSave: () => {
      const lines = draft.lines.filter(l => l.acc && (num(l.dr) || num(l.cr))).map(l => ({ acc: l.acc, dr: r2(num(l.dr)), cr: r2(num(l.cr)) }));
      const d = r2(lines.reduce((s, l) => s + l.dr, 0)), c = r2(lines.reduce((s, l) => s + l.cr, 0));
      if (lines.length < 2) return toast('القيد يحتاج سطرين على الأقل', 1);
      if (d !== c || !d) return toast('القيد غير متوازن: المدين يجب أن يساوي الدائن', 1);
      S.docs.push({ id: uid(), ts: Date.now(), kind: 'journal', no: nextNo('journal'), date: val('j-date') || today(), note: val('j-note'), lines });
      save(); closeModal(); render(); toast('تم حفظ القيد');
    }
  });
  jRender();
}
function jRender() {
  $('#j-lines').innerHTML = draft.lines.map((l, i) => `<tr><td><select data-ch="jl" data-i="${i}" data-f="acc">${opt('', '— اختر —', l.acc)}${S.accounts.map(a => opt(a.code, a.code + ' - ' + a.name, l.acc)).join('')}</select></td>
  <td><input type="number" min="0" step="0.01" value="${esc(l.dr)}" data-in="jl" data-i="${i}" data-f="dr" style="width:120px"></td><td><input type="number" min="0" step="0.01" value="${esc(l.cr)}" data-in="jl" data-i="${i}" data-f="cr" style="width:120px"></td>
  <td><button class="btn ghost s d" data-act="j-rm" data-i="${i}">✕</button></td></tr>`).join('');
  jTotals();
}
function jTotals() {
  const d = r2(draft.lines.reduce((s, l) => s + num(l.dr), 0)), c = r2(draft.lines.reduce((s, l) => s + num(l.cr), 0));
  $('#j-tot').innerHTML = `مدين ${money(d)} · دائن ${money(c)} ${d === c && d ? '<span class="pill ok">متوازن</span>' : '<span class="pill bad">غير متوازن</span>'}`;
}
function accountDialog() {
  const kinds = [['X|dist', 'مصروف بيع وتوزيع', '61'], ['X|admin', 'مصروف إداري', '62'], ['R|othinc', 'إيراد آخر', '42'], ['A|prepaid', 'أصل متداول آخر', '14'], ['A|ppe', 'أصل ثابت', '15'], ['L|ocl', 'التزام متداول', '23'], ['A|cash', 'حساب بنكي / نقدي', '11']];
  modal('حساب جديد', `${field('a-name', 'اسم الحساب', '')}<div class="f"><label>النوع</label><select id="a-kind">${kinds.map(k => opt(k[0] + '|' + k[2], k[1])).join('')}</select></div>`, {
    onSave: () => {
      const name = val('a-name'); if (!name) return toast('اكتب اسم الحساب', 1);
      const [type, grp, pre] = val('a-kind').split('|');
      let n = 1; while (acc(pre + String(n).padStart(2, '0'))) n++;
      S.accounts.push({ code: pre + String(n).padStart(2, '0'), name, type, grp });
      S.accounts.sort((a, b) => a.code.localeCompare(b.code)); save(); closeModal(); render(); toast('تمت الإضافة');
    }
  });
}

/* --- الإعدادات --- */
V.settings = () => {
  const s = S.settings;
  return `<h1>الإعدادات</h1><p class="sub">بيانات الشركة تظهر في الفواتير وملف XBRL</p>
  <div class="grid g2"><div class="card"><h2>بيانات الشركة</h2>
    ${field('s-name', 'اسم الشركة / المتجر', s.name)}<div class="grid g2">${field('s-cr', 'رقم السجل التجاري', s.cr)}${field('s-vat', 'الرقم الضريبي (15 رقماً)', s.vat)}</div>
    ${field('s-address', 'العنوان', s.address)}${field('s-phone', 'الجوال', s.phone, 'tel')}${field('s-footer', 'رسالة أسفل الفاتورة', s.footer)}</div>
  <div class="card"><h2>الإعدادات المحاسبية</h2>
    ${field('s-start', 'تاريخ بداية السنة المالية / بدء استخدام البرنامج', s.startDate, 'date')}
    <div class="grid g2">${field('s-rate', 'نسبة ضريبة القيمة المضافة %', s.vatRate, 'number', 'min="0" step="0.5"')}${field('s-low', 'تنبيه نفاد المخزون عند كمية', s.lowStock, 'number', 'min="0"')}</div>
    <label class="chk f"><input type="checkbox" id="s-incl" ${s.inclusive ? 'checked' : ''}> أسعار البيع في المحل شاملة للضريبة</label>
    <button class="btn p" data-act="save-settings">حفظ الإعدادات</button></div></div>
  <div class="card"><h2>النسخ الاحتياطي</h2><p class="muted">بياناتك محفوظة على هذا الجهاز فقط. نزّل نسخة احتياطية بانتظام (أسبوعياً على الأقل) واحفظها في مكان آمن.</p>
    <div class="row"><button class="btn p" data-act="backup">⬇️ تنزيل نسخة احتياطية</button><label class="btn" style="margin:0;color:inherit;font-size:inherit">⬆️ استرجاع نسخة<input type="file" accept=".json,application/json" data-ch="restore" hidden></label>
    <span class="sp"></span><button class="btn" data-act="demo">تحميل بيانات تجريبية</button><button class="btn d" data-act="wipe">مسح كل البيانات</button></div></div>`;
};

/* ---------- بيانات تجريبية ---------- */
function loadDemo() {
  if (S.docs.length) return ask('سيتم استبدال بياناتك الحالية ببيانات تجريبية. متأكد؟', demoData, 'استبدال');
  demoData();
}
function demoData() {
  S = defaults();
  const y = new Date().getFullYear(), t = today();
  Object.assign(S.settings, { name: 'دار لمسة للأزياء', cr: '1010123456', vat: '310123456700003', address: 'الرياض، حي النخيل', phone: '0500000000', startDate: [y + '-01-01', addDays(t, -80)].sort()[0] });
  const P = (name, category, size, color, price, sku) => { const p = { id: uid(), name, category, size, color, price, sku, openQty: 0, openCost: 0 }; S.products.push(p); return p.id; };
  const items = [
    [P('عباية كريب سادة', 'عبايات', '54', 'أسود', 349, 'AB-101'), 140], [P('عباية مطرزة', 'عبايات', '56', 'أسود', 589, 'AB-102'), 230],
    [P('فستان سهرة', 'نسائي', 'M', 'عنابي', 799, 'DR-201'), 310], [P('بلوزة قطن', 'نسائي', 'L', 'أبيض', 149, 'BL-301'), 52],
    [P('ثوب رجالي صيفي', 'رجالي', '56', 'أبيض', 229, 'TH-401'), 85], [P('شماغ فاخر', 'رجالي', '', 'أحمر', 179, 'SH-402'), 60],
    [P('قميص رجالي', 'رجالي', 'XL', 'أزرق', 189, 'SR-403'), 68], [P('فستان أطفال', 'أطفال', '6 سنوات', 'وردي', 159, 'KD-501'), 55],
    [P('حذاء نسائي كعب', 'أحذية', '38', 'بيج', 259, 'SH-601'), 95], [P('حقيبة يد جلد', 'حقائب', '', 'بني', 449, 'BG-701'), 170]
  ];
  let ts = 1; const D = d => { d.id = uid(); d.ts = ts++; d.no = nextNo(d.kind); S.docs.push(d); return d; };
  const date = n => { const d = addDays(t, -n); return d < S.settings.startDate ? S.settings.startDate : d; };
  S.parties.push({ id: 'sup1', kind: 'supplier', name: 'مؤسسة الخياطة الراقية', phone: '0550000001', vat: '300000000000003' }, { id: 'sup2', kind: 'supplier', name: 'شركة الجلود الحديثة', phone: '0550000002', vat: '' }, { id: 'cus1', kind: 'customer', name: 'مشغل أنوار للتجميل', phone: '0560000003', vat: '' });
  D({ kind: 'capital', date: date(75), amount: 150000, pay: 'bank' });
  D({ kind: 'expense', date: date(74), acc: '1501', amount: 34500, hasVat: true, pay: 'bank', note: 'ديكور ورفوف وإضاءة المحل', rate: 15 });
  D({ kind: 'purchase', date: date(72), pay: 'credit', partyId: 'sup1', ref: 'A-5531', vatable: true, rate: 15, lines: items.slice(0, 8).map(([pid, c]) => ({ pid, qty: 30, cost: c })) });
  D({ kind: 'purchase', date: date(71), pay: 'bank', partyId: 'sup2', ref: '', vatable: false, rate: 15, lines: items.slice(8).map(([pid, c]) => ({ pid, qty: 20, cost: c })) });
  for (let m = 2; m >= 0; m--) {
    D({ kind: 'expense', date: date(m * 30 + 1), acc: '6102', amount: 8000, hasVat: false, pay: 'bank', note: 'إيجار المحل', rate: 15 });
    D({ kind: 'expense', date: date(m * 30), acc: '6101', amount: 9500, hasVat: false, pay: 'bank', note: 'رواتب الموظفات', rate: 15 });
    D({ kind: 'expense', date: date(m * 30 + 3), acc: '6201', amount: 920, hasVat: true, pay: 'bank', note: 'فاتورة الكهرباء', rate: 15 });
    D({ kind: 'expense', date: date(m * 30 + 5), acc: '6103', amount: 2300, hasVat: true, pay: 'card', note: 'إعلانات سناب شات', rate: 15 });
  }
  D({ kind: 'purchase', date: date(35), pay: 'credit', partyId: 'sup1', ref: 'A-5702', vatable: true, rate: 15, lines: items.map(([pid, c]) => ({ pid, qty: 30, cost: c })) });
  D({ kind: 'payment', date: date(40), partyId: 'sup1', amount: 30000, pay: 'bank' });
  D({ kind: 'payment', date: date(15), partyId: 'sup1', amount: 40000, pay: 'bank' });
  const pays = ['cash', 'card', 'card', 'card', 'bank'];
  let seed = 7; const rnd = n => { seed = (seed * 9301 + 49297) % 233280; return Math.floor(seed / 233280 * n); };
  for (let n = 68; n >= 0; n--) {
    const k = 3 + rnd(4);
    for (let j = 0; j < k; j++) {
      const lines = []; const c = 1 + rnd(2);
      for (let x = 0; x < c; x++) { const [pid] = items[rnd(items.length)]; if (!lines.some(l => l.pid === pid)) lines.push({ pid, qty: 1, price: prod(pid).price, disc: rnd(5) === 0 ? 10 : 0 }); }
      D({ kind: 'sale', date: date(n), pay: pays[rnd(pays.length)], partyId: null, rate: 15, inclusive: true, lines });
    }
  }
  const cs = D({ kind: 'sale', date: date(20), pay: 'credit', partyId: 'cus1', rate: 15, inclusive: true, lines: [{ pid: items[0][0], qty: 3, price: 349, disc: 5 }] });
  D({ kind: 'receipt', date: date(10), partyId: 'cus1', amount: 500, pay: 'bank' });
  D({ kind: 'return', date: date(18), refId: cs.id, pay: 'credit', partyId: 'cus1', rate: 15, inclusive: true, lines: [{ idx: 0, pid: items[0][0], qty: 1, price: 349, disc: 5 }] });
  D({ kind: 'transfer', date: date(30), amount: 5000, from: '1101', to: '1102' });
  S.docs.forEach(d => { if (d.date > t) d.date = t; });
  save(); cart = null; Object.keys(periods).forEach(k => delete periods[k]); go('home'); toast('تم تحميل البيانات التجريبية');
}

/* ---------- التحكم بالأحداث ---------- */
const ACT = {
  go: el => go(el.dataset.r),
  tab: el => { tab[el.dataset.t] = el.dataset.v; render(); },
  mclose: closeModal,
  msave: () => modalSave && modalSave(),
  demo: loadDemo,
  add: el => addToCart(el.dataset.id),
  rm: el => { cart.lines.splice(+el.dataset.i, 1); $('#cart').innerHTML = cartHtml(); },
  pay: el => { cart.pay = el.dataset.p; $('#cart').innerHTML = cartHtml(); },
  poscat: el => { cart.cat = el.dataset.c; render(); },
  clearcart: () => { cart = newCart(); render(); },
  checkout,
  inv: el => showInvoice(el.dataset.id),
  'print-inv': el => printHtml(invoiceHtml(S.docs.find(d => d.id === el.dataset.id))),
  'print-modal': () => printHtml($('#mb').innerHTML),
  ret: el => returnDialog(el.dataset.id),
  del: el => deleteDoc(el.dataset.id),
  'new-purchase': purchaseDialog,
  'view-purchase': el => viewPurchase(el.dataset.id),
  'pu-add': () => { draft.lines.push({ pid: '', qty: 1, cost: 0 }); puRender(); },
  'pu-rm': el => { draft.lines.splice(+el.dataset.i, 1); if (!draft.lines.length) draft.lines.push({ pid: '', qty: 1, cost: 0 }); puRender(); },
  'quick-product': () => quickNested(restore => productDialog(null, null, pid => { restore(); const l = draft.lines.find(x => !x.pid); if (l) l.pid = pid; else draft.lines.push({ pid, qty: 1, cost: 0 }); puRender(); })),
  'quick-party': el => quickNested(restore => partyDialog(el.dataset.k, null, pid => { restore(); $('#pu-party').innerHTML = partyOptions('supplier', pid); })),
  'new-expense': expenseDialog,
  'edit-product': el => productDialog(el.dataset.id),
  'copy-product': el => productDialog(null, el.dataset.id),
  'del-product': el => ask('حذف الصنف؟', () => { S.products = S.products.filter(p => p.id !== el.dataset.id); save(); closeModal(); render(); }, 'حذف'),
  'export-products': () => { download('الأصناف.csv', tableToCsv($('#prod-tbl')), 'text/csv'); },
  'edit-party': el => partyDialog(el.dataset.k, el.dataset.id),
  'pay-party': el => partyPayDialog(el.dataset.id),
  stmt: el => statementDialog(el.dataset.id),
  capital: capitalDialog,
  transfer: el => transferDialog(el.dataset.f, el.dataset.t),
  qp: el => {
    const t = today(), k = el.dataset.k, p = period(k);
    if (el.dataset.p === 'month') { p.from = monthStart(t); p.to = t; }
    if (el.dataset.p === 'last') { const e = addDays(monthStart(t), -1); p.from = monthStart(e); p.to = e; }
    if (el.dataset.p === 'quarter') { const m = +t.slice(5, 7), qm = String(m - (m - 1) % 3).padStart(2, '0'); p.from = t.slice(0, 5) + qm + '-01'; p.to = t; }
    if (el.dataset.p === 'year') { p.from = fyStart(); p.to = t; }
    render();
  },
  'rep-csv': () => { const t = $$('#report table'); download((REPORTS.find(r => r[0] === (tab.reports || 'is'))[1]) + '.csv', csv(t.flatMap(tb => $$('tr', tb).map(tr => $$('th,td', tr).map(td => td.innerText.replace(/\s+/g, ' ').trim())))), 'text/csv'); },
  'rep-print': () => printHtml(`<div class="doc-print">${$('#report').innerHTML.replace(/<select[\s\S]*?<\/select>/g, '')}</div>`),
  vatpay: () => {
    const bs = balanceSheet(today()), net = r2(bs.vatLiab - bs.vatAsset);
    if (!net) return toast('لا يوجد رصيد ضريبة لتسويته', 1);
    const date = val('vp-date') || today();
    ask(`تسجيل ${net > 0 ? 'سداد' : 'استرداد'} ضريبة بمبلغ ${fmt(Math.abs(net))} ر.س من البنك؟`, () => { S.docs.push({ id: uid(), ts: Date.now(), kind: 'vatpay', no: nextNo('vatpay'), date }); save(); render(); toast('تم تسجيل السداد'); });
  },
  'xbrl-dl': () => { const p = period('xbrl'); download(`XBRL_${S.settings.cr || 'company'}_${p.to}.xbrl`, xbrlXml(p.from, p.to), 'application/xml'); toast('تم تنزيل ملف XBRL'); },
  'xbrl-csv': () => download('XBRL-mapping.csv', tableToCsv($('#xbrl-tbl')), 'text/csv'),
  'new-journal': journalDialog,
  'j-add': () => { draft.lines.push({ acc: '', dr: '', cr: '' }); jRender(); },
  'j-rm': el => { draft.lines.splice(+el.dataset.i, 1); jRender(); },
  'new-account': accountDialog,
  'save-settings': () => {
    const vat = val('s-vat'); if (vat && !/^3\d{13}3$/.test(vat)) toast('تنبيه: الرقم الضريبي السعودي عادة 15 رقماً يبدأ وينتهي بـ 3', 1);
    Object.assign(S.settings, { name: val('s-name'), cr: val('s-cr'), vat, address: val('s-address'), phone: val('s-phone'), footer: val('s-footer'), startDate: val('s-start') || S.settings.startDate, vatRate: num(val('s-rate')), lowStock: num(val('s-low')), inclusive: val('s-incl') });
    save(); render(); toast('تم حفظ الإعدادات');
  },
  backup: () => download(`نسخة-احتياطية-${today()}.json`, JSON.stringify(S, null, 1), 'application/json'),
  wipe: () => ask('سيتم حذف كل البيانات نهائياً ولا يمكن التراجع. هل نزّلت نسخة احتياطية؟', () => { S = defaults(); save(); cart = null; go('home'); toast('تم مسح البيانات'); }, 'نعم، امسح كل شيء'),
  'ask-yes': () => { const f = askYes; askYes = null; $('#ask').innerHTML = ''; if (f) f(); },
  'ask-no': () => { askYes = null; $('#ask').innerHTML = ''; },
};
/* فتح نافذة فرعية (صنف/مورد جديد) ثم العودة لنافذة الشراء دون فقدان المدخلات */
function quickNested(open) {
  const saved = { html: $('#modal').innerHTML, save: modalSave, draft, vals: $$('#modal input, #modal select').map(e => e.type === 'checkbox' ? e.checked : e.value) };
  const restore = () => {
    ACT.mclose = closeModal;
    $('#modal').innerHTML = saved.html; modalSave = saved.save; draft = saved.draft;
    $$('#modal input, #modal select').forEach((e, i) => { if (i < saved.vals.length) { if (e.type === 'checkbox') e.checked = saved.vals[i]; else e.value = saved.vals[i]; } });
  };
  ACT.mclose = restore;
  open(restore);
}
const IN = {
  posq: el => { cart.q = el.value; const pos = el.selectionStart; render(); const n = $('#pos-q'); n.focus(); n.setSelectionRange(pos, pos); },
  cl: el => { cart.lines[+el.dataset.i][el.dataset.f] = el.value; const c = calcLines(cart.lines, S.settings.inclusive, num(S.settings.vatRate) / 100);
    const row = el.closest('tr'); row.querySelector('td.num').textContent = fmt(c.lines[+el.dataset.i].amt);
    const tot = $$('.totals b, .totals .g span:last-child', $('#cart')); tot[0].innerHTML = money(c.base); tot[1].innerHTML = money(c.vat); tot[2].innerHTML = money(c.total) + ' ر.س'; },
  salesq: el => { tab.salesq = el.value; const pos = el.selectionStart; render(); const n = $('[data-in=salesq]'); n.focus(); n.setSelectionRange(pos, pos); },
  prodq: el => { tab.prodq = el.value; const pos = el.selectionStart; render(); const n = $('[data-in=prodq]'); n.focus(); n.setSelectionRange(pos, pos); },
  pul: el => { draft.lines[+el.dataset.i][el.dataset.f] = el.value; puTotals(); },
  jl: el => { draft.lines[+el.dataset.i][el.dataset.f] = el.value; jTotals(); }
};
const CH = {
  period: el => { period(el.dataset.k)[el.id.endsWith('from') ? 'from' : 'to'] = el.value || today(); render(); },
  cartparty: el => { cart.partyId = el.value; },
  cartdate: el => { cart.date = el.value; },
  glacc: el => { tab.glacc = el.value; render(); },
  pul: el => { const l = draft.lines[+el.dataset.i]; l.pid = el.value; const s = model().st[el.value]; if (s && !num(l.cost)) l.cost = r2(s.avg); puRender(); },
  'pu-tot': () => puTotals(),
  jl: el => { draft.lines[+el.dataset.i].acc = el.value; },
  restore: el => {
    const f = el.files[0]; if (!f) return;
    f.text().then(t => { const d = JSON.parse(t); if (d.v !== 1 || !Array.isArray(d.docs)) throw new Error(); ask('استبدال البيانات الحالية بالنسخة الاحتياطية؟', () => { S = d; save(); go('home'); toast('تم الاسترجاع'); }, 'استرجاع'); el.value = ''; })
      .catch(() => toast('الملف غير صالح', 1));
  }
};
document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el) return; const f = ACT[el.dataset.act]; if (f) { if (el.tagName !== 'A' || !el.getAttribute('href')) e.preventDefault(); f(el, e); } });
document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && IN[el.dataset.in]) IN[el.dataset.in](el, e); });
document.addEventListener('change', e => { const el = e.target.closest('[data-ch]'); if (el && CH[el.dataset.ch]) CH[el.dataset.ch](el, e); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#ask').innerHTML) { ACT['ask-no'](); return; }
  if (e.key === 'Escape' && $('#modal').innerHTML) { ACT.mclose(); return; }
  if (e.key === 'Enter' && e.target.id === 'pos-q') {
    const q = e.target.value.trim(); const p = S.products.find(x => x.sku && x.sku.toLowerCase() === q.toLowerCase());
    const list = S.products.filter(x => (x.name + ' ' + x.sku).toLowerCase().includes(q.toLowerCase()));
    const hit = p || (list.length === 1 ? list[0] : null);
    if (hit) { cart.q = ''; render(); addToCart(hit.id); $('#pos-q').focus(); } else toast('لم يُعثر على صنف بهذا الرمز', 1);
  }
});
window.addEventListener('hashchange', () => { const r = location.hash.slice(1); if (r !== route && V[r]) { route = r; closeModal(); render(); } });

function render() {
  $('#nav').innerHTML = VIEWS.map(v => v === '-' ? '<div class="sep"></div>' : `<a href="#${v[0]}" class="${route === v[0] ? 'on' : ''}">${v[2]} ${v[1]}</a>`).join('');
  $('#main').innerHTML = V[route]();
}
route = V[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
render();
