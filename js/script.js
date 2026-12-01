/* ============================================================
   Invoice Studio — script.js
   Vanilla ES6. Centralized state, modular render, PDF gen,
   localStorage, undo/redo, drag-drop, toasts, modals,
   onboarding wizard, tab groups, 6 templates.
   ============================================================ */
(() => {
'use strict';

/* ============================================================
   0. CONSTANTS & UTILITIES
   ============================================================ */
const STORAGE_KEY = 'invoiceStudio.draft.v2';
const PREFS_KEY = 'invoiceStudio.prefs.v2';
const ONBOARDED_KEY = 'invoiceStudio.onboarded.v1';
const HISTORY_LIMIT = 60;

const CURRENCY_SYMBOLS = {
  USD: '$', EUR: '€', GBP: '£', JPY: '¥', INR: '₹', PKR: '₨',
  AED: 'AED ', CNY: '¥', AUD: 'A$', CAD: 'C$', CHF: 'CHF ', SGD: 'S$'
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const uid = () => 'i_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

/** Decimal-safe: convert to integer minor units (cents), operate, convert back. */
const toCents = (n) => Math.round((Number(n) || 0) * 100);
const fromCents = (c) => c / 100;
const money = (cents, currency = 'USD') => {
  const sym = CURRENCY_SYMBOLS[currency] || '';
  const val = fromCents(cents);
  if (currency === 'JPY') return sym + Math.round(val).toLocaleString();
  return sym + val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const clone = (o) => JSON.parse(JSON.stringify(o));
const safeText = (s) => (s == null ? '' : String(s));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const escapeAttr = (s) => String(s == null ? '' : s).replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Sanitize SVG — strip scripts, event handlers, external refs. */
function sanitizeSvg(svgStr) {
  try {
    const doc = new DOMParser().parseFromString(svgStr, 'image/svg+xml');
    if (doc.querySelector('parsererror')) return null;
    doc.querySelectorAll('script').forEach(n => n.remove());
    doc.querySelectorAll('*').forEach(el => {
      Array.from(el.attributes).forEach(attr => {
        if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
        if ((attr.name === 'href' || attr.name === 'xlink:href') && /^\s*javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
      });
    });
    const svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== 'svg') return null;
    return new XMLSerializer().serializeToString(svg);
  } catch (e) { return null; }
}

/* ============================================================
   1. DEFAULT STATE
   ============================================================ */
function defaultState() {
  const today = new Date();
  const due = new Date(today); due.setDate(due.getDate() + 14);
  const fmt = (d) => d.toISOString().slice(0, 10);
  const invNo = 'INV-' + String(Math.floor(Math.random() * 9000) + 1000);
  return {
    business: {
      name: 'Acme Studio LLC',
      email: 'hello@acme.com',
      phone: '+1 (555) 010-2024',
      website: 'https://acme.com',
      address: '221 Market Street, Suite 400\nSan Francisco, CA 94105',
      taxId: 'US-12-3456789'
    },
    customer: {
      name: 'Jordan Blake',
      company: 'Northwind Traders',
      email: 'jordan@northwind.com',
      phone: '+1 (555) 998-1100',
      billing: '120 Howard Street\nSan Francisco, CA 94105',
      shipping: 'Same as billing'
    },
    invoice: {
      number: invNo,
      date: fmt(today),
      dueDate: fmt(due),
      terms: 'Net 14',
      currency: 'USD',
      poNumber: 'PO-2031'
    },
    logo: {
      // Default sample logo so the invoice shows a live logo on first load.
      // This is a sanitized inline SVG data URL (Acme Studio logo) — safe because
      // it contains no scripts, event handlers, or external refs.
      dataUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 60" width="240" height="60">' +
        '<defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0D9488"/><stop offset="1" stop-color="#0f766e"/></linearGradient></defs>' +
        '<rect x="0" y="10" width="40" height="40" rx="10" fill="url(#lg)"/>' +
        '<g fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(8 18)">' +
        '<path d="M14 2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>' +
        '<polyline points="14 2 14 8 20 8"/>' +
        '<line x1="16" y1="13" x2="8" y2="13"/>' +
        '<line x1="16" y1="17" x2="8" y2="17"/>' +
        '</g>' +
        '<text x="50" y="32" font-family="DM Sans, Inter, sans-serif" font-size="20" font-weight="700" fill="#172B4D">Acme Studio</text>' +
        '<text x="50" y="48" font-family="Inter, sans-serif" font-size="10" font-weight="500" fill="#64748B" letter-spacing="2">DESIGN AGENCY</text>' +
        '</svg>'
      ),
      isSvg: true, visible: true,
      width: 200, height: 50,
      position: 'top-center', topSpacing: 0, bottomSpacing: 14
    },
    items: [
      { id: uid(), name: 'Brand Identity Design', description: 'Logo, color system, typography', qty: 1, price: 1800, discount: 0, tax: 0 },
      { id: uid(), name: 'Website UI Design', description: '12-page Figma design system', qty: 1, price: 2400, discount: 5, tax: 0 },
      { id: uid(), name: 'Design consultation', description: 'Hourly strategy sessions', qty: 6, price: 120, discount: 0, tax: 0 }
    ],
    columns: {
      name:    { visible: true,  label: 'Item' },
      description: { visible: true, label: 'Description' },
      qty:     { visible: true,  label: 'Qty' },
      price:   { visible: true,  label: 'Unit Price' },
      discount:{ visible: true,  label: 'Disc. %' },
      tax:     { visible: false, label: 'Tax %' },
      total:   { visible: true,  label: 'Total' }
    },
    extra: { shipping: 0, additional: 0, paid: 0 },
    customBlocks: [
      { id: uid(), type: 'notes', title: 'Notes', body: 'Thank you for your business. Please make payment within the terms specified above.' },
      { id: uid(), type: 'terms', title: 'Terms & Conditions', body: 'All services are billed in advance. Late payments may incur a 1.5% monthly fee. Disputes must be raised within 7 days of invoice date.' },
      { id: uid(), type: 'payment', title: 'Payment Details', bankName: 'First National Bank', accountName: 'Acme Studio LLC', accountNumber: '0123 4567 8901', routing: '021000021', swift: 'FNBAUS33' }
    ],
    signature: { enabled: true, image: '', signerName: 'Alex Morgan', signerTitle: 'Founder, Acme Studio' },
    customization: {
      template: 'modern',
      colors: {
        primary: '#172B4D', secondary: '#64748B', accent: '#0D9488',
        text: '#172033', background: '#FFFFFF',
        tableHeader: '#F1F5F9', border: '#E5EAF0'
      },
      typography: {
        fontFamily: 'Inter', headingFont: 'DM Sans',
        headingSize: 14, bodySize: 11, titleSize: 32,
        headingWeight: 700, lineHeight: 1.5, textAlign: 'left'
      },
      layout: {
        orientation: 'portrait', margin: 18,
        headerSpacing: 8, footerSpacing: 8, sectionSpacing: 8,
        tableRowHeight: 9, borderRadius: 8, borderThickness: 1
      },
      positioning: {
        logoPosition: 'top-center', titlePosition: 'left',
        businessAlign: 'left', customerAlign: 'right',
        metaAlign: 'right', totalsAlign: 'right'
      },
      visibility: {
        business: true, customer: true, metadata: true,
        table: true, subtotal: true, discount: true, tax: true,
        shipping: true, grand: true, payment: true,
        notes: true, terms: true, signature: true, footer: true
      }
    },
    sectionOrder: ['logo','header','parties','metadata','table','totals','custom_notes','custom_terms','custom_payment','signature','footer'],
    meta: { lastSaved: null, version: 2 }
  };
}

/* ============================================================
   2. STATE + HISTORY
   ============================================================ */
let state = defaultState();
let history = [];
let historyIndex = -1;
let isApplyingHistory = false;
let prefs = { lastTemplate: 'modern', zoom: 1, activeTab: 'basic', sidebarCollapsed: {}, onboarded: false };

function snapshot() {
  if (isApplyingHistory) return;
  history = history.slice(0, historyIndex + 1);
  history.push(clone(state));
  if (history.length > HISTORY_LIMIT) history.shift();
  historyIndex = history.length - 1;
  updateUndoRedoButtons();
}
function undo() {
  if (historyIndex <= 0) return;
  historyIndex--;
  isApplyingHistory = true;
  state = clone(history[historyIndex]);
  isApplyingHistory = false;
  renderAll(); rebindDataInputs(); renderPanels();
  updateUndoRedoButtons(); setSaving('saved');
}
function redo() {
  if (historyIndex >= history.length - 1) return;
  historyIndex++;
  isApplyingHistory = true;
  state = clone(history[historyIndex]);
  isApplyingHistory = false;
  renderAll(); rebindDataInputs(); renderPanels();
  updateUndoRedoButtons(); setSaving('saved');
}
function updateUndoRedoButtons() {
  $('#undoBtn').disabled = historyIndex <= 0;
  $('#redoBtn').disabled = historyIndex >= history.length - 1;
}

/* ============================================================
   3. CALCULATIONS
   ============================================================ */
function calcItemTotal(item) {
  const gross = toCents(item.qty) * toCents(item.price) / 100;
  const discAmt = Math.round(gross * (Number(item.discount) || 0) / 100);
  const afterDisc = gross - discAmt;
  const taxAmt = Math.round(afterDisc * (Number(item.tax) || 0) / 100);
  return { gross, discAmt, taxAmt, net: afterDisc + taxAmt };
}
function calcTotals() {
  let subtotal = 0, totalDiscount = 0, totalTax = 0;
  state.items.forEach(it => {
    const t = calcItemTotal(it);
    subtotal += t.gross; totalDiscount += t.discAmt; totalTax += t.taxAmt;
  });
  const shipping = toCents(state.extra.shipping);
  const additional = toCents(state.extra.additional);
  const grand = subtotal - totalDiscount + totalTax + shipping + additional;
  const paid = toCents(state.extra.paid);
  const balance = grand - paid;
  return { subtotal, totalDiscount, totalTax, shipping, additional, grand, paid, balance };
}

/* ============================================================
   4. RENDER: INVOICE PREVIEW
   ============================================================ */
const invoiceMount = $('#invoiceMount');

function applyCustomizationVars(docEl) {
  const c = state.customization;
  const css = docEl.style;
  css.setProperty('--inv-primary', c.colors.primary);
  css.setProperty('--inv-secondary', c.colors.secondary);
  css.setProperty('--inv-accent', c.colors.accent);
  css.setProperty('--inv-text', c.colors.text);
  css.setProperty('--inv-bg', c.colors.background);
  css.setProperty('--inv-table-header', c.colors.tableHeader);
  css.setProperty('--inv-border', c.colors.border);
  css.setProperty('--inv-heading-font', `"${c.typography.headingFont}"`);
  css.setProperty('--inv-title-size', c.typography.titleSize + 'pt');
  css.setProperty('--inv-heading-weight', c.typography.headingWeight);
  css.setProperty('--inv-padding', c.layout.margin + 'mm');
  css.setProperty('--inv-section-gap', c.layout.sectionSpacing + 'mm');
  css.setProperty('--inv-radius', c.layout.borderRadius + 'px');
  css.setProperty('--inv-border-thick', c.layout.borderThickness + 'px');
  docEl.dataset.template = c.template;
  docEl.style.fontFamily = `"${c.typography.fontFamily}", sans-serif`;
  docEl.style.fontSize = c.typography.bodySize + 'pt';
  docEl.style.lineHeight = c.typography.lineHeight;
  docEl.style.background = c.colors.background;
  docEl.style.color = c.colors.text;
  docEl.classList.toggle('landscape', c.layout.orientation === 'landscape');
}

function buildInvoiceNode() {
  const c = state.customization;
  const cur = state.invoice.currency;
  const totals = calcTotals();
  const doc = document.createElement('div');
  doc.className = 'invoice-doc';
  applyCustomizationVars(doc);
  const inner = document.createElement('div');
  inner.className = 'invoice-inner';
  inner.style.textAlign = c.typography.textAlign;
  state.sectionOrder.forEach(sec => {
    const node = buildSection(sec, cur, totals, c);
    if (node) inner.appendChild(node);
  });
  doc.appendChild(inner);
  return doc;
}

function buildSection(sec, cur, totals, c) {
  switch (sec) {
    case 'logo': return buildLogo(c);
    case 'header': return buildHeader(cur, c);
    case 'parties': return buildParties(c);
    case 'metadata': return buildMetadata(cur, c);
    case 'table': return state.customization.visibility.table ? buildTable(cur, c) : null;
    case 'totals': return buildTotals(cur, totals, c);
    case 'custom_notes': return buildCustomBlock('notes');
    case 'custom_terms': return buildCustomBlock('terms');
    case 'custom_payment': return buildCustomBlock('payment');
    case 'signature': return state.customization.visibility.signature ? buildSignature() : null;
    case 'footer': return buildFooter(c);
    default: return null;
  }
}

function buildLogo(c) {
  if (!state.logo.visible || !state.logo.dataUrl) return null;
  const wrap = document.createElement('div');
  wrap.className = 'inv-logo-wrap pos-' + state.logo.position;
  wrap.style.marginTop = state.logo.topSpacing + 'px';
  wrap.style.marginBottom = state.logo.bottomSpacing + 'px';
  const img = document.createElement('img');
  img.src = state.logo.dataUrl;
  img.style.width = state.logo.width + 'px';
  img.style.height = state.logo.height + 'px';
  img.alt = (state.business.name || 'Logo') + ' logo';
  wrap.appendChild(img);
  return wrap;
}

function buildHeader(cur, c) {
  const wrap = document.createElement('div');
  wrap.className = 'inv-header';
  wrap.style.flexDirection = c.positioning.titlePosition === 'right' ? 'row-reverse' : 'row';
  const titleBlock = document.createElement('div');
  titleBlock.className = 'inv-title-block';
  const title = document.createElement('h1');
  title.className = 'inv-title';
  title.textContent = 'INVOICE';
  titleBlock.appendChild(title);
  if (state.business.name) {
    const sub = document.createElement('div');
    sub.className = 'inv-title-meta';
    sub.textContent = state.business.name;
    titleBlock.appendChild(sub);
  }
  wrap.appendChild(titleBlock);
  return wrap;
}

function buildParties(c) {
  const v = state.customization.visibility;
  if (!v.business && !v.customer) return null;
  const wrap = document.createElement('div');
  wrap.className = 'inv-parties';
  if (v.business) {
    const biz = document.createElement('div');
    biz.className = 'inv-party';
    biz.style.textAlign = c.positioning.businessAlign;
    const lab = document.createElement('div'); lab.className = 'inv-party-label'; lab.textContent = 'From'; biz.appendChild(lab);
    if (state.business.name) { const n = document.createElement('div'); n.className = 'inv-party-name'; n.textContent = state.business.name; biz.appendChild(n); }
    const lines = [];
    if (state.business.address) lines.push(state.business.address);
    if (state.business.email) lines.push(state.business.email);
    if (state.business.phone) lines.push(state.business.phone);
    if (state.business.website) lines.push(state.business.website);
    if (state.business.taxId) lines.push('Tax ID: ' + state.business.taxId);
    if (lines.length) { const l = document.createElement('div'); l.className = 'inv-party-line'; l.textContent = lines.join('\n'); biz.appendChild(l); }
    wrap.appendChild(biz);
  }
  if (v.customer) {
    const cust = document.createElement('div');
    cust.className = 'inv-party';
    cust.style.textAlign = c.positioning.customerAlign;
    const lab = document.createElement('div'); lab.className = 'inv-party-label'; lab.textContent = 'Bill To'; cust.appendChild(lab);
    const namePart = state.customer.company || state.customer.name || '';
    if (namePart) { const n = document.createElement('div'); n.className = 'inv-party-name'; n.textContent = namePart; cust.appendChild(n); }
    const lines = [];
    if (state.customer.name && state.customer.company) lines.push(state.customer.name);
    if (state.customer.billing) lines.push(state.customer.billing);
    if (state.customer.email) lines.push(state.customer.email);
    if (state.customer.phone) lines.push(state.customer.phone);
    if (state.customer.shipping && state.customer.shipping.trim() && state.customer.shipping.toLowerCase() !== (state.customer.billing || '').toLowerCase()) {
      lines.push('Ship to: ' + state.customer.shipping);
    }
    if (lines.length) { const l = document.createElement('div'); l.className = 'inv-party-line'; l.textContent = lines.join('\n'); cust.appendChild(l); }
    wrap.appendChild(cust);
  }
  return wrap;
}

function buildMetadata(cur, c) {
  if (!state.customization.visibility.metadata) return null;
  const wrap = document.createElement('div');
  wrap.className = 'inv-meta-block';
  wrap.style.textAlign = c.positioning.metaAlign;
  const rows = [
    ['Invoice #', state.invoice.number],
    ['Date', formatDate(state.invoice.date)],
    ['Due Date', formatDate(state.invoice.dueDate)],
    ['Terms', state.invoice.terms],
    state.invoice.poNumber ? ['P.O. Number', state.invoice.poNumber] : null
  ].filter(Boolean);
  rows.forEach(([k, v]) => {
    if (!v) return;
    const r = document.createElement('div'); r.className = 'inv-meta-row';
    const kEl = document.createElement('span'); kEl.textContent = k + ':';
    const vEl = document.createElement('b'); vEl.textContent = v;
    r.appendChild(kEl); r.appendChild(vEl);
    wrap.appendChild(r);
  });
  return wrap;
}

function formatDate(d) {
  if (!d) return '';
  try {
    const dt = new Date(d + 'T00:00:00');
    return dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch { return d; }
}

function buildTable(cur, c) {
  const wrap = document.createElement('div');
  wrap.className = 'inv-table-wrap';
  if (!state.items.length) {
    const empty = document.createElement('div');
    empty.className = 'inv-empty-items';
    empty.textContent = 'No items yet. Add products or services in the editor.';
    wrap.appendChild(empty);
    return wrap;
  }
  const table = document.createElement('table');
  table.className = 'inv-table';
  const thead = document.createElement('thead');
  const htr = document.createElement('tr');
  const cols = ['name','description','qty','price','discount','tax','total'];
  cols.forEach(key => {
    if (!state.columns[key].visible) return;
    const th = document.createElement('th');
    th.textContent = state.columns[key].label;
    if (['qty','price','discount','tax','total'].includes(key)) th.classList.add('col-num');
    if (key === 'name') th.classList.add('col-name');
    htr.appendChild(th);
  });
  thead.appendChild(htr);
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  state.items.forEach(item => {
    const tr = document.createElement('tr');
    tr.style.height = c.layout.tableRowHeight + 'mm';
    const t = calcItemTotal(item);
    cols.forEach(key => {
      if (!state.columns[key].visible) return;
      const td = document.createElement('td');
      if (key === 'name') { td.classList.add('col-name'); td.textContent = safeText(item.name); }
      else if (key === 'description') { td.classList.add('col-desc'); td.textContent = safeText(item.description); }
      else if (key === 'qty') { td.classList.add('col-num'); td.textContent = safeText(item.qty); }
      else if (key === 'price') { td.classList.add('col-num'); td.textContent = money(toCents(item.price), cur); }
      else if (key === 'discount') { td.classList.add('col-num'); td.textContent = (Number(item.discount) || 0) + '%'; }
      else if (key === 'tax') { td.classList.add('col-num'); td.textContent = (Number(item.tax) || 0) + '%'; }
      else if (key === 'total') { td.classList.add('col-num'); td.textContent = money(t.net, cur); }
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);
  return wrap;
}

function buildTotals(cur, totals, c) {
  const v = state.customization.visibility;
  if (!v.subtotal && !v.grand) return null;
  const wrap = document.createElement('div');
  wrap.className = 'inv-totals-wrap';
  wrap.style.justifyContent = c.positioning.totalsAlign === 'left' ? 'flex-start' : 'flex-end';
  const box = document.createElement('div');
  box.className = 'inv-totals';
  if (v.subtotal) addTotalRow(box, 'Subtotal', money(totals.subtotal, cur));
  if (v.discount && totals.totalDiscount) addTotalRow(box, 'Total Discount', '− ' + money(totals.totalDiscount, cur));
  if (v.tax && totals.totalTax) addTotalRow(box, 'Tax', money(totals.totalTax, cur));
  if (v.shipping && totals.shipping) addTotalRow(box, 'Shipping', money(totals.shipping, cur));
  if (totals.additional) addTotalRow(box, 'Additional', money(totals.additional, cur));
  if (v.grand) addTotalRow(box, 'Grand Total', money(totals.grand, cur), 'grand');
  if (totals.paid) addTotalRow(box, 'Amount Paid', '− ' + money(totals.paid, cur));
  if (totals.balance !== totals.grand) addTotalRow(box, 'Balance Due', money(totals.balance, cur), 'balance');
  wrap.appendChild(box);
  return wrap;
}
function addTotalRow(parent, label, value, cls = '') {
  const r = document.createElement('div');
  r.className = 'tr' + (cls ? ' ' + cls : '');
  const l = document.createElement('span'); l.textContent = label;
  const v = document.createElement('b'); v.textContent = value;
  r.appendChild(l); r.appendChild(v);
  parent.appendChild(r);
}

function buildCustomBlock(type) {
  const v = state.customization.visibility;
  const block = state.customBlocks.find(b => b.type === type);
  if (!block) return null;
  if (type === 'notes' && !v.notes) return null;
  if (type === 'terms' && !v.terms) return null;
  if (type === 'payment' && !v.payment) return null;
  const wrap = document.createElement('div');
  wrap.className = 'inv-' + type;
  const title = document.createElement('div');
  title.className = 'inv-block-title';
  title.textContent = block.title || type;
  wrap.appendChild(title);
  if (type === 'payment') {
    const grid = document.createElement('div');
    grid.className = 'inv-payment-grid';
    const fields = [
      ['Bank Name', block.bankName],
      ['Account Name', block.accountName],
      ['Account Number', block.accountNumber],
      ['Routing / Sort Code', block.routing],
      ['SWIFT / IBAN', block.swift]
    ];
    fields.forEach(([k, val]) => {
      if (!val) return;
      const lab = document.createElement('div'); lab.className = 'pg-label'; lab.textContent = k;
      const v = document.createElement('div'); v.className = 'pg-val'; v.textContent = val;
      grid.appendChild(lab); grid.appendChild(v);
    });
    if (!grid.children.length) return null;
    wrap.appendChild(grid);
  } else {
    if (!block.body) return null;
    const body = document.createElement('div');
    body.className = 'inv-' + type + '-body';
    body.textContent = block.body;
    wrap.appendChild(body);
  }
  return wrap;
}

function buildSignature() {
  if (!state.signature.enabled) return null;
  const wrap = document.createElement('div');
  wrap.className = 'inv-signature';
  const box = document.createElement('div');
  box.className = 'inv-sig-box';
  if (state.signature.image) {
    const img = document.createElement('img');
    img.className = 'inv-sig-img';
    img.src = state.signature.image;
    img.alt = 'Signature';
    box.appendChild(img);
  }
  const line = document.createElement('div');
  line.className = 'inv-sig-line';
  line.textContent = (state.signature.signerName || '') + (state.signature.signerTitle ? '  ·  ' + state.signature.signerTitle : '');
  box.appendChild(line);
  wrap.appendChild(box);
  return wrap;
}

function buildFooter(c) {
  if (!state.customization.visibility.footer) return null;
  const wrap = document.createElement('div');
  wrap.className = 'inv-footer';
  const parts = [];
  if (state.business.name) parts.push(state.business.name);
  if (state.business.email) parts.push(state.business.email);
  if (state.business.website) parts.push(state.business.website);
  if (state.invoice.number) parts.push('Invoice ' + state.invoice.number);
  wrap.textContent = parts.join('  ·  ');
  return wrap;
}

/* ============================================================
   5. RENDER: SIDEBAR
   ============================================================ */
function renderItemsList() {
  const list = $('#itemsList');
  list.innerHTML = '';
  state.items.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'item-row';
    row.dataset.id = item.id;
    const t = calcItemTotal(item);
    const cur = state.invoice.currency;
    row.innerHTML = `
      <div class="item-head">
        <span class="item-handle" title="Drag to reorder"><i data-lucide="grip-vertical" class="w-4 h-4"></i></span>
        <label class="fld"><span>Item name</span><input type="text" data-item-key="name" value="${escapeAttr(item.name)}" placeholder="e.g. Website Development" /></label>
        <button class="item-remove" title="Remove item" aria-label="Remove"><i data-lucide="x" class="w-4 h-4"></i></button>
      </div>
      <label class="fld"><span>Description</span><input type="text" data-item-key="description" value="${escapeAttr(item.description)}" placeholder="Optional details about this item" /></label>
      <div class="item-grid">
        <label class="fld"><span>Qty</span><input type="number" min="0" step="any" data-item-key="qty" value="${escapeAttr(item.qty)}" placeholder="1" /></label>
        <label class="fld"><span>Unit Price</span><input type="number" min="0" step="0.01" data-item-key="price" value="${escapeAttr(item.price)}" placeholder="0.00" /></label>
        <label class="fld"><span>Disc. %</span><input type="number" min="0" max="100" step="0.1" data-item-key="discount" value="${escapeAttr(item.discount)}" placeholder="0" /></label>
        <label class="fld"><span>Tax %</span><input type="number" min="0" max="100" step="0.1" data-item-key="tax" value="${escapeAttr(item.tax)}" placeholder="0" /></label>
      </div>
      <div class="item-total"><span>Item total</span><b>${money(t.net, cur)}</b></div>
    `;
    list.appendChild(row);
  });
  if (window.lucide) lucide.createIcons();
}

function renderMiniTotals() {
  const t = calcTotals();
  const cur = state.invoice.currency;
  const el = $('#miniTotals');
  const rows = [
    ['Subtotal', money(t.subtotal, cur)],
    t.totalDiscount ? ['Discount', '− ' + money(t.totalDiscount, cur)] : null,
    t.totalTax ? ['Tax', money(t.totalTax, cur)] : null,
    t.shipping ? ['Shipping', money(t.shipping, cur)] : null,
    t.additional ? ['Additional', money(t.additional, cur)] : null,
    t.paid ? ['Paid', '− ' + money(t.paid, cur)] : null
  ].filter(Boolean);
  el.innerHTML = rows.map(([k,v]) => `<div class="mt-row"><span>${k}</span><b>${v}</b></div>`).join('') +
    `<div class="mt-row mt-grand"><span>Grand Total</span><b>${money(t.grand, cur)}</b></div>` +
    (t.balance !== t.grand ? `<div class="mt-row mt-grand"><span>Balance Due</span><b>${money(t.balance, cur)}</b></div>` : '');
}

function renderColumnConfig() {
  const el = $('#columnConfig');
  el.innerHTML = '';
  const cols = ['name','description','qty','price','discount','tax','total'];
  cols.forEach(key => {
    const cfg = state.columns[key];
    const row = document.createElement('div');
    row.className = 'col-config-row';
    row.innerHTML = `
      <input type="checkbox" data-col-key="${key}" data-col-field="visible" ${cfg.visible ? 'checked' : ''} />
      <input type="text" data-col-key="${key}" data-col-field="label" value="${escapeAttr(cfg.label)}" />
    `;
    el.appendChild(row);
  });
}

function renderTemplateGrid() {
  const el = $('#templateGrid');
  const templates = [
    ['minimal', 'Minimal', 't-minimal'],
    ['corporate', 'Corporate', 't-corporate'],
    ['modern', 'Modern', 't-modern'],
    ['elegant', 'Elegant', 't-elegant'],
    ['creative', 'Creative', 't-creative'],
    ['business', 'Professional', 't-business']
  ];
  el.innerHTML = '';
  templates.forEach(([key, name, thumbClass]) => {
    const card = document.createElement('div');
    card.className = 'template-card' + (state.customization.template === key ? ' active' : '');
    card.dataset.template = key;
    card.innerHTML = `
      <div class="template-thumb ${thumbClass}">
        <div class="tt-bar"></div><div class="tt-bar"></div><div class="tt-bar"></div><div class="tt-bar"></div>
      </div>
      <div class="template-name">${name}</div>
    `;
    el.appendChild(card);
  });
}

function renderColorsPanel() {
  const el = $('#colorsBody');
  const colors = [
    ['primary', 'Primary'], ['secondary', 'Secondary'], ['accent', 'Accent'],
    ['text', 'Text'], ['background', 'Background'],
    ['tableHeader', 'Table Header'], ['border', 'Border']
  ];
  el.innerHTML = '';
  colors.forEach(([key, label]) => {
    const val = state.customization.colors[key];
    const row = document.createElement('div');
    row.className = 'color-row';
    row.innerHTML = `
      <label>${label}</label>
      <div class="color-input-wrap">
        <input type="color" data-color-key="${key}" value="${val}" />
        <input type="text" data-color-text="${key}" value="${val}" />
      </div>
    `;
    el.appendChild(row);
  });
}

function renderTypographyPanel() {
  const el = $('#typographyBody');
  const t = state.customization.typography;
  const fonts = ['Inter','DM Sans','Poppins','Playfair Display','Lora','Roboto Mono','Source Code Pro','Georgia','Times New Roman','Arial','Helvetica'];
  el.innerHTML = `
    <label class="fld"><span>Body font</span>
      <select data-typo-key="fontFamily">${fonts.map(f => `<option ${t.fontFamily === f ? 'selected' : ''}>${f}</option>`).join('')}</select>
    </label>
    <label class="fld"><span>Heading font</span>
      <select data-typo-key="headingFont">${fonts.map(f => `<option ${t.headingFont === f ? 'selected' : ''}>${f}</option>`).join('')}</select>
    </label>
    <div class="slider-row"><div class="sr-top"><label>Heading size</label><span class="sr-val">${t.headingSize}pt</span></div><input type="range" min="10" max="22" step="1" data-typo-key="headingSize" data-typo-unit="pt" value="${t.headingSize}" /></div>
    <div class="slider-row"><div class="sr-top"><label>Body size</label><span class="sr-val">${t.bodySize}pt</span></div><input type="range" min="8" max="16" step="1" data-typo-key="bodySize" data-typo-unit="pt" value="${t.bodySize}" /></div>
    <div class="slider-row"><div class="sr-top"><label>Invoice title size</label><span class="sr-val">${t.titleSize}pt</span></div><input type="range" min="20" max="56" step="1" data-typo-key="titleSize" data-typo-unit="pt" value="${t.titleSize}" /></div>
    <label class="fld"><span>Heading weight</span>
      <select data-typo-key="headingWeight">
        <option value="400" ${t.headingWeight==400?'selected':''}>Regular 400</option>
        <option value="500" ${t.headingWeight==500?'selected':''}>Medium 500</option>
        <option value="600" ${t.headingWeight==600?'selected':''}>Semibold 600</option>
        <option value="700" ${t.headingWeight==700?'selected':''}>Bold 700</option>
        <option value="800" ${t.headingWeight==800?'selected':''}>Extrabold 800</option>
      </select>
    </label>
    <div class="slider-row"><div class="sr-top"><label>Line height</label><span class="sr-val">${t.lineHeight}</span></div><input type="range" min="1.2" max="2" step="0.1" data-typo-key="lineHeight" value="${t.lineHeight}" /></div>
    <label class="fld"><span>Text alignment</span>
      <select data-typo-key="textAlign">
        <option value="left" ${t.textAlign==='left'?'selected':''}>Left</option>
        <option value="center" ${t.textAlign==='center'?'selected':''}>Center</option>
        <option value="right" ${t.textAlign==='right'?'selected':''}>Right</option>
        <option value="justify" ${t.textAlign==='justify'?'selected':''}>Justify</option>
      </select>
    </label>
  `;
}

function renderLayoutPanel() {
  const el = $('#layoutBody');
  const l = state.customization.layout;
  el.innerHTML = `
    <label class="fld"><span>Page orientation</span>
      <select data-layout-key="orientation">
        <option value="portrait" ${l.orientation==='portrait'?'selected':''}>A4 Portrait (default)</option>
        <option value="landscape" ${l.orientation==='landscape'?'selected':''}>A4 Landscape</option>
      </select>
    </label>
    <div class="slider-row"><div class="sr-top"><label>Page margin</label><span class="sr-val">${l.margin}mm</span></div><input type="range" min="8" max="32" step="1" data-layout-key="margin" data-layout-unit="mm" value="${l.margin}" /></div>
    <div class="slider-row"><div class="sr-top"><label>Header spacing</label><span class="sr-val">${l.headerSpacing}mm</span></div><input type="range" min="2" max="20" step="1" data-layout-key="headerSpacing" data-layout-unit="mm" value="${l.headerSpacing}" /></div>
    <div class="slider-row"><div class="sr-top"><label>Footer spacing</label><span class="sr-val">${l.footerSpacing}mm</span></div><input type="range" min="2" max="20" step="1" data-layout-key="footerSpacing" data-layout-unit="mm" value="${l.footerSpacing}" /></div>
    <div class="slider-row"><div class="sr-top"><label>Section spacing</label><span class="sr-val">${l.sectionSpacing}mm</span></div><input type="range" min="2" max="20" step="1" data-layout-key="sectionSpacing" data-layout-unit="mm" value="${l.sectionSpacing}" /></div>
    <div class="slider-row"><div class="sr-top"><label>Table row height</label><span class="sr-val">${l.tableRowHeight}mm</span></div><input type="range" min="6" max="20" step="1" data-layout-key="tableRowHeight" data-layout-unit="mm" value="${l.tableRowHeight}" /></div>
    <div class="slider-row"><div class="sr-top"><label>Border radius</label><span class="sr-val">${l.borderRadius}px</span></div><input type="range" min="0" max="20" step="1" data-layout-key="borderRadius" data-layout-unit="px" value="${l.borderRadius}" /></div>
    <div class="slider-row"><div class="sr-top"><label>Border thickness</label><span class="sr-val">${l.borderThickness}px</span></div><input type="range" min="1" max="4" step="1" data-layout-key="borderThickness" data-layout-unit="px" value="${l.borderThickness}" /></div>
  `;
}

function renderPositioningPanel() {
  const el = $('#positioningBody');
  const p = state.customization.positioning;
  el.innerHTML = `
    <label class="fld"><span>Logo position</span>
      <select data-pos-key="logoPosition">
        <option value="top-left" ${p.logoPosition==='top-left'?'selected':''}>Top Left</option>
        <option value="top-center" ${p.logoPosition==='top-center'?'selected':''}>Top Center</option>
        <option value="top-right" ${p.logoPosition==='top-right'?'selected':''}>Top Right</option>
      </select>
    </label>
    <label class="fld"><span>Invoice title position</span>
      <select data-pos-key="titlePosition">
        <option value="left" ${p.titlePosition==='left'?'selected':''}>Left</option>
        <option value="right" ${p.titlePosition==='right'?'selected':''}>Right</option>
      </select>
    </label>
    <label class="fld"><span>Business info alignment</span>
      <select data-pos-key="businessAlign">${['left','center','right'].map(a => `<option value="${a}" ${p.businessAlign===a?'selected':''}>${cap(a)}</option>`).join('')}</select>
    </label>
    <label class="fld"><span>Customer info alignment</span>
      <select data-pos-key="customerAlign">${['left','center','right'].map(a => `<option value="${a}" ${p.customerAlign===a?'selected':''}>${cap(a)}</option>`).join('')}</select>
    </label>
    <label class="fld"><span>Invoice metadata alignment</span>
      <select data-pos-key="metaAlign">${['left','center','right'].map(a => `<option value="${a}" ${p.metaAlign===a?'selected':''}>${cap(a)}</option>`).join('')}</select>
    </label>
    <label class="fld"><span>Totals alignment</span>
      <select data-pos-key="totalsAlign">
        <option value="left" ${p.totalsAlign==='left'?'selected':''}>Left</option>
        <option value="right" ${p.totalsAlign==='right'?'selected':''}>Right</option>
      </select>
    </label>
  `;
}

function renderVisibilityPanel() {
  const el = $('#visibilityBody');
  const v = state.customization.visibility;
  const rows = [
    ['business','Business Details'], ['customer','Customer Details'],
    ['metadata','Invoice Information'], ['table','Product Table'],
    ['subtotal','Subtotal'], ['discount','Discount'], ['tax','Tax'],
    ['shipping','Shipping'], ['grand','Grand Total'],
    ['payment','Payment Details'], ['notes','Notes'],
    ['terms','Terms & Conditions'], ['signature','Signature'], ['footer','Footer']
  ];
  el.innerHTML = rows.map(([key, label]) => `
    <label class="fld-toggle"><span>${label}</span><input type="checkbox" data-vis-key="${key}" ${v[key] ? 'checked' : ''} /></label>
  `).join('');
}

function renderOrderList() {
  const el = $('#orderList');
  const labels = {
    logo: ['image', 'Logo'], header: ['type', 'Invoice Title'],
    parties: ['users', 'Business & Customer'], metadata: ['file-text', 'Invoice Metadata'],
    table: ['list', 'Items Table'], totals: ['calculator', 'Totals'],
    custom_notes: ['sticky-note', 'Notes'], custom_terms: ['scroll-text', 'Terms'],
    custom_payment: ['credit-card', 'Payment Details'], signature: ['pen-tool', 'Signature'],
    footer: ['panel-bottom', 'Footer']
  };
  el.innerHTML = '';
  state.sectionOrder.forEach(sec => {
    const [icon, label] = labels[sec] || ['square', sec];
    const li = document.createElement('li');
    li.className = 'order-item';
    li.dataset.section = sec;
    li.innerHTML = `<span class="oi-handle"><i data-lucide="grip-vertical" class="w-4 h-4"></i></span><span class="oi-icon"><i data-lucide="${icon}" class="w-4 h-4"></i></span><span>${label}</span>`;
    el.appendChild(li);
  });
  if (window.lucide) lucide.createIcons();
}

function renderCustomBlocks() {
  const el = $('#customBlocksList');
  el.innerHTML = '';
  state.customBlocks.forEach(block => {
    const wrap = document.createElement('div');
    wrap.className = 'custom-block';
    wrap.dataset.id = block.id;
    const typeOpts = ['notes','terms','payment','custom'].map(t => `<option value="${t}" ${block.type===t?'selected':''}>${cap(t)}</option>`).join('');
    let bodyHtml = `<label class="fld"><span>Title</span><input type="text" data-cb-field="title" value="${escapeAttr(block.title)}" /></label>`;
    if (block.type === 'payment') {
      bodyHtml += `
        <label class="fld"><span>Bank Name</span><input type="text" data-cb-field="bankName" value="${escapeAttr(block.bankName)}" /></label>
        <label class="fld"><span>Account Name</span><input type="text" data-cb-field="accountName" value="${escapeAttr(block.accountName)}" /></label>
        <label class="fld"><span>Account Number</span><input type="text" data-cb-field="accountNumber" value="${escapeAttr(block.accountNumber)}" /></label>
        <div class="grid-2">
          <label class="fld"><span>Routing</span><input type="text" data-cb-field="routing" value="${escapeAttr(block.routing)}" /></label>
          <label class="fld"><span>SWIFT/IBAN</span><input type="text" data-cb-field="swift" value="${escapeAttr(block.swift)}" /></label>
        </div>`;
    } else {
      bodyHtml += `<label class="fld"><span>Body</span><textarea rows="3" data-cb-field="body">${escapeAttr(block.body)}</textarea></label>`;
    }
    wrap.innerHTML = `<div class="cb-head"><select data-cb-field="type">${typeOpts}</select><button title="Remove block" aria-label="Remove"><i data-lucide="x" class="w-4 h-4"></i></button></div>${bodyHtml}`;
    el.appendChild(wrap);
  });
  if (window.lucide) lucide.createIcons();
}

/* ============================================================
   6. RENDER ALL
   ============================================================ */
let renderQueued = false;
function renderAll() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    const old = invoiceMount.querySelector('.invoice-doc');
    const fresh = buildInvoiceNode();
    if (old) old.replaceWith(fresh); else invoiceMount.appendChild(fresh);
    renderItemsList();
    renderMiniTotals();
    applyZoom();
    $('#ptPageInfo').textContent = 'A4 ' + cap(state.customization.layout.orientation);
    $('#ptZoomLabel').textContent = Math.round(prefs.zoom * 100) + '%';
  });
}
function renderPanels() {
  renderColumnConfig(); renderTemplateGrid(); renderColorsPanel();
  renderTypographyPanel(); renderLayoutPanel(); renderPositioningPanel();
  renderVisibilityPanel(); renderOrderList(); renderCustomBlocks();
  if (window.lucide) lucide.createIcons();
}

/* ============================================================
   7. BINDINGS — data-bind inputs
   ============================================================ */
function getBindingPath(str) { return str.split('.'); }
function getNested(obj, path) { return path.reduce((o, k) => (o == null ? undefined : o[k]), obj); }
function setNested(obj, path, val) {
  const last = path[path.length - 1];
  const parent = path.slice(0, -1).reduce((o, k) => o[k], obj);
  parent[last] = val;
}
function bindDataInputs() {
  $$('[data-bind]').forEach(input => {
    const path = getBindingPath(input.dataset.bind);
    const val = getNested(state, path);
    if (input.type === 'checkbox') input.checked = !!val;
    else if (val != null) input.value = val;
    input.addEventListener('input', () => {
      snapshot();
      let v = input.value;
      if (input.type === 'number') v = input.value === '' ? 0 : Number(input.value);
      if (input.type === 'checkbox') v = input.checked;
      setNested(state, path, v);
      scheduleAutoSave();
      renderAll();
    });
  });
}
function rebindDataInputs() {
  $$('[data-bind]').forEach(input => {
    const path = getBindingPath(input.dataset.bind);
    const val = getNested(state, path);
    if (input.type === 'checkbox') input.checked = !!val;
    else if (val != null) input.value = val;
  });
}

/* ============================================================
   8. ITEMS
   ============================================================ */
function bindItemsList() {
  const list = $('#itemsList');
  list.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-item-key]');
    if (!inp) return;
    const row = inp.closest('.item-row');
    const id = row.dataset.id;
    const item = state.items.find(i => i.id === id);
    if (!item) return;
    snapshot();
    const key = inp.dataset.itemKey;
    let v = inp.value;
    if (['qty','price','discount','tax'].includes(key)) {
      v = v === '' ? 0 : Number(v);
      if (isNaN(v)) v = 0;
    }
    item[key] = v;
    scheduleAutoSave();
    const t = calcItemTotal(item);
    const cur = state.invoice.currency;
    row.querySelector('.item-total b').textContent = money(t.net, cur);
    renderMiniTotals();
    renderAll();
  });
  list.addEventListener('click', (e) => {
    const btn = e.target.closest('.item-remove');
    if (!btn) return;
    const row = btn.closest('.item-row');
    const id = row.dataset.id;
    confirmDialog('Remove item?', 'This item will be removed from the invoice.', () => {
      snapshot();
      state.items = state.items.filter(i => i.id !== id);
      scheduleAutoSave();
      renderAll();
      toast('Item removed', '', 'info');
    });
  });
  if (window.Sortable) {
    Sortable.create(list, {
      handle: '.item-handle', animation: 180, ghostClass: 'dragging',
      onEnd: (evt) => {
        snapshot();
        const moved = state.items.splice(evt.oldIndex, 1)[0];
        state.items.splice(evt.newIndex, 0, moved);
        scheduleAutoSave();
        renderAll();
      }
    });
  }
}
function bindAddItem() {
  $('#addItemBtn').addEventListener('click', () => {
    snapshot();
    state.items.push({ id: uid(), name: '', description: '', qty: 1, price: 0, discount: 0, tax: 0 });
    scheduleAutoSave();
    renderAll();
    setTimeout(() => {
      const last = $('#itemsList .item-row:last-child [data-item-key="name"]');
      if (last) last.focus();
    }, 50);
  });
}

/* ============================================================
   9. COLUMN CONFIG / TEMPLATE / COLORS / TYPO / LAYOUT / POS / VIS
   ============================================================ */
function bindColumnConfig() {
  $('#columnConfig').addEventListener('input', (e) => {
    const inp = e.target.closest('[data-col-key]');
    if (!inp) return;
    snapshot();
    const key = inp.dataset.colKey;
    const field = inp.dataset.colField;
    if (field === 'visible') state.columns[key].visible = inp.checked;
    else state.columns[key][field] = inp.value;
    scheduleAutoSave();
    renderAll();
  });
}
function bindTemplateGrid() {
  $('#templateGrid').addEventListener('click', (e) => {
    const card = e.target.closest('.template-card');
    if (!card) return;
    snapshot();
    state.customization.template = card.dataset.template;
    prefs.lastTemplate = card.dataset.template;
    savePrefs();
    scheduleAutoSave();
    renderTemplateGrid();
    renderAll();
    toast('Template applied', card.querySelector('.template-name').textContent, 'info');
  });
}
function bindColors() {
  $('#colorsBody').addEventListener('input', (e) => {
    const colorInp = e.target.closest('[data-color-key]');
    const textInp = e.target.closest('[data-color-text]');
    if (!colorInp && !textInp) return;
    snapshot();
    if (colorInp) {
      state.customization.colors[colorInp.dataset.colorKey] = colorInp.value;
      const txt = $('#colorsBody').querySelector(`[data-color-text="${colorInp.dataset.colorKey}"]`);
      if (txt) txt.value = colorInp.value;
    }
    if (textInp) {
      const v = textInp.value.trim();
      if (/^#[0-9a-fA-F]{6}$/.test(v)) {
        state.customization.colors[textInp.dataset.colorText] = v;
        const col = $('#colorsBody').querySelector(`[data-color-key="${textInp.dataset.colorText}"]`);
        if (col) col.value = v;
      }
    }
    scheduleAutoSave();
    renderAll();
  });
}
function bindTypography() {
  $('#typographyBody').addEventListener('input', (e) => {
    const inp = e.target.closest('[data-typo-key]');
    if (!inp) return;
    snapshot();
    const key = inp.dataset.typoKey;
    let v = inp.value;
    if (inp.type === 'range' || inp.type === 'number') v = Number(v);
    state.customization.typography[key] = v;
    const sr = inp.closest('.slider-row');
    if (sr) { const unit = inp.dataset.typoUnit || ''; sr.querySelector('.sr-val').textContent = v + unit; }
    scheduleAutoSave();
    renderAll();
  });
}
function bindLayout() {
  $('#layoutBody').addEventListener('input', (e) => {
    const inp = e.target.closest('[data-layout-key]');
    if (!inp) return;
    snapshot();
    const key = inp.dataset.layoutKey;
    let v = inp.value;
    if (inp.type === 'range') v = Number(v);
    state.customization.layout[key] = v;
    const sr = inp.closest('.slider-row');
    if (sr) { const unit = inp.dataset.layoutUnit || ''; sr.querySelector('.sr-val').textContent = v + unit; }
    scheduleAutoSave();
    renderAll();
  });
}
function bindPositioning() {
  $('#positioningBody').addEventListener('change', (e) => {
    const inp = e.target.closest('[data-pos-key]');
    if (!inp) return;
    snapshot();
    state.customization.positioning[inp.dataset.posKey] = inp.value;
    if (inp.dataset.posKey === 'logoPosition') state.logo.position = inp.value;
    scheduleAutoSave();
    renderAll();
  });
}
function bindVisibility() {
  $('#visibilityBody').addEventListener('change', (e) => {
    const inp = e.target.closest('[data-vis-key]');
    if (!inp) return;
    snapshot();
    state.customization.visibility[inp.dataset.visKey] = inp.checked;
    scheduleAutoSave();
    renderAll();
  });
}

/* ============================================================
   10. SECTION ORDER
   ============================================================ */
function bindOrderList() {
  if (window.Sortable) {
    Sortable.create($('#orderList'), {
      handle: '.oi-handle', animation: 180, ghostClass: 'dragging',
      onEnd: (evt) => {
        snapshot();
        const moved = state.sectionOrder.splice(evt.oldIndex, 1)[0];
        state.sectionOrder.splice(evt.newIndex, 0, moved);
        scheduleAutoSave();
        renderOrderList();
        renderAll();
      }
    });
  }
}

/* ============================================================
   11. CUSTOM BLOCKS
   ============================================================ */
function bindCustomBlocks() {
  const el = $('#customBlocksList');
  el.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-cb-field]');
    if (!inp) return;
    const wrap = inp.closest('.custom-block');
    const id = wrap.dataset.id;
    const block = state.customBlocks.find(b => b.id === id);
    if (!block) return;
    snapshot();
    block[inp.dataset.cbField] = inp.value;
    scheduleAutoSave();
    renderAll();
  });
  el.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-cb-field="type"]');
    if (!sel) return;
    const wrap = sel.closest('.custom-block');
    const id = wrap.dataset.id;
    const block = state.customBlocks.find(b => b.id === id);
    if (!block) return;
    snapshot();
    block.type = sel.value;
    if (block.type === 'payment') {
      block.bankName = block.bankName || ''; block.accountName = block.accountName || '';
      block.accountNumber = block.accountNumber || ''; block.routing = block.routing || '';
      block.swift = block.swift || '';
    } else { block.body = block.body || ''; }
    scheduleAutoSave();
    renderCustomBlocks();
    renderAll();
  });
  el.addEventListener('click', (e) => {
    const btn = e.target.closest('.cb-head button');
    if (!btn) return;
    const wrap = btn.closest('.custom-block');
    const id = wrap.dataset.id;
    confirmDialog('Remove block?', 'This custom block will be removed from the invoice.', () => {
      snapshot();
      state.customBlocks = state.customBlocks.filter(b => b.id !== id);
      scheduleAutoSave();
      renderCustomBlocks();
      renderAll();
      toast('Block removed', '', 'info');
    });
  });
  $('#addCustomBlockBtn').addEventListener('click', () => {
    snapshot();
    state.customBlocks.push({ id: uid(), type: 'custom', title: 'New Block', body: '' });
    scheduleAutoSave();
    renderCustomBlocks();
    renderAll();
  });
}

/* ============================================================
   12. LOGO
   ============================================================ */
function bindLogo() {
  const drop = $('#logoDrop');
  const input = $('#logoInput');
  const previewRow = $('#logoPreviewRow');
  const preview = $('#logoPreview');

  drop.addEventListener('click', () => input.click());
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('dragover'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('dragover'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault(); drop.classList.remove('dragover');
    if (e.dataTransfer.files.length) handleLogoFile(e.dataTransfer.files[0]);
  });
  input.addEventListener('change', () => { if (input.files.length) handleLogoFile(input.files[0]); });
  $('#removeLogoBtn').addEventListener('click', () => {
    snapshot();
    state.logo.dataUrl = ''; state.logo.isSvg = false;
    scheduleAutoSave();
    updateLogoUI();
    renderAll();
    toast('Logo removed', '', 'info');
  });

  function handleLogoFile(file) {
    const okTypes = ['image/png','image/jpeg','image/svg+xml'];
    if (!okTypes.includes(file.type)) { toast('Unsupported file', 'Please use PNG, JPG or SVG.', 'error'); return; }
    if (file.size > 2 * 1024 * 1024) { toast('File too large', 'Maximum logo size is 2MB.', 'error'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      let dataUrl = reader.result;
      if (file.type === 'image/svg+xml') {
        const clean = sanitizeSvg(dataUrl);
        if (!clean) { toast('Invalid SVG', 'The SVG file could not be sanitized.', 'error'); return; }
        dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(clean);
        state.logo.isSvg = true;
      } else { state.logo.isSvg = false; }
      snapshot();
      state.logo.dataUrl = dataUrl;
      if (file.type !== 'image/svg+xml') {
        const tmp = new Image();
        tmp.onload = () => {
          const ratio = tmp.naturalWidth / tmp.naturalHeight;
          const maxW = 200;
          const w = Math.min(maxW, tmp.naturalWidth);
          state.logo.width = w;
          state.logo.height = Math.round(w / ratio);
          const wInp = document.querySelector('[data-bind="logo.width"]');
          const hInp = document.querySelector('[data-bind="logo.height"]');
          if (wInp) wInp.value = state.logo.width;
          if (hInp) hInp.value = state.logo.height;
          scheduleAutoSave();
          renderAll();
        };
        tmp.src = dataUrl;
      }
      scheduleAutoSave();
      updateLogoUI();
      renderAll();
      toast('Logo uploaded', file.name, 'success');
    };
    reader.onerror = () => toast('Upload failed', 'Could not read the file.', 'error');
    reader.readAsDataURL(file);
  }

  function updateLogoUI() {
    if (state.logo.dataUrl) {
      drop.classList.add('hidden');
      previewRow.classList.remove('hidden');
      preview.innerHTML = '';
      const img = document.createElement('img');
      img.src = state.logo.dataUrl;
      img.alt = 'Logo preview';
      preview.appendChild(img);
    } else {
      drop.classList.remove('hidden');
      previewRow.classList.add('hidden');
      preview.innerHTML = '';
    }
  }
  updateLogoUI();
}

/* ============================================================
   13. COLLAPSIBLE PANELS + TABS
   ============================================================ */
function bindPanels() {
  $$('.panel-head').forEach(head => {
    head.addEventListener('click', () => {
      const panel = head.closest('.panel');
      const body = panel.querySelector('.panel-body');
      const expanded = head.getAttribute('aria-expanded') === 'true';
      head.setAttribute('aria-expanded', !expanded);
      body.classList.toggle('hidden', expanded);
      prefs.sidebarCollapsed[panel.dataset.panel] = expanded;
      savePrefs();
    });
  });
}
function applyPanelPrefs() {
  $$('.panel').forEach(panel => {
    const collapsed = prefs.sidebarCollapsed[panel.dataset.panel];
    if (collapsed) {
      panel.querySelector('.panel-head').setAttribute('aria-expanded', 'false');
      panel.querySelector('.panel-body').classList.add('hidden');
    }
  });
}
function bindTabs() {
  $$('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      $$('.tab-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === tab));
      prefs.activeTab = tab;
      savePrefs();
    });
  });
  // Restore active tab
  if (prefs.activeTab) {
    const btn = document.querySelector(`.tab-btn[data-tab="${prefs.activeTab}"]`);
    if (btn) btn.click();
  }
}

/* ============================================================
   14. SIDEBAR SEARCH
   ============================================================ */
function bindSidebarSearch() {
  $('#sectionSearch').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase().trim();
    $$('.panel').forEach(panel => {
      const title = panel.querySelector('.panel-title').textContent.toLowerCase();
      const match = !q || title.includes(q);
      panel.style.display = match ? '' : 'none';
      if (match && q) {
        panel.querySelector('.panel-head').setAttribute('aria-expanded', 'true');
        panel.querySelector('.panel-body').classList.remove('hidden');
      }
    });
  });
}

/* ============================================================
   15. LOCAL STORAGE
   ============================================================ */
function saveDraft(silent = false) {
  try {
    state.meta.lastSaved = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    setSaving('saved');
    if (!silent) toast('Draft saved', 'Stored locally in this browser.', 'success');
  } catch (e) {
    setSaving('error');
    if (e && e.name === 'QuotaExceededError') {
      toast('Storage full', 'Browser storage quota exceeded. Try removing large logos or exporting JSON.', 'error');
    } else {
      toast('Save failed', 'Could not save draft locally.', 'error');
    }
  }
}
const scheduleAutoSave = debounce(() => saveDraft(true), 800);

function loadDraft(silent = false) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) { if (!silent) toast('No draft found', 'There is no saved draft in this browser.', 'info'); return false; }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return false;
    state = mergeState(parsed);
    history = []; historyIndex = -1;
    snapshot();
    rebindDataInputs(); renderPanels(); renderAll();
    if (!silent) toast('Draft loaded', 'Last saved draft restored.', 'success');
    return true;
  } catch (e) {
    if (!silent) toast('Load failed', 'Could not read saved draft.', 'error');
    return false;
  }
}
function mergeState(loaded) {
  const def = defaultState();
  const merged = { ...def, ...loaded };
  merged.business = { ...def.business, ...(loaded.business || {}) };
  merged.customer = { ...def.customer, ...(loaded.customer || {}) };
  merged.invoice = { ...def.invoice, ...(loaded.invoice || {}) };
  merged.logo = { ...def.logo, ...(loaded.logo || {}) };
  merged.extra = { ...def.extra, ...(loaded.extra || {}) };
  merged.columns = { ...def.columns, ...(loaded.columns || {}) };
  merged.signature = { ...def.signature, ...(loaded.signature || {}) };
  merged.customization = {
    template: loaded.customization?.template || def.customization.template,
    colors: { ...def.customization.colors, ...(loaded.customization?.colors || {}) },
    typography: { ...def.customization.typography, ...(loaded.customization?.typography || {}) },
    layout: { ...def.customization.layout, ...(loaded.customization?.layout || {}) },
    positioning: { ...def.customization.positioning, ...(loaded.customization?.positioning || {}) },
    visibility: { ...def.customization.visibility, ...(loaded.customization?.visibility || {}) }
  };
  merged.items = Array.isArray(loaded.items) ? loaded.items.map(it => ({
    id: it.id || uid(), name: it.name || '', description: it.description || '',
    qty: Number(it.qty) || 0, price: Number(it.price) || 0,
    discount: Number(it.discount) || 0, tax: Number(it.tax) || 0
  })) : def.items;
  merged.customBlocks = Array.isArray(loaded.customBlocks) ? loaded.customBlocks : def.customBlocks;
  merged.sectionOrder = Array.isArray(loaded.sectionOrder) && loaded.sectionOrder.length ? loaded.sectionOrder : def.sectionOrder;
  merged.meta = { ...def.meta, ...(loaded.meta || {}) };
  return merged;
}
function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {} }
function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) prefs = { ...prefs, ...JSON.parse(raw) };
  } catch (e) {}
}

/* ============================================================
   16. EXPORT / IMPORT JSON
   ============================================================ */
function exportJson() {
  try {
    const data = JSON.stringify(state, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'invoice-' + (state.invoice.number || 'export') + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    toast('Exported', 'Invoice data exported as JSON.', 'success');
  } catch (e) { toast('Export failed', 'Could not export JSON.', 'error'); }
}
function importJson(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON');
      if (!parsed.invoice || !parsed.business) {
        toast('Invalid file', 'JSON does not look like an Invoice Studio export.', 'error');
        return;
      }
      snapshot();
      state = mergeState(parsed);
      history = []; historyIndex = -1; snapshot();
      rebindDataInputs(); renderPanels(); renderAll();
      saveDraft(true);
      toast('Imported', 'Invoice data loaded from JSON.', 'success');
    } catch (e) { toast('Import failed', 'File is not valid JSON: ' + e.message, 'error'); }
  };
  reader.onerror = () => toast('Import failed', 'Could not read the file.', 'error');
  reader.readAsText(file);
}

/* ============================================================
   17. NEW / RESET / DUPLICATE
   ============================================================ */
function newInvoice() {
  confirmDialog('Start a new invoice?', 'Your current invoice will be replaced. Save or export first if you want to keep it.', () => {
    snapshot();
    const def = defaultState();
    def.business = clone(state.business);
    def.logo = { ...clone(state.logo), dataUrl: state.logo.dataUrl, isSvg: state.logo.isSvg };
    def.customization = clone(state.customization);
    def.columns = clone(state.columns);
    def.signature = clone(state.signature);
    def.customBlocks = clone(state.customBlocks);
    state = def;
    snapshot();
    rebindDataInputs(); renderPanels(); renderAll();
    saveDraft(true);
    toast('New invoice', 'A fresh invoice is ready.', 'success');
  });
}
function resetInvoice() {
  confirmDialog('Reset everything?', 'This restores the original sample invoice and default settings. Your current data will be lost.', () => {
    snapshot();
    state = defaultState();
    history = []; historyIndex = -1; snapshot();
    rebindDataInputs(); renderPanels(); renderAll();
    saveDraft(true);
    toast('Reset complete', 'Default invoice restored.', 'success');
  });
}
function duplicateInvoice() {
  snapshot();
  const dup = clone(state);
  dup.invoice.number = state.invoice.number + '-COPY';
  state = dup;
  snapshot();
  rebindDataInputs(); renderAll();
  saveDraft(true);
  toast('Duplicated', 'Invoice copied. Number set to ' + state.invoice.number + '.', 'success');
}

/* ============================================================
   18. PDF GENERATION (page-aware)
   ============================================================ */
async function generatePDF() {
  const doc = invoiceMount.querySelector('.invoice-doc');
  if (!doc) { toast('Nothing to export', 'No invoice to generate.', 'error'); return false; }
  const overlay = $('#loadingOverlay');
  overlay.classList.remove('hidden');
  $('#loadingText').textContent = 'Rendering invoice…';
  const originalTransform = $('#previewStage').style.transform;
  $('#previewStage').style.transform = 'none';
  await new Promise(r => setTimeout(r, 60));
  const orientation = state.customization.layout.orientation;
  const isLandscape = orientation === 'landscape';
  const pdfW = isLandscape ? 297 : 210;
  const pdfH = isLandscape ? 210 : 297;
  let pdf;
  try { pdf = new window.jspdf.jsPDF({ orientation, unit: 'mm', format: 'a4' }); }
  catch (e) {
    $('#previewStage').style.transform = originalTransform;
    overlay.classList.add('hidden');
    toast('PDF library missing', 'jsPDF failed to load.', 'error');
    return false;
  }
  const scale = 2;
  let canvas;
  try {
    canvas = await window.html2canvas(doc, {
      scale, useCORS: true, backgroundColor: '#ffffff',
      windowWidth: doc.scrollWidth, windowHeight: doc.scrollHeight, logging: false
    });
  } catch (e) {
    $('#previewStage').style.transform = originalTransform;
    overlay.classList.add('hidden');
    toast('Render failed', 'Could not capture the invoice: ' + (e.message || 'unknown error'), 'error');
    return false;
  }
  $('#previewStage').style.transform = originalTransform;
  const imgWmm = pdfW;
  const pxPerMm = canvas.width / imgWmm;
  const pageHeightPx = pdfH * pxPerMm;
  const totalPages = Math.max(1, Math.ceil(canvas.height / pageHeightPx));
  $('#loadingText').textContent = `Composing PDF… (page 1 of ${totalPages})`;
  const sliceCanvas = document.createElement('canvas');
  sliceCanvas.width = canvas.width;
  sliceCanvas.height = Math.ceil(pageHeightPx);
  const sctx = sliceCanvas.getContext('2d');
  for (let i = 0; i < totalPages; i++) {
    const startY = Math.floor(i * pageHeightPx);
    const sliceH = Math.min(pageHeightPx, canvas.height - startY);
    sliceCanvas.height = Math.ceil(sliceH);
    sctx.fillStyle = '#ffffff';
    sctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
    sctx.drawImage(canvas, 0, startY, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
    const imgData = sliceCanvas.toDataURL('image/jpeg', 0.92);
    if (i > 0) pdf.addPage();
    const placeH = (sliceH / pxPerMm);
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfW, placeH, undefined, 'FAST');
    $('#loadingText').textContent = `Composing PDF… (page ${i + 1} of ${totalPages})`;
    await new Promise(r => setTimeout(r, 10));
  }
  overlay.classList.add('hidden');
  const filename = 'Invoice-' + (state.invoice.number || 'export').replace(/[^a-zA-Z0-9-_]/g, '_') + '.pdf';
  try { pdf.save(filename); toast('PDF downloaded', filename, 'success'); return true; }
  catch (e) { toast('PDF save failed', e.message || 'Could not save the PDF.', 'error'); return false; }
}

/* ============================================================
   19. TOAST
   ============================================================ */
function toast(title, msg, type = 'info', duration = 3200) {
  const container = $('#toastContainer');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  const icons = { success: 'check-circle-2', error: 'alert-circle', info: 'info' };
  el.innerHTML = `<div class="t-icon"><i data-lucide="${icons[type] || 'info'}" class="w-5 h-5"></i></div><div class="t-body"><div class="t-title"></div><div class="t-msg"></div></div>`;
  el.querySelector('.t-title').textContent = title;
  el.querySelector('.t-msg').textContent = msg;
  container.appendChild(el);
  if (window.lucide) lucide.createIcons({ nodes: [el] });
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 220); }, duration);
}

/* ============================================================
   20. MODAL DIALOGS
   ============================================================ */
function closeModal() { $('#modalRoot').innerHTML = ''; }
function confirmDialog(title, msg, onConfirm, confirmLabel = 'Confirm', danger = true) {
  closeModal();
  const root = $('#modalRoot');
  root.innerHTML = `
    <div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">
      <div class="modal-head"><div class="modal-title"></div><button class="modal-close" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button></div>
      <div class="modal-body"></div>
      <div class="modal-foot">
        <button class="btn-ghost" data-act="cancel">Cancel</button>
        <button class="btn-primary" data-act="confirm" style="${danger ? 'background:var(--danger);box-shadow:0 4px 12px rgba(220,38,38,.28)' : ''}"></button>
      </div>
    </div></div>`;
  root.querySelector('.modal-title').textContent = title;
  root.querySelector('.modal-body').textContent = msg;
  root.querySelector('[data-act="confirm"]').textContent = confirmLabel;
  if (window.lucide) lucide.createIcons({ nodes: [root] });
  const close = () => closeModal();
  root.querySelector('.modal-close').onclick = close;
  root.querySelector('[data-act="cancel"]').onclick = close;
  root.querySelector('.modal-backdrop').addEventListener('click', (e) => { if (e.target === e.currentTarget) close(); });
  root.querySelector('[data-act="confirm"]').onclick = () => { close(); onConfirm(); };
}

/* ============================================================
   21. SAVE PILL STATE
   ============================================================ */
function setSaving(s) {
  const pill = $('#savePill');
  const txt = $('#saveText');
  pill.classList.remove('saving', 'error');
  if (s === 'saving') { pill.classList.add('saving'); txt.textContent = 'Saving…'; }
  else if (s === 'error') { pill.classList.add('error'); txt.textContent = 'Save failed'; }
  else { txt.textContent = 'Saved automatically'; }
}

/* ============================================================
   22. ZOOM + FIT TO SCREEN
   ============================================================ */
function applyZoom() {
  const stage = $('#previewStage');
  stage.style.transform = `scale(${prefs.zoom})`;
  $('#ptZoomLabel').textContent = Math.round(prefs.zoom * 100) + '%';
}
function fitToScreen() {
  const scroll = $('#previewScroll');
  const doc = invoiceMount.querySelector('.invoice-doc');
  if (!doc) return;
  const availW = scroll.clientWidth - 60;
  const availH = scroll.clientHeight - 60;
  const docW = doc.getBoundingClientRect().width / prefs.zoom;
  const docH = doc.getBoundingClientRect().height / prefs.zoom;
  const zoomW = availW / docW;
  const zoomH = availH / docH;
  prefs.zoom = Math.min(zoomW, zoomH, 1.5);
  if (prefs.zoom < 0.3) prefs.zoom = 0.3;
  applyZoom();
  savePrefs();
}
function bindZoom() {
  $('#zoomIn').addEventListener('click', () => { prefs.zoom = Math.min(1.5, +(prefs.zoom + 0.1).toFixed(2)); applyZoom(); savePrefs(); });
  $('#zoomOut').addEventListener('click', () => { prefs.zoom = Math.max(0.3, +(prefs.zoom - 0.1).toFixed(2)); applyZoom(); savePrefs(); });
  $('#zoomReset').addEventListener('click', () => { prefs.zoom = 1; applyZoom(); savePrefs(); });
  $('#zoomFit').addEventListener('click', fitToScreen);
}

/* ============================================================
   23. MORE MENU
   ============================================================ */
function bindMoreMenu() {
  $('#moreBtn').addEventListener('click', () => {
    closeModal();
    const root = $('#modalRoot');
    root.innerHTML = `
      <div class="modal-backdrop" style="align-items:flex-start;justify-content:flex-end;padding:60px 18px 0 0">
        <div class="modal" style="max-width:240px;animation:modalIn .15s var(--ease)">
          <div class="more-menu" style="padding:6px">
            <button class="more-item" data-act="export"><i data-lucide="file-down" class="w-4 h-4"></i> Export JSON</button>
            <button class="more-item" data-act="import"><i data-lucide="file-up" class="w-4 h-4"></i> Import JSON</button>
            <button class="more-item" data-act="save"><i data-lucide="save" class="w-4 h-4"></i> Save Now</button>
            <button class="more-item" data-act="load"><i data-lucide="folder-open" class="w-4 h-4"></i> Load Draft</button>
            <button class="more-item" data-act="duplicate"><i data-lucide="copy" class="w-4 h-4"></i> Duplicate</button>
            <button class="more-item" data-act="reset"><i data-lucide="rotate-ccw" class="w-4 h-4"></i> Reset to sample</button>
          </div>
        </div>
      </div>`;
    const style = document.createElement('style');
    style.textContent = '.more-item{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border:0;background:transparent;border-radius:7px;font-size:13px;color:var(--primary);cursor:pointer;text-align:left}.more-item:hover{background:var(--muted)}';
    root.querySelector('.modal').appendChild(style);
    try { if (window.lucide) lucide.createIcons({ nodes: [root] }); } catch (e) {}
    const close = () => closeModal();
    root.querySelector('.modal-backdrop').addEventListener('click', (e) => { if (e.target === e.currentTarget) close(); });
    root.querySelectorAll('.more-item').forEach(b => {
      b.addEventListener('click', () => {
        const act = b.dataset.act; close();
        if (act === 'export') exportJson();
        else if (act === 'import') $('#importJsonInput').click();
        else if (act === 'save') saveDraft();
        else if (act === 'load') loadDraft();
        else if (act === 'duplicate') duplicateInvoice();
        else if (act === 'reset') resetInvoice();
      });
    });
  });
}

/* ============================================================
   24. MOBILE SWITCHER
   ============================================================ */
function bindMobileSwitcher() {
  $$('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const view = btn.dataset.view;
      const sidebar = $('#sidebar');
      const preview = $('#previewArea');
      if (view === 'customize') {
        sidebar.classList.add('mobile-active');
        preview.classList.add('mobile-hidden');
      } else {
        sidebar.classList.remove('mobile-active');
        preview.classList.remove('mobile-hidden');
      }
    });
  });
}

/* ============================================================
   25. KEYBOARD SHORTCUTS
   ============================================================ */
function bindKeyboard() {
  document.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
    if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); redo(); return; }
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); saveDraft(); return; }
    if (mod && e.key.toLowerCase() === 'd' && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) { e.preventDefault(); duplicateInvoice(); return; }
    if (mod && e.key.toLowerCase() === 'p') { e.preventDefault(); generatePDF(); return; }
    if (e.key === 'Escape') { closeModal(); closeOnboarding(false); return; }
  });
}

/* ============================================================
   26. TOP NAV
   ============================================================ */
function bindTopNav() {
  $('#newInvoiceBtn').addEventListener('click', newInvoice);
  $('#duplicateBtn').addEventListener('click', duplicateInvoice);
  $('#undoBtn').addEventListener('click', undo);
  $('#redoBtn').addEventListener('click', redo);
  $('#helpBtn').addEventListener('click', () => startOnboarding(true));
  $('#downloadBtn').addEventListener('click', generatePDF);
  $('#saveDraftBtn').addEventListener('click', () => saveDraft());
  $('#loadDraftBtn').addEventListener('click', () => loadDraft());
  $('#exportJsonBtn').addEventListener('click', exportJson);
  $('#importJsonBtn').addEventListener('click', () => $('#importJsonInput').click());
  $('#importJsonInput').addEventListener('change', (e) => { if (e.target.files.length) importJson(e.target.files[0]); e.target.value = ''; });
  $('#resetBtn').addEventListener('click', resetInvoice);
}

/* ============================================================
   27. ONBOARDING WIZARD
   ============================================================ */
const onboardingSteps = [
  {
    icon: 'building-2',
    title: 'Step 1 — Add Your Business Details',
    desc: 'Enter your company name, email, phone, and address. This appears at the top of your invoice so your customer knows who is billing them.',
    example: '<b>Example:</b> Business Name = "Acme Studio LLC", Email = "hello@acme.com"'
  },
  {
    icon: 'user-round',
    title: 'Step 2 — Add Your Customer Details',
    desc: 'Fill in who you are billing. The Customer Name and Billing Address are the most important fields. Shipping address is optional.',
    example: '<b>Example:</b> Customer Name = "John Smith", Company = "Acme Corp"'
  },
  {
    icon: 'list',
    title: 'Step 3 — Add Products or Services',
    desc: 'Add each item you are billing for. Enter the name, quantity, and unit price. Discount and tax are optional percentages per item. Totals calculate automatically.',
    example: '<b>Example:</b> Item = "Website Development", Qty = 1, Price = 500'
  },
  {
    icon: 'palette',
    title: 'Step 4 — Customize Your Invoice',
    desc: 'Switch to the "Design" tab to upload your logo, pick a template, change colors, fonts, and page layout. Every change updates the preview instantly.',
    example: '<b>Tip:</b> Click "Design" tab at the top of the sidebar to explore 6 professional templates.'
  },
  {
    icon: 'download',
    title: 'Step 5 — Download Your PDF',
    desc: 'When you are happy with the invoice, click the green "Download PDF" button at the top right. Your work is also saved automatically in this browser.',
    example: '<b>Tip:</b> Use "Export JSON" in the Advanced tab to keep a backup file on your computer.'
  }
];
let onboardingStep = 0;

function startOnboarding(force = false) {
  if (!force && (prefs.onboarded || localStorage.getItem(ONBOARDED_KEY))) return;
  onboardingStep = 0;
  $('#onboardingOverlay').classList.remove('hidden');
  renderOnboardingStep();
}
function closeOnboarding(markDone = true) {
  $('#onboardingOverlay').classList.add('hidden');
  if (markDone) {
    prefs.onboarded = true;
    localStorage.setItem(ONBOARDED_KEY, '1');
    savePrefs();
  }
}
function renderOnboardingStep() {
  const step = onboardingSteps[onboardingStep];
  const content = $('#onboardingContent');
  content.innerHTML = `
    <div class="ob-icon-wrap"><i data-lucide="${step.icon}" class="w-7 h-7"></i></div>
    <div class="ob-title">${step.title}</div>
    <div class="ob-desc">${step.desc}</div>
    <div class="ob-example">${step.example}</div>
  `;
  // Update progress
  $$('.op-step').forEach((el, i) => {
    el.classList.remove('active', 'done');
    if (i < onboardingStep) el.classList.add('done');
    else if (i === onboardingStep) el.classList.add('active');
  });
  $$('.op-line').forEach((el, i) => {
    el.classList.toggle('done', i < onboardingStep);
  });
  // Buttons
  $('#onboardingBack').disabled = onboardingStep === 0;
  const next = $('#onboardingNext');
  next.innerHTML = onboardingStep === onboardingSteps.length - 1
    ? '<i data-lucide="check" class="w-4 h-4"></i> Start Creating'
    : 'Next <i data-lucide="arrow-right" class="w-4 h-4"></i>';
  if (window.lucide) lucide.createIcons({ nodes: [content, next] });
}
function bindOnboarding() {
  $('#onboardingSkip').addEventListener('click', () => closeOnboarding(true));
  $('#onboardingBack').addEventListener('click', () => {
    if (onboardingStep > 0) { onboardingStep--; renderOnboardingStep(); }
  });
  $('#onboardingNext').addEventListener('click', () => {
    if (onboardingStep < onboardingSteps.length - 1) { onboardingStep++; renderOnboardingStep(); }
    else { closeOnboarding(true); toast('Welcome!', 'You are ready to create your first invoice.', 'success', 4000); }
  });
}

/* ============================================================
   28. INIT
   ============================================================ */
function init() {
  loadPrefs();
  const hadDraft = localStorage.getItem(STORAGE_KEY);
  if (hadDraft) {
    try { state = mergeState(JSON.parse(hadDraft)); } catch (e) { state = defaultState(); }
  } else { state = defaultState(); }

  history = [clone(state)];
  historyIndex = 0;
  updateUndoRedoButtons();

  // Check CDN libs
  if (!window.jspdf) toast('PDF library missing', 'jsPDF did not load. PDF download will not work.', 'error', 5000);
  if (!window.html2canvas) toast('Capture library missing', 'html2canvas did not load. PDF download will not work.', 'error', 5000);
  if (!window.Sortable) toast('Drag library missing', 'SortableJS did not load. Drag-and-drop reordering is disabled.', 'error', 5000);

  renderPanels();
  rebindDataInputs();
  bindDataInputs();
  bindItemsList();
  bindAddItem();
  bindColumnConfig();
  bindTemplateGrid();
  bindColors();
  bindTypography();
  bindLayout();
  bindPositioning();
  bindVisibility();
  bindOrderList();
  bindCustomBlocks();
  bindLogo();
  bindPanels();
  bindTabs();
  bindSidebarSearch();
  bindZoom();
  bindMoreMenu();
  bindMobileSwitcher();
  bindKeyboard();
  bindTopNav();
  bindOnboarding();
  applyPanelPrefs();
  renderAll();
  setSaving('saved');

  if (window.lucide) lucide.createIcons();

  // On mobile, default to customize view
  if (window.matchMedia('(max-width: 768px)').matches) {
    const customizeBtn = document.querySelector('.seg-btn[data-view="customize"]');
    if (customizeBtn) customizeBtn.click();
  }

  // Show onboarding for first-time users (after a short delay so UI settles)
  if (!prefs.onboarded && !localStorage.getItem(ONBOARDED_KEY)) {
    setTimeout(() => startOnboarding(false), 600);
  } else if (!hadDraft) {
    setTimeout(() => toast('Welcome back', 'Edit any field — the preview updates live. Click Download PDF when ready.', 'info', 5000), 400);
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
window.addEventListener('load', () => { if (window.lucide) lucide.createIcons(); });

})();
