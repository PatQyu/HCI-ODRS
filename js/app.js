/* =========================================================================
   PUP ODRS Redesign — application
   A front-end prototype: a hash-routed single-page app. All data is simulated
   and kept in this browser's localStorage.

   Heuristic tags used in comments:  H1 … H10  (Nielsen's 10 usability heuristics)
   Problem tags used in comments:    P1 … P8   (problems identified in the HCI document)
   ========================================================================= */
'use strict';

/* ----------------------------- Utilities ------------------------------ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const peso = n => '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const plural = (n, w, p = w + 's') => `${n} ${n === 1 ? w : p}`;
const THIS_YEAR = new Date().getFullYear();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const fmtDate = d => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
const fmtDateTime = d => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
function addBusinessDays(date, n) {
  const d = new Date(date); let added = 0;
  while (added < n) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w !== 0 && w !== 6) added++; }
  return d;
}
function isoDate(d) { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }
function timeAgo(t) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 45) return 'just now';
  const m = Math.round(s / 60); if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} hr ago`;
  return fmtDate(t);
}

/* localStorage wrapper — every access guarded so the app still runs if storage is blocked */
const store = {
  get(k, d) { try { const v = localStorage.getItem('odrs:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('odrs:' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  del(k) { try { localStorage.removeItem('odrs:' + k); } catch { /* ignore */ } },
  clear() { try { Object.keys(localStorage).filter(k => k.startsWith('odrs:')).forEach(k => localStorage.removeItem(k)); } catch { /* ignore */ } },
};

/* ------------------------------- Icons -------------------------------- */
const ICONS = {
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  alert: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  right: '<polyline points="9 18 15 12 9 6"/>',
  left: '<polyline points="15 18 9 12 15 6"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
  printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  card: '<rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  package: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  keyboard: '<rect x="2" y="4" width="20" height="16" rx="2"/><line x1="6" y1="8" x2="6" y2="8"/><line x1="10" y1="8" x2="10" y2="8"/><line x1="14" y1="8" x2="14" y2="8"/><line x1="18" y1="8" x2="18" y2="8"/><line x1="6" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="18" y2="12"/><line x1="7" y1="16" x2="17" y2="16"/>',
  list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  type: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
};
const icon = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[n] || ''}</svg>`;
const LOGO = `<img class="brand-logo" src="assets/pup-logo.svg" alt="" width="38" height="38">`;

/* -------------------------------- State ------------------------------- */
const S = {
  registrar: store.get('registrar', null),
  accounts: store.get('accounts', null) || seedAccounts(),
  session: store.get('session', null),
  requests: store.get('requests', null) || seedRequests(),
  draft: store.get('draft', null),
  prefs: Object.assign({ textSize: 'md', contrast: false, reduceMotion: false, annotate: false }, store.get('prefs', {})),
  returnTo: null,
};
function save(...keys) { keys.forEach(k => store.set(k, S[k])); }
save('accounts', 'requests');
const me = () => S.accounts.find(a => a.email === S.session) || null;
const myRequests = () => S.requests.filter(r => r.owner === S.session).sort((a, b) => b.filed.localeCompare(a.filed));
const registrarOf = id => REGISTRARS.find(r => r.id === id);
const fullName = u => `${u.first} ${u.noMiddle || !u.middle ? '' : u.middle.charAt(0) + '. '}${u.last}`;
const initials = u => (u.first[0] + u.last[0]).toUpperCase();
const totals = items => {
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const copies = items.reduce((s, i) => s + i.qty, 0);
  return { subtotal, copies, stamp: copies * STAMP_FEE, total: subtotal + copies * STAMP_FEE };
};
const isActive = r => !['released', 'cancelled'].includes(r.status);
const needsAction = r => ['payment', 'ready'].includes(r.status);
const canCancel = r => ['payment', 'clearance'].includes(r.status);

function applyPrefs() {
  const h = document.documentElement;
  h.classList.toggle('ts-lg', S.prefs.textSize === 'lg');
  h.classList.toggle('ts-xl', S.prefs.textSize === 'xl');
  h.classList.toggle('hc', !!S.prefs.contrast);
  h.classList.toggle('reduce-motion', !!S.prefs.reduceMotion);
  h.classList.toggle('annotate', !!S.prefs.annotate);
}

/* ------------------------------ Toasts (H1) --------------------------- */
function toast(msg, { type = 'ok', action, timeout = 5000 } = {}) {
  const box = $('#toasts');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.setAttribute('role', type === 'err' ? 'alert' : 'status');
  t.innerHTML = `${icon(type === 'ok' ? 'check' : type === 'err' ? 'alert' : 'info')}<span class="msg">${msg}</span>
    ${action ? `<button class="t-act" type="button">${esc(action.label)}</button>` : ''}
    <button class="icon-btn" type="button" aria-label="Dismiss notification">${icon('x')}</button>`;
  const kill = () => t.remove();
  t.querySelector('.icon-btn').onclick = kill;
  if (action) t.querySelector('.t-act').onclick = () => { kill(); action.fn(); };
  box.append(t);
  while (box.children.length > 3) box.firstElementChild.remove();
  if (timeout) setTimeout(kill, action ? Math.max(timeout, 7000) : timeout);
}

/* ------------------------------ Modals -------------------------------- */
function modal({ title, body, actions = [], size = '', onMount }) {
  return new Promise(resolve => {
    const d = document.createElement('dialog');
    d.className = `modal ${size}`;
    d.setAttribute('aria-labelledby', 'm-title');
    d.innerHTML = `<div class="modal-head"><h2 id="m-title">${title}</h2>
        <button type="button" class="icon-btn" data-close aria-label="Close dialog">${icon('x')}</button></div>
      <div class="modal-body">${body}</div>
      ${actions.length ? `<div class="modal-foot">${actions.map((a, i) => `<button type="button" class="btn ${a.cls || 'btn-outline'}" data-i="${i}">${a.label}</button>`).join('')}</div>` : ''}`;
    document.body.append(d);
    let done = false;
    const close = v => { if (done) return; done = true; d.close(); d.remove(); resolve(v); };
    d.addEventListener('click', e => {
      if (e.target === d) return close(null);                // click on backdrop
      if (e.target.closest('[data-close]')) return close(null);
      const b = e.target.closest('[data-i]');
      if (b) {
        const a = actions[+b.dataset.i];
        if (a.onClick && a.onClick(d, close, b) === false) return;
        close(a.value ?? null);
      }
    });
    d.addEventListener('cancel', e => { e.preventDefault(); close(null); }); // Esc closes (H3)
    d.showModal();
    onMount?.(d, close);
  });
}
const confirmDialog = ({ title, message, confirm = 'Confirm', cancel = 'Go back', danger = false }) =>
  modal({ title, body: `<p>${message}</p>`, actions: [
    { label: cancel, cls: 'btn-outline', value: false },
    { label: confirm, cls: danger ? 'btn-danger' : 'btn-primary', value: true },
  ] }).then(v => v === true);

/* --------------------------- Form helpers ----------------------------- */
function field({ name, label, type = 'text', req = false, hint = '', value = '', ph = '', attrs = '', h = '' }) {
  const desc = [hint ? `${name}-hint` : '', `${name}-err`].filter(Boolean).join(' ');
  return `<div class="field" data-field="${name}" data-label="${esc(label)}" ${h ? `data-h="${h}"` : ''}>
    <label for="${name}">${esc(label)}${req ? '<span class="req" aria-hidden="true">*</span>' : ' <span class="opt">(optional)</span>'}</label>
    ${hint ? `<p class="hint" id="${name}-hint">${hint}</p>` : ''}
    <input id="${name}" name="${name}" type="${type}" value="${esc(value)}" ${ph ? `placeholder="${esc(ph)}"` : ''} ${req ? 'aria-required="true"' : ''} aria-describedby="${desc}" ${attrs}>
    <p class="err" id="${name}-err"></p>
  </div>`;
}
function passwordField({ name, label, hint = '', autocomplete = 'current-password', rules = false, ph = '' }) {
  return `<div class="field" data-field="${name}" data-label="${esc(label)}">
    <label for="${name}">${esc(label)}<span class="req" aria-hidden="true">*</span></label>
    ${hint ? `<p class="hint" id="${name}-hint">${hint}</p>` : ''}
    <div class="input-group">
      <input id="${name}" name="${name}" type="password" autocomplete="${autocomplete}" aria-required="true" aria-describedby="${hint ? name + '-hint ' : ''}${name}-err ${name}-caps" ${ph ? `placeholder="${ph}"` : ''}>
      <button type="button" class="reveal" data-reveal="${name}" aria-pressed="false" aria-label="Show password">${icon('eye')}<span>Show</span></button>
    </div>
    <p class="caps-warn" id="${name}-caps" role="status">${icon('alert')} Caps Lock is on</p>
    ${rules ? `<ul class="pw-rules" data-rules-for="${name}" aria-label="Password requirements">
      <li data-r="len">At least 8 characters</li><li data-r="num">At least 1 number</li>
      <li data-r="up">At least 1 uppercase letter</li><li data-r="low">At least 1 lowercase letter</li></ul>` : ''}
    <p class="err" id="${name}-err"></p>
  </div>`;
}
function selectField({ name, label, options, value = '', req = true, hint = '', placeholder = 'Choose one' }) {
  return `<div class="field" data-field="${name}" data-label="${esc(label)}">
    <label for="${name}">${esc(label)}${req ? '<span class="req" aria-hidden="true">*</span>' : ' <span class="opt">(optional)</span>'}</label>
    ${hint ? `<p class="hint" id="${name}-hint">${hint}</p>` : ''}
    <select id="${name}" name="${name}" aria-describedby="${hint ? name + '-hint ' : ''}${name}-err">
      <option value="">${esc(placeholder)}</option>
      ${options.map(o => `<option ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}
    </select>
    <p class="err" id="${name}-err"></p>
  </div>`;
}
function segField({ name, label, options, value = '', req = true, hint = '', h = '' }) {
  return `<fieldset class="field" data-field="${name}" data-label="${esc(label)}" ${h ? `data-h="${h}"` : ''}>
    <legend>${esc(label)}${req ? '<span class="req" aria-hidden="true">*</span>' : ''}</legend>
    ${hint ? `<p class="hint">${hint}</p>` : ''}
    <div class="seg">${options.map(o => {
      const [v, l, sub] = Array.isArray(o) ? o : [o, o];
      return `<label><input type="radio" name="${name}" value="${esc(v)}" ${String(v) === String(value) ? 'checked' : ''}><span>${esc(l)}${sub ? ` <small>${esc(sub)}</small>` : ''}</span></label>`;
    }).join('')}</div>
    <p class="err" id="${name}-err"></p>
  </fieldset>`;
}
/* Problem 7 fix: numeric values use a stepper (type or tap − / +) instead of long drop-downs. */
function stepperField({ name, label, value = '', min, max, req = true, hint = '', def = '', h = '' }) {
  return `<div class="field" data-field="${name}" data-label="${esc(label)}" ${h ? `data-h="${h}"` : ''}>
    <label for="${name}">${esc(label)}${req ? '<span class="req" aria-hidden="true">*</span>' : ' <span class="opt">(optional)</span>'}</label>
    ${hint ? `<p class="hint" id="${name}-hint">${hint}</p>` : ''}
    <div class="stepper">
      <button type="button" class="step-btn" data-step="-1" data-for="${name}" aria-label="Decrease ${esc(label)}">−</button>
      <input id="${name}" name="${name}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${esc(value)}" ${def ? `data-default="${def}"` : ''} aria-describedby="${hint ? name + '-hint ' : ''}${name}-err">
      <button type="button" class="step-btn" data-step="1" data-for="${name}" aria-label="Increase ${esc(label)}">+</button>
    </div>
    <p class="err" id="${name}-err"></p>
  </div>`;
}
function checkField({ name, label, checked = false, req = false, h = '' }) {
  return `<div class="field" data-field="${name}" data-label="${esc(label.replace(/<[^>]+>/g, ''))}" ${h ? `data-h="${h}"` : ''}>
    <label class="check"><input type="checkbox" id="${name}" name="${name}" ${checked ? 'checked' : ''} aria-describedby="${name}-err"><span>${label}${req ? '<span class="req" aria-hidden="true">*</span>' : ''}</span></label>
    <p class="err" id="${name}-err"></p>
  </div>`;
}

function stepInput(inp, delta) {
  if (inp.dataset.kind === 'sy') {
    const y = clamp(+inp.dataset.start + delta, +inp.dataset.min, +inp.dataset.max);
    inp.dataset.start = y; inp.value = `${y}–${y + 1}`;
  } else {
    const min = +inp.min, max = +inp.max;
    let v = parseInt(inp.value, 10);
    if (isNaN(v)) v = inp.dataset.default ? +inp.dataset.default : (delta > 0 ? min : max);
    else v += delta;
    inp.value = clamp(v, min, max);
  }
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  inp.dispatchEvent(new Event('change', { bubbles: true }));
  syncStepper(inp);
}
function syncStepper(inp) {
  const wrap = inp.closest('.stepper'); if (!wrap) return;
  const [dec, inc] = wrap.querySelectorAll('.step-btn');
  const sy = inp.dataset.kind === 'sy';
  const v = sy ? +inp.dataset.start : parseInt(inp.value, 10);
  const min = sy ? +inp.dataset.min : +inp.min, max = sy ? +inp.dataset.max : +inp.max;
  dec.disabled = !isNaN(v) && v <= min;
  inc.disabled = !isNaN(v) && v >= max;
}

const passChecks = v => ({ len: v.length >= 8, num: /\d/.test(v), up: /[A-Z]/.test(v), low: /[a-z]/.test(v) });
const passOk = v => Object.values(passChecks(v)).every(Boolean);

/* Validation rules — messages say what went wrong AND how to fix it (H9) */
const V = {
  loginEmail: v => !v ? 'Enter the email address you registered with.' : !EMAIL_RE.test(v) ? 'Enter a valid email address, like name@example.com.' : '',
  loginPw: v => !v ? 'Enter your password.' : '',
  email: (v, f, ctx) => !v ? 'Enter your email address.'
    : !EMAIL_RE.test(v) ? 'Enter a valid email address, like name@example.com.'
    : S.accounts.some(a => a.email.toLowerCase() === v.toLowerCase() && a.email !== ctx?.self) ? 'This email is already registered. Log in or reset your password instead.' : '',
  email2: (v, f) => !v ? 'Type your email address again to confirm it.' : v.toLowerCase() !== val(f, 'email').toLowerCase() ? 'The emails don’t match. Check both for typos.' : '',
  password: v => !v ? 'Create a password.' : !passOk(v) ? 'Your password doesn’t meet all the requirements listed below.' : '',
  password2: (v, f) => !v ? 'Type your password again to confirm it.' : v !== val(f, 'password') ? 'The passwords don’t match. Retype the same password.' : '',
  mobile: v => { const d = v.replace(/[\s-]/g, ''); return !d ? 'Enter your mobile number.' : !/^09\d{9}$/.test(d) ? 'Enter an 11-digit mobile number that starts with 09, like 0917 123 4567.' : ''; },
  phone: v => v && !/^[\d\s()+-]{7,15}$/.test(v) ? 'Use digits only, for example (02) 5335 1787.' : '',
  last: v => !v ? 'Enter your last name as it appeared while you were at PUP.' : '',
  first: v => !v ? 'Enter your first name.' : '',
  middle: (v, f) => !v && !val(f, 'noMiddle') ? 'Enter your middle name, or tick “I don’t have a middle name”.' : '',
  dob: v => {
    if (!v) return 'Enter your date of birth.';
    const d = new Date(v), age = (Date.now() - d) / 3.15576e10;
    if (isNaN(d)) return 'Enter a valid date.';
    if (d > new Date()) return 'Date of birth can’t be in the future.';
    if (age < 14) return 'Check the year — you must be at least 14 years old.';
    if (age > 100) return 'Check the year — the date looks too far in the past.';
    return '';
  },
  street: v => !v ? 'Enter your house number and street.' : '',
  brgy: v => !v ? 'Enter your barangay.' : '',
  city: v => !v ? 'Enter your city or municipality.' : '',
  province: v => !v ? 'Enter your province.' : '',
  zip: v => !v ? 'Enter your ZIP code.' : !/^\d{4}$/.test(v) ? 'Philippine ZIP codes have 4 digits, like 1016.' : '',
  status: v => !v ? 'Choose whether you have graduated.' : '',
  program: v => !v ? 'Choose your program from the list.' : '',
  yearAdmitted: v => !v ? 'Enter the year you were first admitted to PUP.' : (+v < 1960 || +v > THIS_YEAR) ? `Enter a year from 1960 to ${THIS_YEAR}.` : '',
  admittedAs: v => !v ? 'Choose how you were admitted.' : '',
  yearGraduated: (v, f) => {
    if (val(f, 'status') !== 'graduate') return '';
    if (!v) return 'Enter the year you graduated.';
    if (+v > THIS_YEAR) return `The year can’t be later than ${THIS_YEAR}.`;
    if (+v < +val(f, 'yearAdmitted')) return 'Year graduated can’t be earlier than the year you were admitted.';
    return '';
  },
  studentNo: v => v && !/^\d{4}-\d{5}-[A-Z]{2}-\d$/.test(v.toUpperCase()) ? 'Use the format 2024-00271-MN-0 (year, 5 digits, campus code, 1 digit).' : '',
  hsName: v => !v ? 'Enter the name of your high school.' : '',
  hsYear: (v, f) => !v ? 'Enter the year you graduated from high school.' : (+v < 1950 || +v > THIS_YEAR) ? `Enter a year from 1950 to ${THIS_YEAR}.` : (val(f, 'yearAdmitted') && +v > +val(f, 'yearAdmitted')) ? 'High school graduation should be on or before the year you were admitted to PUP.' : '',
  elemName: v => !v ? 'Enter the name of your elementary school.' : '',
  elemYear: (v, f) => !v ? 'Enter the year you graduated from elementary.' : (+v < 1940 || +v > THIS_YEAR) ? `Enter a year from 1940 to ${THIS_YEAR}.` : (val(f, 'hsYear') && +v >= +val(f, 'hsYear')) ? 'Elementary graduation should be before your high school graduation.' : '',
  firstAccount: v => !v ? 'Confirm that this is your only ODRS account.' : '',
  terms: v => !v ? 'You need to agree to the Terms of Use and Privacy Statement to create an account.' : '',
  currentPw: v => !v ? 'Enter your current password.' : v !== me()?.password ? 'That’s not your current password. Check Caps Lock and try again.' : '',
  newPw: (v) => !v ? 'Enter a new password.' : !passOk(v) ? 'Your new password doesn’t meet all the requirements listed below.' : v === me()?.password ? 'Your new password must be different from your current one.' : '',
  newPw2: (v, f) => !v ? 'Type your new password again.' : v !== val(f, 'newPw') ? 'The passwords don’t match. Retype the same new password.' : '',
  forgotEmail: v => !v ? 'Enter the email address you registered with.' : !EMAIL_RE.test(v) ? 'Enter a valid email address, like name@example.com.' : '',
};
function val(form, name) {
  const el = form.elements[name]; if (!el) return '';
  if (el instanceof RadioNodeList) return el.value;
  if (el.type === 'checkbox') return el.checked;
  return el.value.trim();
}
function showErr(form, name, msg) {
  const wrap = form.querySelector(`[data-field="${name}"]`);
  if (wrap) {
    wrap.classList.toggle('has-error', !!msg);
    const e = wrap.querySelector('.err');
    if (e) e.innerHTML = msg ? `${icon('alert')}<span>${esc(msg)}</span>` : '';
  }
  const el = form.elements[name]; if (!el) return;
  (el instanceof RadioNodeList ? [...el] : [el]).forEach(n => n.setAttribute('aria-invalid', msg ? 'true' : 'false'));
}
function check(form, name, ctx) {
  const fn = V[name], el = form.elements[name];
  if (!fn || !el) return '';
  const node = el instanceof RadioNodeList ? el[0] : el;
  if (node.disabled || node.closest('[hidden]')) { showErr(form, name, ''); return ''; }
  const msg = fn(val(form, name), form, ctx);
  showErr(form, name, msg);
  return msg;
}
function quietOk(form, name, ctx) {
  const fn = V[name], el = form.elements[name]; if (!fn || !el) return true;
  const node = el instanceof RadioNodeList ? el[0] : el;
  if (node.disabled || node.closest('[hidden]')) return true;
  return !fn(val(form, name), form, ctx);
}
/* Inline validation: on leaving a field that has content, and live while a field shows an error (H5, H9) */
function bindLiveValidation(form, ctx) {
  form.addEventListener('focusout', e => {
    // Skip when focus moves to a button: showing an error here would shift the
    // layout under the pointer and make the click miss. Submitting validates anyway.
    if (e.relatedTarget?.closest?.('button')) return;
    const n = e.target.name;
    if (n && V[n] && e.target.type !== 'radio' && e.target.type !== 'checkbox' && (e.target.value || e.target.closest('.has-error'))) check(form, n, ctx);
  });
  form.addEventListener('input', e => { const n = e.target.name; if (n && e.target.closest('.has-error')) check(form, n, ctx); });
  form.addEventListener('change', e => {
    const n = e.target.name; if (!n) return;
    if (['checkbox', 'radio'].includes(e.target.type) || e.target.tagName === 'SELECT') check(form, n, ctx);
  });
}
function validateAll(form, names, ctx) {
  return names.map(n => ({ name: n, msg: check(form, n, ctx) })).filter(e => e.msg);
}
function errorSummary(box, errs, form) {
  if (!errs.length) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = `<h2>${icon('alert')} Please fix ${plural(errs.length, 'problem')} to continue</h2>
    <ul>${errs.map(e => {
      const lbl = form.querySelector(`[data-field="${e.name}"]`)?.dataset.label || e.name;
      return `<li><button type="button" class="link-btn" data-focus="${e.name}">${esc(lbl)}: ${esc(e.msg)}</button></li>`;
    }).join('')}</ul>`;
  box.focus();
}
function focusField(name) {
  const el = document.querySelector(`[name="${CSS.escape(name)}"]`);
  if (!el) return;
  el.scrollIntoView({ behavior: S.prefs.reduceMotion ? 'auto' : 'smooth', block: 'center' });
  setTimeout(() => el.focus({ preventScroll: true }), 250);
}
function updatePwRules(input) {
  const list = document.querySelector(`[data-rules-for="${input.name}"]`); if (!list) return;
  const c = passChecks(input.value);
  $$('li', list).forEach(li => li.classList.toggle('ok', !!c[li.dataset.r]));
}

/* ------------------------------ Header -------------------------------- */
function renderHeader(route) {
  const u = me();
  const reg = registrarOf(S.registrar);
  const showChip = !u && reg && route !== '';
  const navItem = (href, ic, label, key, extra = '') =>
    `<a href="#/${href}" ${route === href ? 'aria-current="page"' : ''} ${extra}>${icon(ic)}${label}${key ? ` <kbd class="hide-sm" aria-hidden="true">${key}</kbd>` : ''}</a>`;

  $('#site-header').innerHTML = `
    <div class="container header-inner">
      <a class="brand" href="#/${u ? 'home' : (reg ? 'welcome' : '')}" aria-label="PUP ODRS home">
        ${LOGO}<span class="brand-text"><strong>Online Document Request</strong><small>Polytechnic University of the Philippines</small></span>
      </a>
      ${showChip ? `<a class="reg-chip" href="#/" data-h="H3" title="Change registrar">${icon('pin')}<span class="reg-label">${esc(reg.short)}</span><span class="chg">Change</span></a>` : ''}
      ${u ? `
        <div class="user-box">
          <span class="avatar" aria-hidden="true">${u.photo ? `<img src="${u.photo}" alt="">` : initials(u)}</span>
          <span class="user-name">${esc(u.first)} ${esc(u.last)}</span>
          <button type="button" class="btn btn-outline btn-sm" data-act="logout" data-h="P8 · H8">${icon('logout')}<span>Log out</span></button>
        </div>`
      : (route === '' ? `<nav class="header-actions" aria-label="Account"><a class="btn btn-ghost btn-sm" href="#/help">${icon('help')}Help</a></nav>` : `
        <nav class="header-actions" aria-label="Account" data-h="P1 · H7">
          <a class="btn btn-ghost btn-sm" href="#/help">${icon('help')}Help</a>
          ${route !== 'welcome' ? `<a class="btn btn-primary btn-sm" href="#/welcome">Log in</a>` : ''}
        </nav>`)}
    </div>
    ${u ? `<nav class="main-nav" aria-label="Main">
      <div class="container" data-h="P8 · H4 · H6">
        ${navItem('home', 'home', 'Home', 'H')}
        ${navItem('new', 'plus', 'New request', 'N')}
        ${navItem('requests', 'file', 'My requests', 'R')}
        ${navItem('profile', 'user', 'Profile', 'P')}
        ${navItem('settings', 'sliders', 'Settings', 'S')}
        ${navItem('help', 'help', 'Help', '?', 'class="nav-cta"')}
      </div></nav>` : ''}`;
}

function renderFooter() {
  $('#site-footer').innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div>
          <p><strong style="color:#fff">PUP Online Document Request System — redesign</strong><br>
          A student redesign made for a Human-Computer Interaction course. It is not the official ODRS: nothing you enter is sent anywhere, and all data stays in this browser.</p>
        </div>
        <div>
          <h2>Contact the Registrar</h2>
          <ul class="contact-list">
            <li>${icon('phone')}<span>5335-1787 local 285, 238, 389, 293, 740</span></li>
            <li>${icon('mail')}<span>registrar@pup.edu.ph</span></li>
            <li>${icon('pin')}<span>Ground Floor, South Wing, Main Building, PUP Main Campus, Sta. Mesa, Manila</span></li>
          </ul>
        </div>
        <div>
          <h2>Resources</h2>
          <ul>
            <li><a href="#/help">Help &amp; instructions</a></li>
            <li><a href="#/hci">Heuristic evaluation notes</a></li>
            <li><button type="button" class="link-btn" data-act="a11y">Accessibility options</button></li>
            <li><button type="button" class="link-btn" data-act="shortcuts">Keyboard shortcuts</button></li>
            <li><button type="button" class="link-btn" data-act="terms">Terms of Use</button> · <button type="button" class="link-btn" data-act="privacy">Privacy Statement</button></li>
          </ul>
        </div>
      </div>
      <div class="footer-note">
        <span>© ${THIS_YEAR} Polytechnic University of the Philippines · ODRS redesign prototype</span>
        <button type="button" class="link-btn" data-act="reset" style="color:#bfb6b4">Reset demo data</button>
      </div>
    </div>`;
}

/* ------------------------------ Router -------------------------------- */
function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, q] = h.split('?');
  const parts = path.split('/').filter(Boolean);
  return { name: parts[0] || '', param: parts[1], query: new URLSearchParams(q || '') };
}
const AUTH_ROUTES = ['home', 'new', 'requests', 'profile', 'settings'];
const ROUTES = {
  '': viewRegistrar, welcome: viewWelcome, register: viewRegister, forgot: viewForgot,
  help: viewHelp, hci: viewHci,
  home: viewHome, new: viewNew, requests: viewRequests, profile: viewProfile, settings: viewSettings,
};
let current = null, lastHash = location.hash, firstRender = true;

function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

function render() {
  const r = parseHash();
  // Redirects
  if (AUTH_ROUTES.includes(r.name) && !me()) {
    S.returnTo = location.hash;
    toast('Please log in to continue.', { type: 'info' });
    return go(S.registrar ? '#/welcome' : '#/');
  }
  if (me() && ['', 'welcome', 'register', 'forgot'].includes(r.name)) return go('#/home');
  if (['welcome', 'register'].includes(r.name) && !S.registrar) return go('#/');

  const view = (ROUTES[r.name] || viewNotFound)(r);
  current = view;
  document.title = `${view.title} · PUP ODRS`;
  renderHeader(r.name);
  const wrap = document.createElement('div');
  wrap.className = 'view';
  wrap.innerHTML = view.html;
  $('#main').replaceChildren(wrap);
  view.mount?.(wrap, r);
  $$('.stepper input', wrap).forEach(syncStepper);
  lastHash = location.hash;
  if (!view.keepScroll) window.scrollTo(0, 0);
  if (!firstRender && !view.noFocus) {
    const h1 = wrap.querySelector('h1');
    if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  }
  firstRender = false;
}

/* Guard against losing unsaved form input when navigating away (H5, H3) */
window.addEventListener('hashchange', async () => {
  if (current?.dirty?.()) {
    const target = location.hash;
    history.replaceState(null, '', lastHash);
    const ok = await confirmDialog({
      title: 'Leave this page?',
      message: 'You have changes that haven’t been saved. If you leave now, they will be lost.',
      confirm: 'Leave without saving', cancel: 'Stay on this page', danger: true,
    });
    if (!ok) return;
    current.dirty = null;
    location.hash = target;
    return;
  }
  render();
});
window.addEventListener('beforeunload', e => { if (current?.dirty?.()) { e.preventDefault(); e.returnValue = ''; } });

/* ----------------------- Global event delegation ---------------------- */
document.addEventListener('click', async e => {
  const step = e.target.closest('.step-btn');
  if (step) { const inp = document.getElementById(step.dataset.for); if (inp && !inp.disabled) stepInput(inp, +step.dataset.step); return; }

  const rev = e.target.closest('[data-reveal]');
  if (rev) {
    const inp = document.getElementById(rev.dataset.reveal);
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    rev.setAttribute('aria-pressed', String(show));
    rev.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    rev.innerHTML = `${icon(show ? 'eyeOff' : 'eye')}<span>${show ? 'Hide' : 'Show'}</span>`;
    return;
  }
  const f = e.target.closest('[data-focus]');
  if (f) { focusField(f.dataset.focus); return; }

  const skip = e.target.closest('[data-skip]');
  if (skip) { e.preventDefault(); $('#main').focus(); return; }

  const act = e.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  if (act === 'logout') return logout();
  if (act === 'a11y') return a11yDialog();
  if (act === 'shortcuts') return shortcutsDialog();
  if (act === 'terms') return modal({ title: 'Terms of Use', body: '<p>This is a prototype created for an HCI course. By using the official ODRS you agree to the PUP Online Services Terms of Use, which govern how requests are filed, paid for and released.</p><p class="muted small">Placeholder text for the prototype.</p>', actions: [{ label: 'Close', cls: 'btn-primary' }] });
  if (act === 'privacy') return modal({ title: 'Privacy Statement', body: '<p>PUP collects your personal and academic information only to verify your identity and process your document requests, in line with the Data Privacy Act of 2012 (RA 10173).</p><p class="muted small">In this prototype, all data stays in your browser’s local storage.</p>', actions: [{ label: 'Close', cls: 'btn-primary' }] });
  if (act === 'reset') {
    const ok = await confirmDialog({ title: 'Reset demo data?', message: 'This removes accounts, requests and drafts you created in this browser and restores the sample data. You will be logged out.', confirm: 'Reset data', danger: true });
    if (ok) { store.clear(); location.hash = '#/'; location.reload(); }
  }
});
document.addEventListener('input', e => {
  if (e.target.closest('.stepper')) syncStepper(e.target);
  if (e.target.type === 'password' || e.target.closest('.input-group')) updatePwRules(e.target);
  if (e.target.name === 'studentNo') { const p = e.target.selectionStart; e.target.value = e.target.value.toUpperCase(); e.target.setSelectionRange(p, p); }
});
/* Caps Lock warning on password fields (H5) */
document.addEventListener('keyup', e => {
  if (e.target.type === 'password' || e.target.closest?.('.input-group')) {
    const w = document.getElementById(e.target.id + '-caps');
    if (w && e.getModifierState) w.classList.toggle('show', e.getModifierState('CapsLock'));
  }
});

/* Keyboard shortcuts — accelerators for frequent users (H7) */
document.addEventListener('keydown', e => {
  if (e.target.closest('.stepper') && e.target.dataset.kind === 'sy' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault(); stepInput(e.target, e.key === 'ArrowUp' ? 1 : -1); return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest('input, textarea, select, [contenteditable], dialog')) return;
  const k = e.key;
  if (k === '/') { const s = $('[data-search]'); if (s) { e.preventDefault(); s.focus(); } return; }
  if (k === '?') { e.preventDefault(); shortcutsDialog(); return; }
  if (!me()) return;
  const map = { n: '#/new', r: '#/requests', h: '#/home', p: '#/profile', s: '#/settings' };
  if (map[k.toLowerCase()]) { e.preventDefault(); location.hash = map[k.toLowerCase()]; }
});

function logout() {
  if (current?.dirty?.()) {
    return confirmDialog({ title: 'Log out with unsaved changes?', message: 'Your unsaved changes on this page will be lost.', confirm: 'Log out', danger: true })
      .then(ok => { if (ok) { current.dirty = null; doLogout(); } });
  }
  doLogout();
}
function doLogout() {
  S.session = null; save('session');
  toast('You have been logged out. Any draft request is kept for your next visit.', { type: 'info' });
  go('#/welcome');
}

function shortcutsDialog() {
  modal({
    title: 'Keyboard shortcuts',
    body: `<p class="muted">Use these when you are not typing in a field.</p>
      <dl class="shortcut-list">
        <dt><kbd>N</kbd></dt><dd>Start a new request</dd>
        <dt><kbd>R</kbd></dt><dd>Go to My requests</dd>
        <dt><kbd>H</kbd></dt><dd>Go to Home</dd>
        <dt><kbd>P</kbd></dt><dd>Go to Profile</dd>
        <dt><kbd>S</kbd></dt><dd>Go to Settings</dd>
        <dt><kbd>/</kbd></dt><dd>Jump to the search box on the page</dd>
        <dt><kbd>Shift</kbd> + <kbd>?</kbd></dt><dd>Show this list</dd>
        <dt><kbd>Esc</kbd></dt><dd>Close a dialog</dd>
      </dl>`,
    actions: [{ label: 'Got it', cls: 'btn-primary' }],
  });
}

function a11yDialog() {
  const p = S.prefs;
  modal({
    title: 'Accessibility options',
    body: `<form id="a11y-form">
      ${segField({ name: 'textSize', label: 'Text size', options: [['md', 'Default'], ['lg', 'Large'], ['xl', 'Extra large']], value: p.textSize, req: false })}
      ${checkField({ name: 'contrast', label: 'High contrast text and borders', checked: p.contrast })}
      ${checkField({ name: 'reduceMotion', label: 'Reduce motion and animations', checked: p.reduceMotion })}
      ${checkField({ name: 'annotate', label: 'Show heuristic tags (for the HCI presentation)', checked: p.annotate })}
      <p class="small muted">Changes apply right away and are remembered on this device.</p></form>`,
    actions: [{ label: 'Done', cls: 'btn-primary' }],
    onMount(d) {
      d.querySelector('form').addEventListener('change', e => {
        const f = e.currentTarget;
        S.prefs = { textSize: val(f, 'textSize') || 'md', contrast: val(f, 'contrast'), reduceMotion: val(f, 'reduceMotion'), annotate: val(f, 'annotate') };
        save('prefs'); applyPrefs();
      });
    },
  });
}

/* ------------------------- Status components (H1, H2) ----------------- */
const statusBadge = s => `<span class="badge ${STATUS[s].cls}">${icon(STATUS[s].icon)}${STATUS[s].label}</span>`;
function tracker(req) {
  if (req.status === 'cancelled') return '';
  const idx = STAGES.indexOf(req.status);
  const allDone = req.status === 'released';
  return `<ol class="tracker" aria-label="Progress: step ${idx + 1} of ${STAGES.length}, ${STATUS[req.status].label}">
    ${STAGES.map((s, i) => {
      const cls = allDone || i < idx ? 'done' : i === idx ? 'current' : '';
      return `<li class="${cls}" ${i === idx ? 'aria-current="step"' : ''}><span class="dot">${cls === 'done' ? icon('check') : i + 1}</span><span class="t">${STATUS[s].short}</span></li>`;
    }).join('')}</ol>`;
}

/* ====================================================================== */
/*                                 VIEWS                                  */
/* ====================================================================== */

/* ---------- 1. Select registrar ---------- */
function viewRegistrar() {
  return {
    title: 'Choose your registrar',
    html: `<section class="container page">
      <div class="jumbo jumbo-center">
        ${LOGO.replace('brand-logo', 'jumbo-logo')}
        <p class="odrs-title"><b>O</b>nline <b>D</b>ocument <b>R</b>equest <b>S</b>ystem</p>
        <p class="muted" style="margin:0">Request, pay, monitor and claim your school records online.</p>
      </div>
      <div class="reg-panel" data-h="H1 · H2 · H6">
        <h1 class="reg-panel-head"><span>Step 1 of 2 · Select your registrar</span></h1>
        <ul class="registrar-list">
          ${REGISTRARS.map(r => `<li>
            <button type="button" class="registrar-card" data-reg="${r.id}" ${r.available ? '' : 'disabled'} aria-describedby="rg-${r.id}">
              <span class="reg-ico">${icon('pin')}</span>
              <span class="reg-text"><strong>${esc(r.name)}</strong><span id="rg-${r.id}">${esc(r.sub)}${r.available ? '' : ' · not yet available online'}</span></span>
              ${S.registrar === r.id ? '<span class="badge b-ok">Last used</span>' : ''}
              ${r.available ? `<span class="go">${icon('right')}</span>` : '<span class="badge b-muted">Launching soon</span>'}
            </button></li>`).join('')}
        </ul>
      </div>
      <p class="small muted center" style="max-width:560px;margin:16px auto 0" data-h="H10">Not sure? Bachelor’s degree students and graduates of PUP Sta. Mesa choose <strong>Main</strong>. <a href="#/help?s=registrar">Which registrar should I choose?</a></p>
    </section>`,
    mount(root) {
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-reg]'); if (!b) return;
        S.registrar = b.dataset.reg; save('registrar');
        go('#/welcome');
      });
    },
  };
}

/* ---------- 2. Welcome / login (P1 fix) ---------- */
function viewWelcome() {
  const reg = registrarOf(S.registrar);
  return {
    title: 'Log in',
    html: `<section class="container page">
      <div class="jumbo welcome-grid">
        <div>
          <p class="eyebrow">Step 2 of 2 · ${esc(reg.short)}</p>
          <h1>Request Documents Online</h1>
          <p class="lead">For students and graduates served by the ${esc(reg.name)}. Request, pay, monitor and claim your documents without lining up.</p>
          <ol class="steps-light" data-h="H2 · H10">
            <li><span class="num">1</span><div><h3>Document requesting</h3><p>Log in, pick your documents and submit — about 5 minutes. <a href="#/help?s=request">How it works</a></p></div></li>
            <li><span class="num">2</span><div><h3>Easy payment</h3><p>Pay online through Link.BizPortal or at the PUP Cashier. <a href="#/help?s=payment">Payment options</a></p></div></li>
            <li><span class="num">3</span><div><h3>Request monitoring</h3><p>Follow every stage of your request, then claim at the Releasing window. <a href="#/help?s=status">What each status means</a></p></div></li>
          </ol>
        </div>

        <div class="card card-pad login-card" data-h="P1 · H8">
          <h2>Log in to your account</h2>
          <p class="muted small">Use the email address you registered with.</p>
          <div class="alert alert-err" id="login-alert" role="alert" hidden></div>
          <form id="login" novalidate>
            ${field({ name: 'loginEmail', label: 'Email address', type: 'email', req: true, ph: 'name@example.com', attrs: 'autocomplete="username" spellcheck="false"' })}
            ${passwordField({ name: 'loginPw', label: 'Password' })}
            <p class="row between small" style="margin-top:-6px">
              <label class="check"><input type="checkbox" name="remember" checked> Keep me logged in</label>
              <a href="#/forgot">Forgot password?</a>
            </p>
            <button type="submit" class="btn btn-primary btn-lg btn-block">Log in</button>
          </form>
          <div class="divider">New to ODRS?</div>
          <a class="btn btn-outline btn-block" href="#/register">Create an account</a>
          <p class="small muted" style="margin:14px 0 0">By logging in you agree to the PUP Online Services <button type="button" class="link-btn" data-act="terms">Terms of Use</button> and <button type="button" class="link-btn" data-act="privacy">Privacy Statement</button>.</p>
        </div>
      </div>
    </section>`,
    mount(root) {
      const form = $('#login', root), alertBox = $('#login-alert', root);
      bindLiveValidation(form);
      form.addEventListener('submit', e => {
        e.preventDefault(); alertBox.hidden = true;
        const errs = validateAll(form, ['loginEmail', 'loginPw']);
        if (errs.length) return focusField(errs[0].name);
        const email = val(form, 'loginEmail'), pw = form.loginPw.value;
        const acc = S.accounts.find(a => a.email.toLowerCase() === email.toLowerCase());
        if (!acc) {
          alertBox.innerHTML = `${icon('alert')}<div><strong>We couldn’t find an account for ${esc(email)}.</strong> Check the spelling, or <a href="#/register">create an account</a>.</div>`;
          alertBox.hidden = false; return form.loginEmail.focus();
        }
        if (acc.password !== pw) {
          alertBox.innerHTML = `${icon('alert')}<div><strong>That password is incorrect.</strong> Check that Caps Lock is off and try again, or <a href="#/forgot">reset your password</a>.</div>`;
          alertBox.hidden = false; form.loginPw.select(); return form.loginPw.focus();
        }
        const btn = form.querySelector('button[type=submit]');
        btn.disabled = true; btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Logging in…';
        setTimeout(() => {
          S.session = acc.email; save('session');
          if (acc.registrar && acc.registrar !== S.registrar) { S.registrar = acc.registrar; save('registrar'); }
          toast(`Welcome back, ${esc(acc.first)}!`);
          const to = S.returnTo; S.returnTo = null;
          go(to || '#/home'); // P6 fix: land on the dashboard, not the profile
        }, 500);
      });
    },
  };
}

/* ---------- 3. Register (P2 + P3 fix: one centered vertical column) ---------- */
function viewRegister() {
  const reg = registrarOf(S.registrar);
  let submitted = false;
  const REQUIRED = ['email', 'email2', 'password', 'password2', 'mobile', 'last', 'first', 'middle', 'dob', 'street', 'brgy', 'city', 'province', 'zip', 'status', 'program', 'yearGraduated', 'yearAdmitted', 'admittedAs', 'hsName', 'hsYear', 'elemName', 'elemYear', 'firstAccount', 'terms'];
  const ALL = [...REQUIRED, 'phone', 'studentNo'];
  return {
    title: 'Create an account',
    dirty() { if (submitted) return false; const f = $('#reg'); return !!f && [...f.elements].some(el => (el.type === 'text' || el.type === 'email' || el.type === 'tel' || el.type === 'password' || el.type === 'date') && el.value.trim()); },
    html: `<section class="container slim page">
      <p class="eyebrow">New account · ${esc(reg.short)}</p>
      <h1>Create your ODRS account</h1>
      <p class="lead">You only need to do this once. Fields marked <span class="req">*</span> are required.</p>
      <div class="alert alert-info" style="margin-bottom:8px">${icon('info')}<div>You are registering under the <strong>${esc(reg.name)}</strong>. Wrong registrar? <a href="#/">Change it</a>.</div></div>

      <div class="form-progress" data-h="H1">
        <div class="row between"><span id="reg-progress-text">0 of ${REQUIRED.length} required items complete</span><span class="muted">Takes about 5 minutes</span></div>
        <div class="progress" role="progressbar" aria-labelledby="reg-progress-text" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="reg-progress" style="width:0%"></span></div>
      </div>

      <div class="error-summary" id="reg-errors" tabindex="-1" hidden data-h="H9"></div>

      <form id="reg" novalidate data-h="P2 · P3 · H4">
        <fieldset class="form-section">
          <legend><span class="sec-num">1</span>Account details</legend>
          ${field({ name: 'email', label: 'Email address', type: 'email', req: true, hint: 'Use your own personal email. Don’t use another student’s email — this is where we send updates about your requests.', attrs: 'autocomplete="email" spellcheck="false"', ph: 'name@example.com' })}
          ${field({ name: 'email2', label: 'Confirm email address', type: 'email', req: true, attrs: 'autocomplete="off" spellcheck="false"' })}
          ${passwordField({ name: 'password', label: 'Password', autocomplete: 'new-password', rules: true })}
          ${passwordField({ name: 'password2', label: 'Confirm password', autocomplete: 'new-password' })}
          ${field({ name: 'mobile', label: 'Mobile number', type: 'tel', req: true, hint: '11 digits, starts with 09', ph: '0917 123 4567', attrs: 'inputmode="numeric" autocomplete="tel"' })}
          ${field({ name: 'phone', label: 'Landline number', type: 'tel', ph: '(02) 5335 1787', attrs: 'autocomplete="tel"' })}
        </fieldset>

        <fieldset class="form-section">
          <legend><span class="sec-num">2</span>Personal information</legend>
          <p class="hint" style="margin-top:-8px">Enter your name exactly as it appeared while you were studying at PUP.</p>
          ${field({ name: 'last', label: 'Last name', req: true, attrs: 'autocomplete="family-name"' })}
          ${field({ name: 'first', label: 'First name', req: true, attrs: 'autocomplete="given-name"' })}
          <div class="field" data-field="middle" data-label="Middle name">
            <label for="middle">Middle name<span class="req" aria-hidden="true">*</span></label>
            <input id="middle" name="middle" type="text" autocomplete="additional-name" aria-describedby="middle-err">
            <label class="check inline"><input type="checkbox" name="noMiddle" id="noMiddle"> I don’t have a middle name</label>
            <p class="err" id="middle-err"></p>
          </div>
          ${field({ name: 'dob', label: 'Date of birth', type: 'date', req: true, attrs: `max="${isoDate(new Date())}" min="1920-01-01" autocomplete="bday"` })}
          <div class="label" style="margin-top:4px">Permanent address</div>
          ${field({ name: 'street', label: 'House no. and street', req: true, attrs: 'autocomplete="address-line1"', ph: 'e.g. 15 Eden St., Victoria Ville Subd.' })}
          <div class="field-row">
            ${field({ name: 'brgy', label: 'Barangay', req: true })}
            ${field({ name: 'city', label: 'City / Municipality', req: true, attrs: 'autocomplete="address-level2"' })}
          </div>
          <div class="field-row r3">
            ${field({ name: 'province', label: 'Province', req: true, attrs: 'autocomplete="address-level1"' })}
            ${field({ name: 'zip', label: 'ZIP code', req: true, attrs: 'inputmode="numeric" maxlength="4" autocomplete="postal-code"', ph: '1016' })}
          </div>
        </fieldset>

        <fieldset class="form-section">
          <legend><span class="sec-num">3</span>Educational information</legend>
          <div class="field"><span class="label">Registrar</span>
            <p style="margin:0">${esc(reg.name)} · <a href="#/">Change</a></p></div>
          ${segField({ name: 'status', label: 'Have you graduated from PUP?', options: [['undergrad', 'Not yet', 'still studying / unfinished'], ['graduate', 'Yes, I graduated']] })}
          ${selectField({ name: 'program', label: 'Program / course', options: PROGRAMS, placeholder: 'Choose your program', hint: 'If you shifted programs, choose your latest program.' })}
          <div id="grad-wrap" hidden>
            ${stepperField({ name: 'yearGraduated', label: 'Year graduated', min: 1960, max: THIS_YEAR, def: THIS_YEAR })}
          </div>
          <div class="field-row">
            ${stepperField({ name: 'yearAdmitted', label: 'Year admitted to PUP', min: 1960, max: THIS_YEAR, def: THIS_YEAR, h: 'P7' })}
          </div>
          ${segField({ name: 'admittedAs', label: 'Admitted as', options: ['Freshman', 'Transferee', 'Second courser'] })}
          ${field({ name: 'studentNo', label: 'Student number', hint: 'Format: 2024-00271-MN-0. You’ll find it on your registration form or ID.', ph: '2024-00271-MN-0', attrs: 'autocomplete="off" spellcheck="false" maxlength="15"' })}
          ${field({ name: 'hsName', label: 'High school graduated from', req: true })}
          ${stepperField({ name: 'hsYear', label: 'Year graduated from high school', min: 1950, max: THIS_YEAR, def: THIS_YEAR - 4 })}
          ${field({ name: 'elemName', label: 'Elementary school graduated from', req: true })}
          ${stepperField({ name: 'elemYear', label: 'Year graduated from elementary', min: 1940, max: THIS_YEAR, def: THIS_YEAR - 10 })}
        </fieldset>

        <fieldset class="form-section">
          <legend><span class="sec-num">4</span>Confirm and submit</legend>
          ${checkField({ name: 'firstAccount', label: 'This is my first and only ODRS account. <span class="muted">(Already have one? <a href="#/forgot">Recover it instead</a>.)</span>', req: true, h: 'H5' })}
          ${checkField({ name: 'terms', label: 'I have read and agree to the PUP Online Services <button type="button" class="link-btn" data-act="terms">Terms of Use</button> and <button type="button" class="link-btn" data-act="privacy">Privacy Statement</button>.', req: true })}
          <div class="row" style="margin-top:8px">
            <button type="submit" class="btn btn-primary btn-lg">Create account</button>
            <a href="#/welcome" class="btn btn-ghost">Cancel</a>
          </div>
        </fieldset>
      </form>
      <p class="muted small" style="margin-top:16px">Already have an account? <a href="#/welcome">Log in</a></p>
    </section>`,
    mount(root) {
      const form = $('#reg', root), errBox = $('#reg-errors', root);
      bindLiveValidation(form);
      const updateProgress = () => {
        const done = REQUIRED.filter(n => quietOk(form, n)).length;
        const pct = Math.round(done / REQUIRED.length * 100);
        $('#reg-progress', root).style.width = pct + '%';
        $('#reg-progress-text', root).textContent = `${done} of ${REQUIRED.length} required items complete`;
        $('.progress', root).setAttribute('aria-valuenow', pct);
      };
      form.addEventListener('input', updateProgress);
      form.addEventListener('change', e => {
        if (e.target.name === 'noMiddle') {
          form.middle.disabled = e.target.checked;
          if (e.target.checked) form.middle.value = '';
          check(form, 'middle');
        }
        if (e.target.name === 'status') $('#grad-wrap', root).hidden = e.target.value !== 'graduate';
        updateProgress();
      });
      form.addEventListener('submit', e => {
        e.preventDefault();
        const errs = validateAll(form, ALL);
        errorSummary(errBox, errs, form);
        if (errs.length) return;
        const acc = {
          email: val(form, 'email'), password: form.password.value,
          mobile: val(form, 'mobile').replace(/[\s-]/g, ''), phone: val(form, 'phone'),
          last: val(form, 'last'), first: val(form, 'first'), middle: val(form, 'middle'), noMiddle: val(form, 'noMiddle'),
          dob: val(form, 'dob'),
          address: { street: val(form, 'street'), brgy: val(form, 'brgy'), city: val(form, 'city'), province: val(form, 'province'), zip: val(form, 'zip') },
          registrar: S.registrar, status: val(form, 'status'), program: val(form, 'program'),
          yearAdmitted: +val(form, 'yearAdmitted'), admittedAs: val(form, 'admittedAs'),
          yearGraduated: val(form, 'status') === 'graduate' ? +val(form, 'yearGraduated') : '',
          studentNo: val(form, 'studentNo').toUpperCase(),
          hsName: val(form, 'hsName'), hsYear: +val(form, 'hsYear'), elemName: val(form, 'elemName'), elemYear: +val(form, 'elemYear'),
          photo: null, prefs: { emailNotif: true, smsNotif: false },
        };
        submitted = true;
        S.accounts.push(acc); S.session = acc.email; save('accounts', 'session');
        toast(`Account created. Welcome to ODRS, ${esc(acc.first)}!`);
        go('#/home');
      });
      updateProgress();
    },
  };
}

/* ---------- 4. Forgot password ---------- */
function viewForgot() {
  return {
    title: 'Reset your password',
    html: `<section class="container slim page">
      <a href="#/welcome" class="btn btn-ghost btn-sm" style="margin-left:-12px">${icon('left')}Back to log in</a>
      <h1 style="margin-top:12px">Reset your password</h1>
      <p class="lead">Enter the email address you registered with. We’ll send you a link to create a new password.</p>
      <div class="card card-pad" id="forgot-box">
        <form id="forgot" novalidate>
          ${field({ name: 'forgotEmail', label: 'Email address', type: 'email', req: true, ph: 'name@example.com', attrs: 'autocomplete="email" spellcheck="false"' })}
          <button type="submit" class="btn btn-primary">Send reset link</button>
        </form>
      </div>
      <div class="alert alert-info" style="margin-top:16px" data-h="H10">${icon('info')}<div><strong>No longer have access to that email?</strong> Visit the Registrar’s Office (Student Records Section – Receiving Window) with a valid ID to request an email update.</div></div>
    </section>`,
    mount(root) {
      const box = $('#forgot-box', root);
      const form = $('#forgot', root);
      bindLiveValidation(form);
      const sent = email => {
        let left = 60;
        box.innerHTML = `<div class="alert alert-ok" role="status">${icon('check')}<div><strong>Check your inbox.</strong> If an account exists for <strong>${esc(email)}</strong>, a reset link is on its way. It may take a few minutes — check your spam folder too.</div></div>
          <p class="row" style="margin-top:16px"><button type="button" class="btn btn-outline" id="resend" disabled>Resend link (<span id="cd">60</span>s)</button><a class="btn btn-ghost" href="#/welcome">Back to log in</a></p>`;
        const t = setInterval(() => {
          const cd = $('#cd'); if (!cd) return clearInterval(t);
          left--; cd.textContent = left;
          if (left <= 0) { clearInterval(t); const b = $('#resend'); b.disabled = false; b.textContent = 'Resend link'; b.onclick = () => { toast('Reset link sent again.'); sent(email); }; }
        }, 1000);
      };
      form.addEventListener('submit', e => {
        e.preventDefault();
        if (check(form, 'forgotEmail')) return form.forgotEmail.focus();
        const btn = form.querySelector('button'); btn.disabled = true; btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending…';
        setTimeout(() => sent(val(form, 'forgotEmail')), 700);
      });
    },
  };
}

/* ---------- 5. Home dashboard (P6 fix) ---------- */
function viewHome() {
  const u = me(), reqs = myRequests();
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const active = reqs.filter(isActive), unpaid = reqs.filter(r => r.status === 'payment'), ready = reqs.filter(r => r.status === 'ready');
  const attention = unpaid; // pickup info lives in Quick help
  const d = S.draft && S.draft.owner === u.email && Object.keys(S.draft.items || {}).length ? S.draft : null;
  const dItems = d ? Object.entries(d.items).map(([id, it]) => ({ ...DOC[id], qty: it.qty })) : [];

  return {
    title: 'Home',
    html: `<section class="container page">
      <div class="page-head">
        <div><p class="eyebrow">${esc(registrarOf(u.registrar)?.short || '')}</p><h1>${greet}, ${esc(u.first)}</h1>
        <p class="lead">${attention.length ? `You have ${plural(attention.length, 'request')} that ${attention.length === 1 ? 'needs' : 'need'} your action.` : active.length ? `You have ${plural(active.length, 'request')} in progress. Nothing needs your action right now.` : 'You have no requests in progress.'}</p></div>
      </div>

      <div class="stack">
        ${d ? `<div class="draft-card" data-h="H3 · H6">
          <div><strong>${icon('edit')} You have an unfinished request</strong>
          <p class="small">${plural(dItems.length, 'document')} selected · ${peso(totals(dItems).total)} · saved ${timeAgo(d.savedAt || Date.now())}</p></div>
          <div class="row"><button type="button" class="btn btn-ghost btn-sm" data-act-local="discard">Discard</button><a href="#/new" class="btn btn-primary btn-sm">Continue request</a></div>
        </div>` : ''}

        <div class="hero-cta" data-h="P6 · H7">
          <div><h2>Need a document?</h2><p>Transcripts, certifications, and CAV — submit a request in a few minutes.</p></div>
          <a class="btn btn-primary btn-lg" href="#/new">${icon('plus')}${d ? 'Start another request' : 'Start a new request'}</a>
        </div>

        <div class="stats" data-h="H1">
          <a class="card stat" href="#/requests?f=active"><span class="s-ico" style="background:var(--info-50);color:var(--info)">${icon('clock')}</span><span><span class="s-num">${active.length}</span><br><span class="s-lbl">In progress</span></span></a>
          <a class="card stat" href="#/requests?f=action"><span class="s-ico" style="background:var(--gold-50);color:var(--gold-700)">${icon('card')}</span><span><span class="s-num">${unpaid.length}</span><br><span class="s-lbl">Awaiting payment</span></span></a>
          <a class="card stat" href="#/requests?f=action"><span class="s-ico" style="background:var(--teal-50);color:var(--teal)">${icon('package')}</span><span><span class="s-num">${ready.length}</span><br><span class="s-lbl">Ready for pickup</span></span></a>
        </div>

        <div class="dash-grid">
          <div class="stack" style="margin-top:0">
            <div class="card">
              <div class="card-head"><h2>Needs your action</h2>${attention.length ? `<span class="badge b-gold">${attention.length}</span>` : ''}</div>
              ${attention.length ? `<ul class="attention">${attention.map(r => `<li>
                  <div class="a-text"><strong>${r.status === 'payment' ? 'Pay for request' : 'Claim your documents'} <span class="muted" style="font-weight:500">· ${r.id}</span></strong>
                  <span class="small muted">${esc(r.items.map(i => i.name).join(', '))}</span></div>
                  ${r.status === 'payment'
                    ? `<div class="row"><button type="button" class="btn btn-outline btn-sm" data-voucher="${r.id}">${icon('printer')}Voucher</button><button type="button" class="btn btn-primary btn-sm" data-pay="${r.id}">${icon('card')}Pay ${peso(totals(r.items).total)}</button></div>`
                    : `<a class="btn btn-outline btn-sm" href="#/help?s=claiming">How to claim</a>`}
                </li>`).join('')}</ul>`
              : `<div class="empty" style="padding:28px 20px">${icon('check')}<h3>You’re all caught up</h3><p class="small">Requests you still need to pay for will appear here.</p></div>`}
            </div>

            <div class="card">
              <div class="card-head"><h2>Recent requests</h2><a href="#/requests" class="small">View all (${reqs.length})</a></div>
              ${active.length ? active.slice(0, 3).map(r => `<div class="card-body" style="border-top:1px solid var(--line)">
                  <div class="req-head"><div><span class="req-no">${r.id}</span><p class="small muted" style="margin:0">${esc(r.items.map(i => i.name).join(', '))}</p></div>${statusBadge(r.status)}</div>
                  ${tracker(r)}
                  <p class="small" style="margin:0"><a href="#/requests?open=${r.id}">View details</a> · Estimated release ${fmtDate(r.release)}</p>
                </div>`).join('')
              : `<div class="empty">${icon('file')}<h3>No requests in progress</h3><p class="small">Your active requests and their progress will appear here.</p><a class="btn btn-primary btn-sm" href="#/new">Start a request</a></div>`}
            </div>
          </div>

          <aside class="stack" style="margin-top:0" aria-label="Help and information">
            <div class="card">
              <div class="card-head"><h2>Announcements</h2></div>
              <div class="notices notices-flat" data-h="P1 · H8">
                <details class="notice">
                  <summary><span class="dotico red">${icon('alert')}</span><span>Incomplete requests are deleted after 90 days</span><span class="more">More</span></summary>
                  <div class="notice-body">Requests with incomplete or invalid requirements are automatically deleted after <strong>90 days</strong> of non-compliance, without further notice.</div>
                </details>
                <details class="notice">
                  <summary><span class="dotico green">${icon('card')}</span><span>You can now pay online through Link.BizPortal</span><span class="more">More</span></summary>
                  <div class="notice-body">Open <strong>My requests</strong> and choose <strong>Pay online</strong>. Payments usually reflect within the day; Pesonet or cash options take 3–5 banking days. <a href="#/help?s=payment">Step-by-step guide</a></div>
                </details>
              </div>
            </div>
            <div class="card">
              <div class="card-head"><h2>Quick help</h2></div>
              <ul class="side-list" data-h="H10">
                <li><a href="#/help?s=request">${icon('book')}How to request a document${icon('right')}</a></li>
                <li><a href="#/help?s=payment">${icon('card')}Payment options${icon('right')}</a></li>
                <li><a href="#/help?s=status">${icon('info')}What does my status mean?${icon('right')}</a></li>
                <li><a href="#/help?s=claiming">${icon('package')}Claiming your documents${icon('right')}</a></li>
              </ul>
            </div>
            <div class="card card-pad">
              <h2 style="font-size:1rem">${icon('calendar')} Releasing hours</h2>
              <p class="small" style="margin:0">Tuesday – Friday · 8:00 AM – 5:00 PM<br>Saturday · 8:00 AM – 12:00 PM<br><span class="muted">Ground Floor, South Wing, Main Building</span></p>
            </div>
          </aside>
        </div>
      </div>
    </section>`,
    mount(root) {
      bindRequestActions(root);
      $('[data-act-local="discard"]', root)?.addEventListener('click', () => discardDraft(true));
    },
  };
}

function discardDraft(stay) {
  const backup = S.draft;
  S.draft = null; store.del('draft');
  toast('Draft discarded.', { type: 'info', action: { label: 'Undo', fn: () => { S.draft = backup; save('draft'); render(); toast('Draft restored.'); } } });
  if (stay) render(); else go('#/home');
}

/* ---------- 6. New request wizard ---------- */
function newDraft(u) {
  return {
    owner: u.email, step: 1, program: u.program,
    docsFor: u.status === 'graduate' ? 'Graduates' : 'Undergraduate students',
    sems: '', summers: 0, syStart: THIS_YEAR - 1, term: '',
    items: {}, purpose: '', purposeOther: '', payMethod: 'linkbiz', savedAt: null,
  };
}
function viewNew(r) {
  const done = r.query.get('done');
  if (done) return viewNewDone(done);
  const u = me();
  if (!S.draft || S.draft.owner !== u.email) S.draft = newDraft(u);
  const d = S.draft;
  d.program = u.program; // educational info is read-only here; it is edited in Profile
  d.docsFor = u.status === 'graduate' ? 'Graduates' : 'Undergraduate students';
  const STEPS = ['Academic details', 'Choose documents', 'Purpose & review'];
  const persist = () => {
    d.savedAt = Date.now(); save('draft');
    const el = $('#draft-status'); if (el) el.innerHTML = `${icon('check')} Draft saved ${timeAgo(d.savedAt)}`;
  };
  const stepper = `<ol class="wizard-steps" data-h="H1 · H3">${STEPS.map((s, i) => {
    const n = i + 1, cls = n < d.step ? 'done' : n === d.step ? 'current' : '';
    const inner = `<span class="n">${n < d.step ? icon('check') : n}</span><span class="lbl">${s}</span>`;
    return `<li class="${cls}" ${n === d.step ? 'aria-current="step"' : ''}>${n < d.step ? `<button type="button" data-goto="${n}" aria-label="Go back to step ${n}: ${s}">${inner}</button>` : inner}</li>`;
  }).join('')}</ol>`;

  let body = '';
  if (d.step === 1) body = `
    <div class="card card-pad">
      <div class="locked" data-h="H5 · H6">
        <dl class="review-dl">
          <dt>Program / course</dt><dd>${icon('lock')} ${esc(d.program)}</dd>
          <dt>Documents for</dt><dd>${icon('lock')} ${esc(d.docsFor)}</dd>
        </dl>
        <p class="hint" style="margin:10px 0 0">These come from your educational information and can’t be changed here. If they’re wrong, update them in your <a href="#/profile">Profile</a>.</p>
      </div>
      <div class="field-row" data-h="P7 · H5">
        ${stepperField({ name: 'sems', label: 'Semesters enrolled in PUP', value: d.sems, min: 1, max: 16, def: 1, hint: 'Count regular semesters only (1–16).' })}
        ${stepperField({ name: 'summers', label: 'Summer terms enrolled', value: d.summers, min: 0, max: 8, hint: 'Enter 0 if none.' })}
      </div>
      <div class="field-row">
        <div class="field" data-field="sy" data-label="Last school year attended" data-h="P7">
          <label for="sy">Last school year attended<span class="req" aria-hidden="true">*</span></label>
          <p class="hint" id="sy-hint">Use − / + or the arrow keys.</p>
          <div class="stepper">
            <button type="button" class="step-btn" data-step="-1" data-for="sy" aria-label="Previous school year">−</button>
            <input id="sy" name="sy" class="wide" type="text" readonly data-kind="sy" data-start="${d.syStart}" data-min="1980" data-max="${THIS_YEAR}" value="${d.syStart}–${d.syStart + 1}" aria-describedby="sy-hint">
            <button type="button" class="step-btn" data-step="1" data-for="sy" aria-label="Next school year">+</button>
          </div>
        </div>
        ${segField({ name: 'term', label: 'Last term attended', options: [['1st', '1st sem'], ['2nd', '2nd sem'], ['Summer', 'Summer']], value: d.term, h: 'P7 · H6' })}
      </div>
    </div>`;

  if (d.step === 2) body = `
    <div class="req-layout">
      <div>
        <div class="doc-toolbar" data-h="P7 · H7">
          <div class="search-box">${icon('search')}<input type="search" id="doc-q" name="doc-q" data-search placeholder="Search documents, e.g. transcript, GWA, CAV" aria-label="Search documents"><kbd aria-hidden="true">/</kbd></div>
          <div class="chips" role="group" aria-label="Filter by type">
            <button type="button" class="chip" data-cat="all" aria-pressed="true">All <span class="cnt">${DOCUMENTS.length}</span></button>
            ${DOC_CATEGORIES.map(c => `<button type="button" class="chip" data-cat="${c.id}" aria-pressed="false">${esc(c.label)} <span class="cnt">${DOCUMENTS.filter(x => x.cat === c.id).length}</span></button>`).join('')}
            <button type="button" class="chip" data-cat="selected" aria-pressed="false">${icon('check')}Selected <span class="cnt" id="sel-cnt">${Object.keys(d.items).length}</span></button>
          </div>
        </div>
        <p class="small muted" id="doc-count" aria-live="polite"></p>
        <ul class="doc-list" id="doc-list" data-h="H6 · H8"></ul>
        <p class="small muted" style="margin-top:12px">Processing time is in working days and may vary with the number of requests. Prices may change; the office may ask for additional payment when needed.</p>
      </div>
      <aside class="card summary" aria-labelledby="sum-h" data-h="H1">
        <div class="card-head"><h2 id="sum-h">Your request</h2><span class="badge" id="sum-count"></span></div>
        <div class="card-body" id="summary" aria-live="polite"></div>
      </aside>
    </div>`;

  if (d.step === 3) {
    const items = Object.entries(d.items).map(([id, it]) => ({ ...DOC[id], id, qty: it.qty, extra: it.extra }));
    const t = totals(items), maxDays = Math.max(...items.map(i => i.days));
    body = `
    <div class="req-layout">
      <div class="stack">
        <div class="card card-pad">
          <h2>Purpose</h2>
          ${selectField({ name: 'purpose', label: 'What will you use the documents for?', options: PURPOSES, value: d.purpose, placeholder: 'Choose a purpose' })}
          <div id="other-wrap" ${d.purpose === 'Other' ? '' : 'hidden'}>
            ${field({ name: 'purposeOther', label: 'Describe the purpose', req: true, value: d.purposeOther, ph: 'e.g. Requirement for a government scholarship' })}
          </div>
        </div>
        <div class="card card-pad">
          <h2>How will you pay?</h2>
          <fieldset class="field" data-field="payMethod" data-label="Payment method" style="margin:0" data-h="H2">
            <legend class="sr-only">Payment method</legend>
            <div class="choice-cards">
              <label class="choice"><input type="radio" name="payMethod" value="linkbiz" ${d.payMethod === 'linkbiz' ? 'checked' : ''}><span class="box"><strong>Online · Link.BizPortal</strong><small>Pay with a LANDBANK account, e-wallet or card. Usually posts within the day.</small></span></label>
              <label class="choice"><input type="radio" name="payMethod" value="cashier" ${d.payMethod === 'cashier' ? 'checked' : ''}><span class="box"><strong>In person · PUP Cashier</strong><small>Print your payment voucher and pay at the Cashier’s Office, Main Building.</small></span></label>
            </div>
            <p class="err" id="payMethod-err"></p>
          </fieldset>
        </div>
        <div class="card card-pad" data-h="H5">
          <div class="row between"><h2 style="margin:0">Review your details</h2></div>
          <dl class="review-dl" style="margin-top:12px">
            <dt>Program</dt><dd>${esc(d.program)}</dd>
            <dt>Documents for</dt><dd>${esc(d.docsFor)}</dd>
            <dt>Semesters / summers</dt><dd>${d.sems} semester${d.sems == 1 ? '' : 's'} · ${d.summers} summer${d.summers == 1 ? '' : 's'} <button type="button" class="link-btn small" data-goto="1">Edit</button></dd>
            <dt>Last term attended</dt><dd>${esc(d.term)}${d.term === 'Summer' ? '' : ' semester'}, S.Y. ${d.syStart}–${d.syStart + 1}</dd>
            <dt>Estimated release</dt><dd>${fmtDate(addBusinessDays(new Date(), maxDays))} <span class="muted small">(about ${maxDays} working days after payment)</span></dd>
          </dl>
          <div class="table-wrap" style="margin-top:16px">
            <table class="simple">
              <thead><tr><th>Document</th><th class="num">Qty</th><th class="num">Amount</th></tr></thead>
              <tbody>${items.map(i => `<tr><td>${esc(i.name)}${i.extra ? `<br><span class="small muted">For: ${esc(i.extra)}</span>` : ''}</td><td class="num">${i.qty}</td><td class="num">${peso(i.price * i.qty)}</td></tr>`).join('')}
                <tr><td colspan="2">Documentary stamp (${peso(STAMP_FEE)} × ${t.copies})</td><td class="num">${peso(t.stamp)}</td></tr></tbody>
              <tfoot><tr><th colspan="2">Total</th><th class="num" style="font-size:1rem;color:var(--ink)">${peso(t.total)}</th></tr></tfoot>
            </table>
          </div>
          <p style="margin-top:12px"><button type="button" class="link-btn" data-goto="2">Change documents</button></p>
          ${checkField({ name: 'confirm', label: 'I confirm that the information above is correct.', req: true })}
        </div>
      </div>
      <aside class="card summary" data-h="H10">
        <div class="card-head"><h2>What happens next</h2></div>
        <div class="card-body small">
          <ol class="next-steps">
            <li>You get a <strong>control number</strong> right after submitting.</li>
            <li id="pay-step">${d.payMethod === 'cashier' ? 'Print your payment voucher and pay at the PUP Cashier.' : 'Pay online through Link.BizPortal.'}</li>
            <li>Track each stage under <strong>My requests</strong>. We’ll email you when your documents are ready.</li>
            <li>Claim at the Releasing window with your claiming voucher and a valid ID.</li>
          </ol>
          <p class="muted" style="margin:0">You can cancel a request until clearance is complete.</p>
        </div>
      </aside>
    </div>`;
  }

  return {
    title: 'New request',
    html: `<section class="container page">
      <div class="page-head">
        <div><p class="eyebrow">New request · Step ${d.step} of 3</p><h1>${STEPS[d.step - 1]}</h1></div>
        <p class="draft-status" id="draft-status" aria-live="polite" data-h="H1 · H3">${d.savedAt ? `${icon('check')} Draft saved ${timeAgo(d.savedAt)}` : 'Your progress is saved automatically'}</p>
      </div>
      ${stepper}
      <div class="error-summary" id="wiz-errors" tabindex="-1" hidden></div>
      <form id="wizard" novalidate>
        ${body}
        <div class="wizard-foot" data-h="H3">
          <button type="button" class="btn btn-ghost" data-act-local="cancel">Cancel</button>
          <div class="row">
            ${d.step > 1 ? `<button type="button" class="btn btn-outline" data-goto="${d.step - 1}">${icon('left')}Back</button>` : ''}
            <button type="submit" class="btn btn-primary">${d.step < 3 ? `Continue${icon('right')}` : `${icon('check')}Submit request`}</button>
          </div>
        </div>
      </form>
    </section>`,
    mount(root) {
      const form = $('#wizard', root), errBox = $('#wiz-errors', root);
      bindLiveValidation(form);
      const clearIf = (name, ok) => {
        if (!ok) return;
        showErr(form, name, '');
        if (!errBox.hidden && !root.querySelector('.has-error')) { errBox.hidden = true; errBox.innerHTML = ''; }
      };

      root.addEventListener('click', async e => {
        const g = e.target.closest('[data-goto]');
        if (g) { d.step = +g.dataset.goto; persist(); return render(); }
        if (e.target.closest('[data-act-local="cancel"]')) {
          const choice = await modal({
            title: 'Leave this request?',
            body: '<p>Your selections are saved as a draft. You can come back to it any time from Home, or discard it.</p>',
            actions: [
              { label: 'Keep editing', cls: 'btn-ghost', value: null },
              { label: 'Discard draft', cls: 'btn-danger-ghost', value: 'discard' },
              { label: 'Save draft and leave', cls: 'btn-primary', value: 'keep' },
            ],
          });
          if (choice === 'keep') { persist(); toast('Draft saved. Continue any time from Home.'); go('#/home'); }
          if (choice === 'discard') discardDraft(false);
        }
      });

      /* Step 1 */
      if (d.step === 1) {
        form.addEventListener('input', e => {
          const n = e.target.name;
          if (n === 'sems') d.sems = e.target.value === '' ? '' : +e.target.value;
          if (n === 'summers') d.summers = e.target.value === '' ? '' : +e.target.value;
          if (n === 'sy') d.syStart = +e.target.dataset.start;
          if (['sems', 'summers', 'sy'].includes(n)) persist();
          if (n === 'sems') clearIf('sems', Number.isInteger(d.sems) && d.sems >= 1 && d.sems <= 16);
          if (n === 'summers') clearIf('summers', Number.isInteger(d.summers) && d.summers >= 0 && d.summers <= 8);
        });
        form.addEventListener('change', e => {
          const n = e.target.name;
          if (n === 'program') d.program = e.target.value;
          if (n === 'docsFor') d.docsFor = e.target.value;
          if (n === 'term') { d.term = e.target.value; clearIf('term', true); }
          persist();
        });
      }

      /* Step 2 */
      let cat = 'all', q = '';
      const listEl = $('#doc-list', root);
      const docRow = doc => {
        const it = d.items[doc.id];
        return `<li class="doc-row ${it ? 'selected' : ''}" data-doc="${doc.id}">
          <div class="doc-top">
            <label class="doc-check"><input type="checkbox" data-toggle ${it ? 'checked' : ''}><span>${esc(doc.name)}</span></label>
            <div class="doc-price">${peso(doc.price)}<small>${doc.unit || 'per copy'}</small></div>
          </div>
          ${doc.desc ? `<p class="doc-desc">${esc(doc.desc)}</p>` : ''}
          <div class="doc-meta"><span>${icon('clock')} About ${doc.days} working days</span><span>${esc(DOC_CATEGORIES.find(c => c.id === doc.cat).label)}</span></div>
          ${it ? `<div class="doc-opts">
            <div class="field"><label for="qty-${doc.id}">${doc.unit === 'per subject' ? 'Number of subjects' : 'Copies'}</label>
              <div class="stepper sm">
                <button type="button" class="step-btn" data-step="-1" data-for="qty-${doc.id}" aria-label="Fewer">−</button>
                <input id="qty-${doc.id}" type="number" inputmode="numeric" min="1" max="${doc.maxQty || 10}" value="${it.qty}" data-qty="${doc.id}">
                <button type="button" class="step-btn" data-step="1" data-for="qty-${doc.id}" aria-label="More">+</button>
              </div></div>
            ${doc.extra ? `<div class="field grow ${it.err ? 'has-error' : ''}" data-field="extra-${doc.id}" data-label="${esc(doc.extra.label)}"><label for="extra-${doc.id}">${esc(doc.extra.label)}<span class="req" aria-hidden="true">*</span></label>
              <input id="extra-${doc.id}" name="extra-${doc.id}" type="text" value="${esc(it.extra || '')}" placeholder="${esc(doc.extra.placeholder || '')}" data-extra="${doc.id}" aria-describedby="extra-${doc.id}-err">
              <p class="err" id="extra-${doc.id}-err">${it.err ? `${icon('alert')}<span>${esc(it.err)}</span>` : ''}</p></div>` : ''}
          </div>` : ''}
        </li>`;
      };
      const renderList = () => {
        const docs = DOCUMENTS.filter(x => (cat === 'all' || (cat === 'selected' ? d.items[x.id] : x.cat === cat)) && (x.name + ' ' + (x.desc || '')).toLowerCase().includes(q));
        listEl.innerHTML = docs.length ? docs.map(docRow).join('')
          : `<li class="empty">${icon('search')}<h3>No documents match${q ? ` “${esc(q)}”` : ''}</h3><p class="small">Try another word, or <button type="button" class="link-btn" data-clear>show all documents</button>.</p></li>`;
        $('#doc-count', root).textContent = `Showing ${plural(docs.length, 'document')}${q ? ` for “${q}”` : ''}`;
        $$('.stepper input', listEl).forEach(syncStepper);
      };
      const renderSummary = () => {
        const ids = Object.keys(d.items);
        const items = ids.map(id => ({ ...DOC[id], qty: d.items[id].qty }));
        const t = totals(items);
        $('#sel-cnt', root).textContent = ids.length;
        $('#sum-count', root).textContent = plural(ids.length, 'document');
        $('#summary', root).innerHTML = ids.length ? `
          <ul class="sum-list">${items.map(i => `<li><span class="nm">${esc(i.name)} <span class="muted">× ${i.qty}</span></span><span class="pr">${peso(i.price * i.qty)}</span>
            <button type="button" class="icon-btn" data-remove="${i.id}" aria-label="Remove ${esc(i.name)}">${icon('x')}</button></li>`).join('')}</ul>
          <div class="sum-line"><span>Subtotal</span><span>${peso(t.subtotal)}</span></div>
          <div class="sum-line"><span>Documentary stamp <span class="muted">(${peso(STAMP_FEE)} × ${t.copies})</span></span><span>${peso(t.stamp)}</span></div>
          <div class="sum-total"><span>Total</span><span>${peso(t.total)}</span></div>
          <p class="small muted" style="margin:10px 0 0">${icon('clock')} Estimated release: <strong>${fmtDate(addBusinessDays(new Date(), Math.max(...items.map(i => i.days))))}</strong></p>`
          : `<p class="muted small" style="margin:0">No documents selected yet. Tick the documents you need from the list.</p>`;
      };
      const rerenderRow = id => {
        const li = listEl.querySelector(`[data-doc="${id}"]`);
        if (!li) return renderList();
        li.outerHTML = docRow(DOC[id]);
        const nl = listEl.querySelector(`[data-doc="${id}"]`);
        $$('.stepper input', nl).forEach(syncStepper);
        return nl;
      };
      if (d.step === 2) {
        renderList(); renderSummary();
        $('#doc-q', root).addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); renderList(); });
        root.addEventListener('click', e => {
          const chip = e.target.closest('[data-cat]');
          if (chip) { cat = chip.dataset.cat; $$('[data-cat]', root).forEach(c => c.setAttribute('aria-pressed', String(c === chip))); renderList(); }
          if (e.target.closest('[data-clear]')) { q = ''; cat = 'all'; $('#doc-q', root).value = ''; $$('[data-cat]', root).forEach(c => c.setAttribute('aria-pressed', String(c.dataset.cat === 'all'))); renderList(); }
          const rm = e.target.closest('[data-remove]');
          if (rm) {
            const id = rm.dataset.remove, prev = d.items[id];
            delete d.items[id]; persist(); renderSummary(); cat === 'selected' ? renderList() : rerenderRow(id);
            toast(`Removed ${esc(DOC[id].name)}.`, { type: 'info', action: { label: 'Undo', fn: () => { d.items[id] = prev; persist(); renderSummary(); renderList(); } } });
          }
        });
        listEl.addEventListener('change', e => {
          if (!e.target.matches('[data-toggle]')) return;
          const id = e.target.closest('[data-doc]').dataset.doc;
          if (e.target.checked) d.items[id] = { qty: 1, extra: '' }; else delete d.items[id];
          persist(); renderSummary();
          if (cat === 'selected' && !e.target.checked) return renderList();
          const nl = rerenderRow(id);
          nl?.querySelector('[data-toggle]')?.focus();
          if (errBox && !errBox.hidden && Object.keys(d.items).length) errorSummary(errBox, [], form);
        });
        listEl.addEventListener('input', e => {
          const qid = e.target.dataset.qty, xid = e.target.dataset.extra;
          if (qid && d.items[qid]) {
            const v = parseInt(e.target.value, 10);
            if (!isNaN(v)) { d.items[qid].qty = clamp(v, 1, DOC[qid].maxQty || 10); persist(); renderSummary(); }
          }
          if (xid && d.items[xid]) {
            d.items[xid].extra = e.target.value; persist();
            if (e.target.value.trim()) { delete d.items[xid].err; e.target.closest('.field').classList.remove('has-error'); }
          }
        });
        listEl.addEventListener('focusout', e => {
          const qid = e.target.dataset.qty;
          if (qid && d.items[qid]) e.target.value = d.items[qid].qty; // snap invalid typed values back
        });
      }

      /* Step 3 */
      if (d.step === 3) {
        form.addEventListener('change', e => {
          const n = e.target.name;
          if (n === 'purpose') { d.purpose = e.target.value; $('#other-wrap', root).hidden = d.purpose !== 'Other'; clearIf('purpose', !!d.purpose); }
          if (n === 'confirm') clearIf('confirm', e.target.checked);
          if (n === 'payMethod') { d.payMethod = e.target.value; $('#pay-step', root).textContent = d.payMethod === 'cashier' ? 'Print your payment voucher and pay at the PUP Cashier.' : 'Pay online through Link.BizPortal.'; }
          persist();
        });
        form.addEventListener('input', e => { if (e.target.name === 'purposeOther') { d.purposeOther = e.target.value; persist(); clearIf('purposeOther', !!d.purposeOther.trim()); } });
      }

      /* Next / submit */
      form.addEventListener('submit', e => {
        e.preventDefault();
        let errs = [];
        if (d.step === 1) {
          const req = (name, ok, msg) => { showErr(form, name, ok ? '' : msg); if (!ok) errs.push({ name, msg }); };
          req('program', !!d.program, 'Choose your program from the list.');
          req('docsFor', !!d.docsFor, 'Choose who the documents are for.');
          req('sems', Number.isInteger(d.sems) && d.sems >= 1 && d.sems <= 16, 'Enter how many semesters you were enrolled, from 1 to 16.');
          req('summers', Number.isInteger(d.summers) && d.summers >= 0 && d.summers <= 8, 'Enter how many summer terms you took, from 0 to 8.');
          req('term', !!d.term, 'Choose the last term you attended.');
        }
        if (d.step === 2) {
          if (!Object.keys(d.items).length) errs.push({ name: 'doc-q', msg: 'Select at least one document to request.' });
          Object.entries(d.items).forEach(([id, it]) => {
            if (DOC[id].extra && !String(it.extra || '').trim()) { it.err = `Enter the ${DOC[id].extra.label.toLowerCase()}.`; errs.push({ name: `extra-${id}`, msg: it.err }); }
          });
          if (errs.length) { cat = 'all'; q = ''; $('#doc-q', root).value = ''; $$('[data-cat]', root).forEach(c => c.setAttribute('aria-pressed', String(c.dataset.cat === 'all'))); renderList(); }
        }
        if (d.step === 3) {
          const req = (name, ok, msg) => { showErr(form, name, ok ? '' : msg); if (!ok) errs.push({ name, msg }); };
          req('purpose', !!d.purpose, 'Choose what you will use the documents for.');
          if (d.purpose === 'Other') req('purposeOther', !!d.purposeOther.trim(), 'Describe the purpose of your request.');
          req('confirm', form.confirm.checked, 'Tick the box to confirm your details are correct.');
        }
        if (errs.length) {
          errBox.hidden = false;
          errBox.innerHTML = `<h2>${icon('alert')} Please fix ${plural(errs.length, 'problem')} to continue</h2><ul>${errs.map(x => `<li><button type="button" class="link-btn" data-focus="${x.name}">${esc(x.msg)}</button></li>`).join('')}</ul>`;
          errBox.focus();
          return;
        }
        if (d.step < 3) { d.step++; persist(); return render(); }
        submitRequest(form.querySelector('button[type=submit]'));
      });
    },
  };
}

function submitRequest(btn) {
  const d = S.draft, u = me();
  btn.disabled = true; btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Submitting…';
  setTimeout(() => {
    const now = new Date();
    const items = Object.entries(d.items).map(([id, it]) => ({ id, name: DOC[id].name, qty: it.qty, price: DOC[id].price, days: DOC[id].days, extra: it.extra || '' }));
    const ctrl = `${isoDate(now).replace(/-/g, '')}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const req = {
      id: ctrl, owner: u.email, registrar: u.registrar, filed: now.toISOString(), program: d.program, docsFor: d.docsFor,
      sems: d.sems, summers: d.summers, lastTerm: `${d.term}, S.Y. ${d.syStart}–${d.syStart + 1}`,
      purpose: d.purpose === 'Other' ? d.purposeOther.trim() : d.purpose, payMethod: d.payMethod,
      items, paid: false, status: 'payment', release: isoDate(addBusinessDays(now, Math.max(...items.map(i => i.days)))),
      clearance: [],
      thread: [{ at: now.toISOString(), by: 'System', title: 'Request submitted', body: d.payMethod === 'cashier' ? 'Waiting for payment. Print your payment voucher and pay at the PUP Cashier.' : 'Waiting for payment. Pay online through Link.BizPortal.' }],
    };
    S.requests.unshift(req); save('requests');
    S.draft = null; store.del('draft');
    go(`#/new?done=${ctrl}`);
  }, 900);
}

function viewNewDone(id) {
  const r = S.requests.find(x => x.id === id && x.owner === S.session);
  if (!r) return viewNotFound();
  const t = totals(r.items);
  return {
    title: 'Request submitted',
    html: `<section class="container narrow page center">
      <div class="success-mark">${icon('check')}</div>
      <h1>Your request has been submitted</h1>
      <p class="lead">Keep your control number. You’ll need it when you pay and when you claim your documents.</p>
      <div class="control-no" data-h="H1 · H6"><span id="ctrl">${r.id}</span><button type="button" class="icon-btn" data-copy aria-label="Copy control number">${icon('copy')}</button></div>
      <p class="muted small" style="margin-top:10px">Total due: <strong style="color:var(--ink)">${peso(t.total)}</strong> · Estimated release: <strong style="color:var(--ink)">${fmtDate(r.release)}</strong> (after payment)</p>
      <div class="card card-pad" style="margin-top:24px;text-align:left">
        <h2>What to do next</h2>
        <ol class="next-steps">
          ${r.payMethod === 'cashier'
            ? '<li><strong>Print your payment voucher</strong> and pay at the PUP Cashier’s Office (Main Building, Ground Floor, South Wing).</li>'
            : '<li><strong>Pay online</strong> through Link.BizPortal. Payments usually post within the day.</li>'}
          <li>Watch your request move through <strong>clearance</strong> and <strong>processing</strong> under My requests. We’ll email you at ${esc(r.owner)}.</li>
          <li>When the status says <strong>Ready for pickup</strong>, claim your documents at the Releasing window with a valid ID.</li>
        </ol>
        <div class="row">
          ${r.payMethod === 'cashier'
            ? `<button type="button" class="btn btn-primary" data-voucher="${r.id}">${icon('printer')}Print payment voucher</button><button type="button" class="btn btn-outline" data-pay="${r.id}">Pay online instead</button>`
            : `<button type="button" class="btn btn-primary" data-pay="${r.id}">${icon('card')}Pay ${peso(t.total)} online</button><button type="button" class="btn btn-outline" data-voucher="${r.id}">${icon('printer')}Payment voucher</button>`}
          <a class="btn btn-ghost" href="#/requests">Go to My requests</a>
        </div>
      </div>
    </section>`,
    mount(root) {
      bindRequestActions(root, () => go('#/requests'));
      $('[data-copy]', root).onclick = () => {
        const done = () => toast('Control number copied.');
        try { navigator.clipboard.writeText(r.id).then(done, () => toast(`Copy failed — your control number is ${r.id}.`, { type: 'err' })); }
        catch { toast(`Your control number is ${r.id}.`, { type: 'info' }); }
      };
    },
  };
}

/* ---------- 7. My requests ---------- */
function viewRequests(r) {
  const f = r.query.get('f') || 'all';
  const all = myRequests();
  const FILTERS = [
    ['all', 'All', all],
    ['action', 'Needs action', all.filter(needsAction)],
    ['active', 'In progress', all.filter(isActive)],
    ['done', 'Completed', all.filter(x => x.status === 'released')],
    ['cancelled', 'Cancelled', all.filter(x => x.status === 'cancelled')],
  ];
  const list = (FILTERS.find(x => x[0] === f) || FILTERS[0])[2];
  return {
    title: 'My requests',
    html: `<section class="container page">
      <div class="page-head">
        <div><h1>My requests</h1><p class="lead">Track every request from payment to release.</p></div>
        <a href="#/new" class="btn btn-primary">${icon('plus')}New request</a>
      </div>
      <nav class="tabs" aria-label="Filter requests" data-h="H7 · H8">
        ${FILTERS.map(([k, l, arr]) => `<a href="#/requests${k === 'all' ? '' : '?f=' + k}" ${k === f ? 'aria-current="page"' : ''}>${l} <span class="cnt">${arr.length}</span></a>`).join('')}
      </nav>
      ${list.length ? `<div class="search-box" style="max-width:420px;margin-bottom:16px">${icon('search')}<input type="search" id="req-q" data-search placeholder="Search by control number or document" aria-label="Search requests"><kbd aria-hidden="true">/</kbd></div>
      <p class="small muted" id="req-count" aria-live="polite"></p>` : ''}
      <div class="req-cards" id="req-cards">
        ${list.length ? list.map(reqCard).join('') : `<div class="card empty">${icon('file')}<h3>${f === 'all' ? 'You haven’t made any requests yet' : 'No requests here'}</h3><p class="small">${f === 'all' ? 'When you submit a request, you can follow its progress here.' : 'Try another tab to see your other requests.'}</p>${f === 'all' ? '<a class="btn btn-primary btn-sm" href="#/new">Start your first request</a>' : '<a class="btn btn-outline btn-sm" href="#/requests">Show all requests</a>'}</div>`}
      </div>
      <p class="small muted" style="margin-top:20px">${icon('info')} Not sure what a status means? <a href="#/help?s=status">See the status guide</a>.</p>
    </section>`,
    mount(root, route) {
      bindRequestActions(root);
      const qi = $('#req-q', root);
      const filter = () => {
        const q = qi.value.trim().toLowerCase(); let n = 0;
        $$('.req-card', root).forEach(c => { const show = c.dataset.search.includes(q); c.hidden = !show; if (show) n++; });
        $('#req-count', root).textContent = q ? `${plural(n, 'request')} match “${qi.value.trim()}”` : '';
      };
      qi?.addEventListener('input', filter);
      const open = route.query.get('open');
      if (open) { history.replaceState(null, '', '#/requests'); lastHash = '#/requests'; showDetails(open); }
    },
  };
}
function reqCard(r) {
  const t = totals(r.items);
  return `<article class="card req-card" data-search="${esc((r.id + ' ' + r.items.map(i => i.name).join(' ') + ' ' + r.purpose).toLowerCase())}" aria-labelledby="rq-${r.id}">
    <div class="req-head">
      <div><h2 class="req-no" id="rq-${r.id}">${r.id}</h2><p class="small muted" style="margin:2px 0 0">Filed ${fmtDate(r.filed)} · ${esc(r.purpose)}</p></div>
      ${statusBadge(r.status)}
    </div>
    <ul class="req-docs">${r.items.map(i => `<li>${esc(i.name)}${i.qty > 1 ? ` × ${i.qty}` : ''}</li>`).join('')}</ul>
    ${tracker(r)}
    <p class="status-note" data-h="H2">${icon('info')}<span>${r.status === 'cancelled' ? `Cancelled by ${esc(r.cancelledBy || 'the office')}. This request will not be processed.` : STATUS[r.status].desc}</span></p>
    <div class="req-foot">
      <dl class="req-facts">
        <div><dt>Total</dt><dd>${peso(t.total)}</dd></div>
        <div><dt>Payment</dt><dd>${r.paid ? '<span class="badge b-ok">' + icon('check') + 'Paid</span>' : r.status === 'cancelled' ? '<span class="badge b-muted">Not paid</span>' : '<span class="badge b-gold">Not paid yet</span>'}</dd></div>
        <div><dt>${r.status === 'released' ? 'Claimed' : 'Est. release'}</dt><dd>${r.status === 'cancelled' ? '—' : fmtDate(r.status === 'released' ? (r.claimed || r.release) : r.release)}</dd></div>
      </dl>
      <div class="row">
        ${canCancel(r) ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-cancel="${r.id}" data-h="H3">Cancel request</button>` : ''}
        <button type="button" class="btn btn-outline btn-sm" data-details="${r.id}">View details</button>
        ${r.status === 'payment' ? `<button type="button" class="btn btn-outline btn-sm" data-voucher="${r.id}">${icon('printer')}Voucher</button><button type="button" class="btn btn-primary btn-sm" data-pay="${r.id}">${icon('card')}Pay online</button>` : ''}
        ${r.status === 'ready' ? `<button type="button" class="btn btn-primary btn-sm" data-voucher="${r.id}" data-claim>${icon('printer')}Claiming voucher</button>` : ''}
      </div>
    </div>
  </article>`;
}

/* Shared request actions: pay, voucher, details, cancel (with undo) */
function bindRequestActions(root, afterPay) {
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-pay],[data-voucher],[data-details],[data-cancel]');
    if (!b) return;
    if (b.dataset.pay) payOnline(b.dataset.pay, afterPay);
    else if (b.dataset.voucher) showVoucher(b.dataset.voucher, b.hasAttribute('data-claim'));
    else if (b.dataset.details) showDetails(b.dataset.details);
    else if (b.dataset.cancel) cancelRequest(b.dataset.cancel);
  });
}
const findReq = id => S.requests.find(x => x.id === id && x.owner === S.session);

async function cancelRequest(id) {
  const r = findReq(id); if (!r) return;
  const ok = await confirmDialog({
    title: `Cancel request ${r.id}?`,
    message: `${r.paid ? 'Refunds for paid requests are handled at the Cashier’s Office. ' : ''}The Registrar will stop processing <strong>${esc(r.items.map(i => i.name).join(', '))}</strong>. You can undo this for a few seconds afterwards.`,
    confirm: 'Cancel request', cancel: 'Keep request', danger: true,
  });
  if (!ok) return;
  const prev = { status: r.status, thread: [...r.thread] };
  r.status = 'cancelled'; r.cancelledBy = 'You';
  r.thread.unshift({ at: new Date().toISOString(), by: 'You', title: 'Request cancelled', body: 'Cancelled by the requester.' });
  save('requests'); render();
  toast(`Request ${r.id} cancelled.`, { type: 'info', action: { label: 'Undo', fn: () => { Object.assign(r, prev); delete r.cancelledBy; save('requests'); render(); toast('Cancellation undone. Your request is active again.'); } } });
}

function payOnline(id, after) {
  const r = findReq(id); if (!r) return;
  const t = totals(r.items);
  modal({
    title: 'Pay online with Link.BizPortal',
    body: `<p>You’re paying for request <strong>${r.id}</strong>.</p>
      <div class="table-wrap"><table class="simple"><tbody>
        ${r.items.map(i => `<tr><td>${esc(i.name)} × ${i.qty}</td><td class="num">${peso(i.price * i.qty)}</td></tr>`).join('')}
        <tr><td>Documentary stamp</td><td class="num">${peso(t.stamp)}</td></tr>
        <tr><th>Total</th><th class="num" style="color:var(--ink);font-size:1rem">${peso(t.total)}</th></tr></tbody></table></div>
      <div class="alert alert-info" style="margin-top:14px">${icon('info')}<div class="small">On the real site you would be taken to LANDBANK’s Link.BizPortal to complete payment. <strong>In this prototype, payment is simulated.</strong></div></div>`,
    actions: [
      { label: 'Not now', cls: 'btn-ghost' },
      { label: `${icon('lock')} Pay ${peso(t.total)}`, cls: 'btn-primary', onClick(d, close, btn) {
        btn.disabled = true; btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Processing payment…';
        setTimeout(() => {
          r.paid = true; r.status = 'clearance';
          r.release = isoDate(addBusinessDays(new Date(), Math.max(...r.items.map(i => i.days))));
          r.thread.unshift({ at: new Date().toISOString(), by: 'Link.BizPortal', title: 'Payment posted', body: `Online payment of ${peso(t.total)} received. Your request moved to clearance.` });
          r.clearance = [{ office: 'Library', ok: true }, { office: 'Accounting Office', ok: true }, { office: 'Office of Student Services', ok: null }, { office: 'College / Department', ok: null }];
          save('requests'); close();
          toast(`Payment received for ${r.id}. Your request is now in clearance.`);
          after ? after() : render();
        }, 1300);
        return false;
      } },
    ],
  });
}

function voucherHtml(r, claim) {
  const u = me(), t = totals(r.items);
  return `<div class="voucher">
    <div class="voucher-head">${LOGO.replace('class="brand-logo"', '')}<div><h3>Polytechnic University of the Philippines</h3><div>Office of the University Registrar · ${claim ? 'Claiming voucher' : 'Payment voucher'}</div></div></div>
    <p><strong>Control no.:</strong> ${r.id} &nbsp; <strong>Date filed:</strong> ${fmtDate(r.filed)}<br>
    <strong>Name:</strong> ${esc(u.last.toUpperCase())}, ${esc(u.first.toUpperCase())} ${u.noMiddle ? '' : esc(u.middle.toUpperCase())}<br>
    <strong>Student no.:</strong> ${esc(u.studentNo || '—')} &nbsp; <strong>Program:</strong> ${esc(r.program)}</p>
    <table><thead><tr><th>Document</th><th class="num">Qty</th><th class="num">Amount</th></tr></thead><tbody>
      ${r.items.map(i => `<tr><td>${esc(i.name)}</td><td class="num">${i.qty}</td><td class="num">${peso(i.price * i.qty)}</td></tr>`).join('')}
      <tr><td>Documentary stamp</td><td class="num">${t.copies}</td><td class="num">${peso(t.stamp)}</td></tr>
      <tr><th colspan="2">Total</th><th class="num">${peso(t.total)}</th></tr></tbody></table>
    <p class="small">${claim ? 'Present this voucher and a valid ID at the Releasing window (Tue–Fri 8:00 AM–5:00 PM, Sat 8:00 AM–12:00 PM). Representatives must bring an authorization letter and IDs of both the requester and the representative.'
      : 'Pay at the PUP Cashier’s Office, Main Building, Ground Floor, South Wing. Keep your official receipt.'}</p>
  </div>`;
}
function showVoucher(id, claim) {
  const r = findReq(id); if (!r) return;
  modal({
    title: claim ? 'Claiming voucher' : 'Payment voucher', size: 'lg', body: voucherHtml(r, claim),
    actions: [{ label: 'Close', cls: 'btn-ghost' }, { label: `${icon('printer')} Print`, cls: 'btn-primary', onClick() {
      const pa = $('#print-area'); pa.innerHTML = voucherHtml(r, claim);
      document.body.classList.add('print-mode');
      const done = () => { document.body.classList.remove('print-mode'); pa.innerHTML = ''; window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      window.print();
      setTimeout(done, 1000);
      return false;
    } }],
  });
}

function showDetails(id) {
  const r = findReq(id);
  if (!r) return toast(`We couldn’t find request ${esc(id)}. It may have been removed.`, { type: 'err' });
  const t = totals(r.items);
  modal({
    title: `Request ${r.id}`, size: 'lg',
    body: `<div class="row between">${statusBadge(r.status)}<span class="small muted">Filed ${fmtDateTime(r.filed)}</span></div>
      ${tracker(r)}
      <p class="status-note">${icon('info')}<span>${r.status === 'cancelled' ? STATUS.cancelled.desc : STATUS[r.status].desc}</span></p>
      <h3 style="margin-top:18px">Requested documents</h3>
      <div class="table-wrap"><table class="simple"><thead><tr><th>Document</th><th class="num">Qty</th><th class="num">Amount</th><th>Tentative release</th></tr></thead><tbody>
        ${r.items.map(i => `<tr><td>${esc(i.name)}${i.extra ? `<br><span class="small muted">For: ${esc(i.extra)}</span>` : ''}</td><td class="num">${i.qty}</td><td class="num">${peso(i.price * i.qty)}</td><td>${r.status === 'cancelled' ? '—' : fmtDate(r.release)}</td></tr>`).join('')}
        <tr><td colspan="2">Documentary stamp</td><td class="num">${peso(t.stamp)}</td><td></td></tr>
        <tr><th colspan="2">Total</th><th class="num" style="color:var(--ink)">${peso(t.total)}</th><th>${r.paid ? '<span class="badge b-ok">Paid</span>' : '<span class="badge b-gold">Not paid</span>'}</th></tr>
      </tbody></table></div>
      <div class="grid-2" style="margin-top:18px">
        <div><h3>Details</h3><dl class="review-dl" style="grid-template-columns:130px 1fr;font-size:.9rem">
          <dt>Program</dt><dd>${esc(r.program)}</dd><dt>Documents for</dt><dd>${esc(r.docsFor)}</dd><dt>Purpose</dt><dd>${esc(r.purpose)}</dd>
          <dt>Payment</dt><dd>${r.payMethod === 'cashier' ? 'PUP Cashier' : 'Link.BizPortal (online)'}</dd></dl></div>
        <div><h3>Clearance</h3>${r.clearance?.length ? `<ul class="clear-list">${r.clearance.map(c => `<li>${c.ok === true ? `<span class="ok">${icon('check')}</span>` : c.ok === false ? `<span class="no">${icon('x')}</span>` : `<span class="muted">${icon('clock')}</span>`}${esc(c.office)}</li>`).join('')}</ul>`
          : `<p class="small muted">${r.status === 'cancelled' ? 'Not applicable.' : 'Clearance starts automatically after payment.'}</p>`}</div>
      </div>
      <h3 style="margin-top:18px">Activity</h3>
      <ul class="thread">${r.thread.map(x => `<li><div class="t-head"><span class="t-title">${esc(x.title)}</span><span>${fmtDateTime(x.at)}</span></div><p>${esc(x.body)}</p><p class="small muted">${esc(x.by)}</p></li>`).join('')}</ul>`,
    actions: [
      { label: 'Close', cls: 'btn-ghost' },
      ...(r.status === 'payment' ? [{ label: `${icon('card')} Pay online`, cls: 'btn-primary', onClick(d, close) { close(); payOnline(r.id); return false; } }] : []),
      ...(r.status === 'ready' ? [{ label: `${icon('printer')} Claiming voucher`, cls: 'btn-primary', onClick(d, close) { close(); showVoucher(r.id, true); return false; } }] : []),
    ],
  });
}

/* ---------- 8. Profile ---------- */
let profileEdit = null;
function viewProfile() {
  const u = me();
  const a = u.address;
  const PERSONAL = ['last', 'first', 'middle', 'dob', 'street', 'brgy', 'city', 'province', 'zip', 'email', 'mobile', 'phone'];
  const EDU = ['status', 'program', 'yearAdmitted', 'admittedAs', 'yearGraduated', 'studentNo', 'hsName', 'hsYear', 'elemName', 'elemYear'];
  let snapshot = '';
  const editBtn = sec => profileEdit ? '' : `<button type="button" class="btn btn-outline btn-sm" data-edit="${sec}">${icon('edit')}Edit</button>`;
  const personalView = `<dl class="dl">
      <dt>Full name</dt><dd>${esc(u.last)}, ${esc(u.first)} ${u.noMiddle ? '' : esc(u.middle)}</dd>
      <dt>Date of birth</dt><dd>${fmtDate(u.dob + 'T00:00')}</dd>
      <dt>Permanent address</dt><dd>${esc([a.street, a.brgy, a.city, a.province, a.zip].filter(Boolean).join(', '))}</dd>
      <dt>Email address</dt><dd>${esc(u.email)}</dd>
      <dt>Mobile number</dt><dd>${esc(u.mobile)}</dd>
      <dt>Landline</dt><dd>${esc(u.phone) || '<span class="muted">Not provided</span>'}</dd></dl>`;
  const personalForm = `<form id="pf" novalidate>
      <div class="error-summary" id="pf-errors" tabindex="-1" hidden></div>
      <div class="field-row">${field({ name: 'last', label: 'Last name', req: true, value: u.last })}${field({ name: 'first', label: 'First name', req: true, value: u.first })}</div>
      <div class="field" data-field="middle" data-label="Middle name">
        <label for="middle">Middle name<span class="req" aria-hidden="true">*</span></label>
        <input id="middle" name="middle" type="text" value="${esc(u.middle)}" ${u.noMiddle ? 'disabled' : ''} aria-describedby="middle-err">
        <label class="check inline"><input type="checkbox" name="noMiddle" ${u.noMiddle ? 'checked' : ''}> I don’t have a middle name</label>
        <p class="err" id="middle-err"></p></div>
      ${field({ name: 'dob', label: 'Date of birth', type: 'date', req: true, value: u.dob, attrs: `max="${isoDate(new Date())}"` })}
      ${field({ name: 'street', label: 'House no. and street', req: true, value: a.street })}
      <div class="field-row">${field({ name: 'brgy', label: 'Barangay', req: true, value: a.brgy })}${field({ name: 'city', label: 'City / Municipality', req: true, value: a.city })}</div>
      <div class="field-row r3">${field({ name: 'province', label: 'Province', req: true, value: a.province })}${field({ name: 'zip', label: 'ZIP code', req: true, value: a.zip, attrs: 'inputmode="numeric" maxlength="4"' })}</div>
      ${field({ name: 'email', label: 'Email address', type: 'email', req: true, value: u.email, hint: 'This is also the email you log in with.' })}
      <div class="field-row">${field({ name: 'mobile', label: 'Mobile number', type: 'tel', req: true, value: u.mobile, hint: '11 digits, starts with 09' })}${field({ name: 'phone', label: 'Landline number', type: 'tel', value: u.phone })}</div>
      <div class="row end"><button type="button" class="btn btn-ghost" data-cancel-edit>Cancel</button><button type="submit" class="btn btn-primary">Save changes</button></div>
    </form>`;
  const eduView = `<dl class="dl">
      <dt>Registrar</dt><dd>${esc(registrarOf(u.registrar)?.name || '')}</dd>
      <dt>Student number</dt><dd>${esc(u.studentNo) || '<span class="muted">Not provided</span>'}</dd>
      <dt>Status</dt><dd>${u.status === 'graduate' ? `Graduated (${u.yearGraduated})` : 'Undergraduate / not yet graduated'}</dd>
      <dt>Program</dt><dd>${esc(u.program)}</dd>
      <dt>Admitted</dt><dd>${u.yearAdmitted} · ${esc(u.admittedAs)}</dd>
      <dt>High school</dt><dd>${esc(u.hsName)} <span class="muted">(${u.hsYear})</span></dd>
      <dt>Elementary</dt><dd>${esc(u.elemName)} <span class="muted">(${u.elemYear})</span></dd></dl>`;
  const eduForm = `<form id="ef" novalidate>
      <div class="error-summary" id="ef-errors" tabindex="-1" hidden></div>
      ${field({ name: 'studentNo', label: 'Student number', value: u.studentNo, hint: 'Format: 2024-00271-MN-0', attrs: 'maxlength="15"' })}
      ${segField({ name: 'status', label: 'Have you graduated from PUP?', options: [['undergrad', 'Not yet'], ['graduate', 'Yes, I graduated']], value: u.status })}
      <div id="grad-wrap" ${u.status === 'graduate' ? '' : 'hidden'}>${stepperField({ name: 'yearGraduated', label: 'Year graduated', value: u.yearGraduated, min: 1960, max: THIS_YEAR, def: THIS_YEAR })}</div>
      ${selectField({ name: 'program', label: 'Program / course', options: PROGRAMS, value: u.program })}
      ${stepperField({ name: 'yearAdmitted', label: 'Year admitted to PUP', value: u.yearAdmitted, min: 1960, max: THIS_YEAR })}
      ${segField({ name: 'admittedAs', label: 'Admitted as', options: ['Freshman', 'Transferee', 'Second courser'], value: u.admittedAs })}
      ${field({ name: 'hsName', label: 'High school graduated from', req: true, value: u.hsName })}
      ${stepperField({ name: 'hsYear', label: 'Year graduated from high school', value: u.hsYear, min: 1950, max: THIS_YEAR })}
      ${field({ name: 'elemName', label: 'Elementary school graduated from', req: true, value: u.elemName })}
      ${stepperField({ name: 'elemYear', label: 'Year graduated from elementary', value: u.elemYear, min: 1940, max: THIS_YEAR })}
      <div class="row end"><button type="button" class="btn btn-ghost" data-cancel-edit>Cancel</button><button type="submit" class="btn btn-primary">Save changes</button></div>
    </form>`;

  return {
    title: 'Profile',
    dirty() { const f = $('#pf') || $('#ef'); return !!f && new URLSearchParams(new FormData(f)).toString() !== snapshot; },
    html: `<section class="container page">
      <div class="page-head"><div><h1>Profile</h1><p class="lead">Your personal and school information. It is used to find your records.</p></div></div>
      <div class="profile-grid">
        <div class="card card-pad center">
          <div class="avatar-lg">${u.photo ? `<img src="${u.photo}" alt="Your profile photo">` : initials(u)}</div>
          <h2 style="font-size:1.1rem;margin-bottom:2px">${esc(fullName(u))}</h2>
          <p class="small muted">${esc(u.studentNo || 'No student number')}</p>
          <label class="btn btn-outline btn-sm" for="photo">${icon('upload')}${u.photo ? 'Change photo' : 'Upload photo'}</label>
          <input type="file" id="photo" accept="image/png,image/jpeg" class="sr-only" aria-describedby="photo-hint">
          <p class="small muted" id="photo-hint" style="margin-top:8px">JPG or PNG, up to 5 MB. Use a clear, front-facing photo.</p>
          ${u.photo ? '<button type="button" class="link-btn small" data-rm-photo>Remove photo</button>' : ''}
        </div>
        <div class="stack" style="margin-top:0">
          <section class="card" aria-labelledby="pi-h">
            <div class="card-head"><h2 id="pi-h">Personal information</h2>${editBtn('personal')}</div>
            <div class="card-body">${profileEdit === 'personal' ? personalForm : personalView}</div>
          </section>
          <section class="card" aria-labelledby="ei-h">
            <div class="card-head"><h2 id="ei-h">Educational information</h2>${editBtn('edu')}</div>
            <div class="card-body">${profileEdit === 'edu' ? eduForm : eduView}</div>
          </section>
        </div>
      </div>
    </section>`,
    keepScroll: !!profileEdit,
    mount(root) {
      root.addEventListener('click', async e => {
        const ed = e.target.closest('[data-edit]');
        if (ed) { profileEdit = ed.dataset.edit; render(); const f = $('#pf') || $('#ef'); f?.closest('section').scrollIntoView({ block: 'start' }); f?.querySelector('input:not([disabled])')?.focus(); return; }
        if (e.target.closest('[data-cancel-edit]')) {
          if (current.dirty() && !(await confirmDialog({ title: 'Discard your changes?', message: 'The changes you made in this section will not be saved.', confirm: 'Discard changes', cancel: 'Keep editing', danger: true }))) return;
          profileEdit = null; current.dirty = null; return render();
        }
        if (e.target.closest('[data-rm-photo]')) {
          const prev = u.photo; u.photo = null; save('accounts'); render();
          toast('Photo removed.', { type: 'info', action: { label: 'Undo', fn: () => { u.photo = prev; save('accounts'); render(); } } });
        }
      });
      $('#photo', root).addEventListener('change', e => {
        const file = e.target.files[0]; if (!file) return;
        if (!['image/jpeg', 'image/png'].includes(file.type)) return toast('That file type isn’t supported. Choose a JPG or PNG image.', { type: 'err' });
        if (file.size > 5 * 1024 * 1024) return toast(`That image is ${(file.size / 1048576).toFixed(1)} MB. Choose one that is 5 MB or smaller.`, { type: 'err' });
        const img = new Image(), url = URL.createObjectURL(file);
        img.onload = () => {
          const c = document.createElement('canvas'), s = 240, m = Math.min(img.width, img.height);
          c.width = c.height = s;
          c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, s, s);
          u.photo = c.toDataURL('image/jpeg', 0.85); URL.revokeObjectURL(url);
          save('accounts'); render(); toast('Profile photo updated.');
        };
        img.onerror = () => toast('We couldn’t read that image. Try a different file.', { type: 'err' });
        img.src = url;
      });

      const pf = $('#pf', root), ef = $('#ef', root);
      const form = pf || ef;
      if (form) snapshot = new URLSearchParams(new FormData(form)).toString();
      if (pf) {
        const ctx = { self: u.email };
        bindLiveValidation(pf, ctx);
        pf.addEventListener('change', e => { if (e.target.name === 'noMiddle') { pf.middle.disabled = e.target.checked; if (e.target.checked) pf.middle.value = ''; check(pf, 'middle'); } });
        pf.addEventListener('submit', e => {
          e.preventDefault();
          const errs = validateAll(pf, PERSONAL, ctx);
          errorSummary($('#pf-errors', root), errs, pf);
          if (errs.length) return;
          const oldEmail = u.email, newEmail = val(pf, 'email');
          Object.assign(u, { last: val(pf, 'last'), first: val(pf, 'first'), middle: val(pf, 'middle'), noMiddle: val(pf, 'noMiddle'), dob: val(pf, 'dob'), mobile: val(pf, 'mobile').replace(/[\s-]/g, ''), phone: val(pf, 'phone'), email: newEmail,
            address: { street: val(pf, 'street'), brgy: val(pf, 'brgy'), city: val(pf, 'city'), province: val(pf, 'province'), zip: val(pf, 'zip') } });
          if (oldEmail !== newEmail) { S.requests.forEach(r => { if (r.owner === oldEmail) r.owner = newEmail; }); if (S.draft?.owner === oldEmail) { S.draft.owner = newEmail; save('draft'); } S.session = newEmail; save('requests', 'session'); }
          save('accounts'); profileEdit = null; current.dirty = null; render();
          toast(oldEmail !== newEmail ? `Personal information saved. Log in with ${esc(newEmail)} from now on.` : 'Personal information saved.');
        });
      }
      if (ef) {
        bindLiveValidation(ef);
        ef.addEventListener('change', e => { if (e.target.name === 'status') $('#grad-wrap', root).hidden = e.target.value !== 'graduate'; });
        ef.addEventListener('submit', e => {
          e.preventDefault();
          const errs = validateAll(ef, EDU);
          errorSummary($('#ef-errors', root), errs, ef);
          if (errs.length) return;
          Object.assign(u, { studentNo: val(ef, 'studentNo').toUpperCase(), status: val(ef, 'status'), program: val(ef, 'program'), yearAdmitted: +val(ef, 'yearAdmitted'), admittedAs: val(ef, 'admittedAs'),
            yearGraduated: val(ef, 'status') === 'graduate' ? +val(ef, 'yearGraduated') : '', hsName: val(ef, 'hsName'), hsYear: +val(ef, 'hsYear'), elemName: val(ef, 'elemName'), elemYear: +val(ef, 'elemYear') });
          save('accounts'); profileEdit = null; current.dirty = null; render();
          toast('Educational information saved.');
        });
      }
    },
  };
}

/* ---------- 9. Settings ---------- */
function viewSettings() {
  const u = me(); u.prefs = u.prefs || { emailNotif: true, smsNotif: false };
  const p = S.prefs;
  return {
    title: 'Settings',
    dirty() { const f = $('#pw'); return !!f && [...f.querySelectorAll('input')].some(i => i.value); },
    html: `<section class="container narrow page">
      <div class="page-head"><div><h1>Settings</h1><p class="lead">Manage your password, notifications and display preferences.</p></div></div>
      <div class="stack">
        <section class="card" aria-labelledby="pw-h">
          <div class="card-head"><h2 id="pw-h">${icon('lock')} Change password</h2></div>
          <div class="card-body">
            <div class="error-summary" id="pw-errors" tabindex="-1" hidden></div>
            <form id="pw" novalidate style="max-width:420px">
              ${passwordField({ name: 'currentPw', label: 'Current password' })}
              ${passwordField({ name: 'newPw', label: 'New password', autocomplete: 'new-password', rules: true })}
              ${passwordField({ name: 'newPw2', label: 'Confirm new password', autocomplete: 'new-password' })}
              <button type="submit" class="btn btn-primary">Update password</button>
            </form>
          </div>
        </section>
        <section class="card" aria-labelledby="nt-h">
          <div class="card-head"><h2 id="nt-h">${icon('bell')} Notifications</h2><span class="small muted" id="nt-saved" aria-live="polite"></span></div>
          <div class="card-body">
            <form id="nt">
              ${checkField({ name: 'emailNotif', label: `Email me when my request status changes <span class="muted">(${esc(u.email)})</span>`, checked: u.prefs.emailNotif })}
              ${checkField({ name: 'smsNotif', label: `Text me when my documents are ready <span class="muted">(${esc(u.mobile)})</span>`, checked: u.prefs.smsNotif })}
            </form>
          </div>
        </section>
        <section class="card" aria-labelledby="ac-h">
          <div class="card-head"><h2 id="ac-h">${icon('type')} Display &amp; accessibility</h2><span class="small muted" id="ac-saved" aria-live="polite"></span></div>
          <div class="card-body">
            <form id="ac" data-h="H7">
              ${segField({ name: 'textSize', label: 'Text size', options: [['md', 'Default'], ['lg', 'Large'], ['xl', 'Extra large']], value: p.textSize, req: false })}
              ${checkField({ name: 'contrast', label: 'High contrast text and borders', checked: p.contrast })}
              ${checkField({ name: 'reduceMotion', label: 'Reduce motion and animations', checked: p.reduceMotion })}
              ${checkField({ name: 'annotate', label: 'Show heuristic tags on the page (for the HCI presentation)', checked: p.annotate })}
            </form>
            <p class="small muted" style="margin:0">Changes apply right away. Press <kbd>Shift</kbd> + <kbd>?</kbd> to see keyboard shortcuts.</p>
          </div>
        </section>
      </div>
    </section>`,
    mount(root) {
      const pw = $('#pw', root);
      bindLiveValidation(pw);
      pw.addEventListener('submit', e => {
        e.preventDefault();
        const errs = validateAll(pw, ['currentPw', 'newPw', 'newPw2']);
        errorSummary($('#pw-errors', root), errs, pw);
        if (errs.length) return;
        u.password = pw.newPw.value; save('accounts');
        pw.reset(); updatePwRules(pw.newPw);
        toast('Your password was updated. Use the new password next time you log in.');
      });
      const flash = id => { const el = $(id, root); el.innerHTML = `${icon('check')} Saved`; clearTimeout(el._t); el._t = setTimeout(() => { el.textContent = ''; }, 2000); };
      $('#nt', root).addEventListener('change', e => { u.prefs = { emailNotif: val(e.currentTarget, 'emailNotif'), smsNotif: val(e.currentTarget, 'smsNotif') }; save('accounts'); flash('#nt-saved'); });
      $('#ac', root).addEventListener('change', e => {
        const f = e.currentTarget;
        S.prefs = { textSize: val(f, 'textSize') || 'md', contrast: val(f, 'contrast'), reduceMotion: val(f, 'reduceMotion'), annotate: val(f, 'annotate') };
        save('prefs'); applyPrefs(); flash('#ac-saved');
      });
    },
  };
}

/* ---------- 10. Help & documentation (H10) ---------- */
function viewHelp(r) {
  const S_ = [
    { id: 'process', ic: 'list', title: 'How the request process works', body: `
      <ol><li><strong>Submit your request</strong> — choose the documents you need.</li>
      <li><strong>Pay</strong> — online through Link.BizPortal or at the PUP Cashier.</li>
      <li><strong>Submit requirements</strong> — only if your document needs them (for example, a letter of request to transfer).</li>
      <li><strong>Automated general clearance</strong> — the system checks your accountabilities with university offices.</li>
      <li><strong>Student records processing</strong> — staff evaluate your records and prepare your documents.</li>
      <li><strong>Releasing</strong> — claim your documents at the Releasing window.</li></ol>
      <p>Fresh graduates follow the same steps, but their first Transcript of Records is released with the diploma.</p>` },
    { id: 'request', ic: 'plus', title: 'How to request a document', body: `
      <ol><li>Log in. (No account yet? <a href="#/register">Create one</a> — you only need to do this once.)</li>
      <li>Select <strong>New request</strong> from the menu, or press <kbd>N</kbd>.</li>
      <li><strong>Academic details:</strong> confirm your program and enter your semesters and last term attended.</li>
      <li><strong>Choose documents:</strong> search or filter the list, tick the documents you need, and set the number of copies. Your running total is shown on the side.</li>
      <li><strong>Purpose &amp; review:</strong> choose a purpose and payment method, check your details, then select <strong>Submit request</strong>.</li></ol>
      <p>Your progress is saved automatically as a draft — you can leave and continue later from Home.</p>` },
    { id: 'track', ic: 'file', title: 'How to view and track your requests', body: `
      <ol><li>Select <strong>My requests</strong> (or press <kbd>R</kbd>).</li>
      <li>Use the tabs to see requests that <strong>need action</strong>, are <strong>in progress</strong>, <strong>completed</strong> or <strong>cancelled</strong>.</li>
      <li>Each request shows a progress bar of six stages. Select <strong>View details</strong> to see the full activity history and clearance status.</li></ol>` },
    { id: 'voucher', ic: 'printer', title: 'How to print your payment voucher', body: `
      <ol><li>Open <strong>My requests</strong>.</li><li>Find the request marked <strong>Awaiting payment</strong>.</li>
      <li>Select <strong>Voucher</strong>, then <strong>Print</strong>. Bring it to the PUP Cashier.</li></ol>` },
    { id: 'payment', ic: 'card', title: 'Payment options', body: `
      <h3>Option 1 · Online through Link.BizPortal</h3>
      <ol><li>Log in and go to <strong>My requests</strong>.</li><li>Select <strong>Pay online</strong> on the request.</li>
      <li>Complete the payment on LANDBANK’s Link.BizPortal. It usually reflects within the day.</li>
      <li>Payments made through Pesonet or cash options are posted in 3–5 banking days.</li></ol>
      <h3>Option 2 · In person at the PUP Cashier</h3>
      <ol><li>Print the <strong>payment voucher</strong> after submitting your request.</li>
      <li>Pay at the Cashier’s Office (Main Building, Ground Floor, South Wing).</li>
      <li>Your status changes to <strong>For clearance</strong> once the payment is posted.</li></ol>` },
    { id: 'status', ic: 'info', title: 'What each status means', body: `
      <ul class="legend">${[...STAGES, 'cancelled'].map(s => `<li>${statusBadge(s)}<span>${STATUS[s].desc}</span></li>`).join('')}</ul>` },
    { id: 'documents', ic: 'book', title: 'Documents you can request', body: `
      <div class="table-wrap"><table class="simple"><thead><tr><th>Document</th><th>Type</th><th class="num">Working days</th><th class="num">Fee</th></tr></thead>
      <tbody>${DOCUMENTS.map(x => `<tr><td>${esc(x.name)}</td><td>${esc(DOC_CATEGORIES.find(c => c.id === x.cat).label)}</td><td class="num">${x.days}</td><td class="num">${peso(x.price)}${x.unit ? ` <span class="muted small">${x.unit}</span>` : ''}</td></tr>`).join('')}</tbody></table></div>
      <p class="small muted" style="margin-top:8px">A documentary stamp of ${peso(STAMP_FEE)} is added per copy. Fees are sample values for this prototype.</p>` },
    { id: 'claiming', ic: 'package', title: 'Claiming your documents', body: `
      <ul><li>Claim when the status says <strong>Ready for pickup</strong>.</li>
      <li>Releasing hours: <strong>Tuesday–Friday, 8:00 AM–5:00 PM</strong> and <strong>Saturday, 8:00 AM–12:00 PM</strong>.</li>
      <li>Bring your <strong>claiming voucher</strong> (from My requests) and a <strong>valid ID</strong>.</li>
      <li>Sending a representative? They need an <strong>authorization letter</strong> plus valid IDs of both of you.</li>
      <li>Documents not claimed within 90 days need a <strong>Retrieval of Unclaimed Request</strong>.</li></ul>` },
    { id: 'registrar', ic: 'pin', title: 'Which registrar should I choose?', body: `
      <ul><li><strong>University Registrar – Sta. Mesa (Main):</strong> bachelor’s degree and traditional undergraduate students and graduates.</li>
      <li><strong>Open University:</strong> students of the Open University System.</li>
      <li><strong>College of Law:</strong> law students and graduates.</li>
      <li><strong>Institute of Technology and the Graduate Schools</strong> are not yet online. Request from your registrar in person.</li></ul>
      <p>You can change the registrar from the top of the page before logging in.</p>` },
    { id: 'account', ic: 'lock', title: 'Account and password problems', body: `
      <ul><li><strong>Forgot your password?</strong> Use <a href="#/forgot">Reset your password</a> on the log-in page.</li>
      <li><strong>Lost access to your email?</strong> Visit the Student Records Section – Receiving Window with a valid ID to request an email update.</li>
      <li><strong>Already have an account?</strong> Don’t create a second one — duplicate accounts delay your requests. Recover the existing account instead.</li></ul>` },
    { id: 'shortcuts', ic: 'keyboard', title: 'Keyboard shortcuts', body: `
      <dl class="shortcut-list"><dt><kbd>N</kbd></dt><dd>New request</dd><dt><kbd>R</kbd></dt><dd>My requests</dd><dt><kbd>H</kbd></dt><dd>Home</dd><dt><kbd>P</kbd></dt><dd>Profile</dd><dt><kbd>S</kbd></dt><dd>Settings</dd><dt><kbd>/</kbd></dt><dd>Search on the page</dd><dt><kbd>Shift</kbd> + <kbd>?</kbd></dt><dd>Show all shortcuts</dd></dl>` },
    { id: 'contact', ic: 'phone', title: 'Contact the Registrar', body: `
      <ul class="contact-list"><li>${icon('phone')}<span>5335-1787 local 285, 238, 389, 293, 740</span></li>
      <li>${icon('mail')}<span>registrar@pup.edu.ph</span></li>
      <li>${icon('pin')}<span>Ground Floor, South Wing, Main Building, PUP Main Campus, Sta. Mesa, Manila</span></li></ul>` },
  ];
  const sel = r.query.get('s');
  return {
    title: 'Help',
    html: `<section class="container page">
      <div class="page-head"><div><h1>Help &amp; instructions</h1><p class="lead">Step-by-step guides for requesting, paying for, tracking and claiming documents.</p></div></div>
      <div class="search-box" style="max-width:520px;margin-bottom:20px">${icon('search')}<input type="search" id="help-q" data-search placeholder="Search help, e.g. payment, voucher, pickup" aria-label="Search help"><kbd aria-hidden="true">/</kbd></div>
      <p class="small muted" id="help-count" aria-live="polite"></p>
      <div class="help-layout">
        <nav class="toc" aria-label="Help topics"><ul>${S_.map(s => `<li><a href="#/help?s=${s.id}" data-sec="${s.id}">${esc(s.title)}</a></li>`).join('')}</ul></nav>
        <div id="help-secs" data-h="H10">
          ${S_.map(s => `<details class="help-sec" id="sec-${s.id}" ${sel === s.id || (!sel && s.id === 'process') ? 'open' : ''}>
            <summary>${icon(s.ic)}<span>${esc(s.title)}</span>${icon('right', 'chev')}</summary>
            <div class="help-body">${s.body}</div></details>`).join('')}
          <div class="card empty" id="help-empty" hidden>${icon('search')}<h3>No help topics match your search</h3><p class="small">Try a simpler word like “pay”, “claim” or “password”, or contact the Registrar at 5335-1787.</p></div>
        </div>
      </div>
    </section>`,
    mount(root) {
      const openSec = id => {
        const el = $(`#sec-${id}`, root); if (!el) return;
        el.open = true;
        setTimeout(() => el.scrollIntoView({ behavior: S.prefs.reduceMotion ? 'auto' : 'smooth', block: 'start' }), 30);
        el.querySelector('summary').focus({ preventScroll: true });
      };
      if (sel) { current.noFocus = true; openSec(sel); }
      root.addEventListener('click', e => {
        const a = e.target.closest('[data-sec]'); if (!a) return;
        e.preventDefault(); history.replaceState(null, '', `#/help?s=${a.dataset.sec}`); lastHash = location.hash; openSec(a.dataset.sec);
      });
      const secs = $$('.help-sec', root);
      secs.forEach(s => { s._orig = s.querySelector('.help-body').innerHTML; });
      $('#help-q', root).addEventListener('input', e => {
        const q = e.target.value.trim().toLowerCase(); let n = 0;
        secs.forEach(s => {
          const body = s.querySelector('.help-body');
          body.innerHTML = s._orig;
          const hit = !q || s.textContent.toLowerCase().includes(q);
          s.hidden = !hit; if (hit) n++;
          if (q && hit) {
            s.open = true;
            const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
            const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
            const re = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
            nodes.forEach(t => { if (re.test(t.nodeValue)) { const sp = document.createElement('span'); sp.innerHTML = esc(t.nodeValue).replace(re, '<mark>$1</mark>'); t.replaceWith(sp); } re.lastIndex = 0; });
          }
        });
        $('#help-empty', root).hidden = n > 0;
        $('#help-count', root).textContent = q ? `${plural(n, 'topic')} found for “${e.target.value.trim()}”` : '';
      });
    },
  };
}

/* ---------- 11. HCI notes (for the course presentation) ---------- */
function viewHci() {
  const P = [
    ['1. Wrong visual hierarchy and task efficiency', 'Large advisory box and tutorial video overshadow the Login/Register buttons.', 'Log-in form is the main element of the page, with a single “Create an account” button inside it (no duplicate in the top bar). Advisories moved to short, expandable announcements in the Home dashboard’s side panel.', '#/welcome', ['H8', 'H7', 'H1']],
    ['2. Inefficient visual flow', 'Registration form is split into two halves, forcing a zig-zag reading path.', 'Registration is one vertical column in four numbered sections, with a progress bar.', '#/register', ['H8', 'H4', 'H1']],
    ['3. Inconsistent alignment', 'Form is left-aligned but the last part is centered.', 'Single centered container; every label, field and button follows the same left edge.', '#/register', ['H4']],
    ['4. Floating footer', 'A fixed footer covers content and competes for attention.', 'Footer is placed at the bottom of every page in normal flow; it never overlaps content.', '#/help', ['H8', 'H4']],
    ['5. Unnecessary button', 'Custom refresh button duplicates the browser’s own.', 'Removed. Status changes appear instantly with notifications instead of manual refreshes.', '#/home', ['H8', 'H1']],
    ['6. Misaligned user intent', 'After logging in, users land on the Profile tab.', 'Users land on a Home dashboard with “Start a new request”, items needing action, and progress of active requests.', '#/home', ['H7', 'H6', 'H1']],
    ['7. UI element overlap and inefficient input controls', 'Long drop-downs for numbers cover the document list.', 'Numbers use steppers (type, tap − / +, or arrow keys); terms use visible segmented buttons; document types are filter chips, not drop-downs.', '#/new', ['H7', 'H6', 'H5']],
    ['8. Unnecessary hamburger menu', 'Hamburger menu repeats tabs already on screen.', 'Removed. One visible navigation bar plus a simple Log out button.', '#/home', ['H8', 'H4']],
  ];
  const H = [
    ['H1', 'Visibility of system status', ['Six-stage progress tracker on every request', 'Wizard step indicator and “Draft saved” status', 'Registration progress bar', 'Loading states (“Submitting…”, “Processing payment…”) and confirmation notifications']],
    ['H2', 'Match between system and the real world', ['Plain-language status explanations (“Ready for pickup — bring your voucher and ID”)', 'Peso amounts, Philippine address fields and school-year format (2025–2026)', 'Labels named after real offices: Cashier, Releasing window']],
    ['H3', 'User control and freedom', ['Undo after cancelling a request, removing a document or discarding a draft', 'Back buttons and clickable completed steps in the wizard', 'Leave-page warnings for unsaved changes; Esc closes dialogs', 'Change registrar at any time before logging in']],
    ['H4', 'Consistency and standards', ['One header, navigation and button style on every page', 'Primary actions always maroon, on the right; Cancel always on the left', 'Same field, error and stepper components across all forms']],
    ['H5', 'Error prevention', ['Inline validation with format hints (mobile, ZIP, student number)', 'Steppers with min/max limits; buttons disable at the limits', 'Caps Lock warning; confirm-email and confirm-password checks', 'Review step and confirmation checkbox before submitting']],
    ['H6', 'Recognition rather than recall', ['Program and “documents for” locked from the profile, so they never need re-entering', 'All options visible as buttons and chips, not hidden in drop-downs', 'Running summary of selected documents and total', 'Control number shown with a copy button']],
    ['H7', 'Flexibility and efficiency of use', ['Keyboard shortcuts (N, R, H, P, S, /, Shift + ?)', 'Search and category chips in the document list', 'Return to the intended page after logging in; “Keep me logged in” option', 'Text-size and contrast preferences']],
    ['H8', 'Aesthetic and minimalist design', ['Advisories moved to short announcements on the Home side panel', 'Removed refresh button, hamburger menu and floating footer', 'Generous spacing and one primary action per screen']],
    ['H9', 'Help users recognize, diagnose and recover from errors', ['Error messages say what went wrong and how to fix it', 'Error summary with links that jump to each field', 'Specific log-in errors (unknown email vs. wrong password)', 'Friendly “page not found” with ways back']],
    ['H10', 'Help and documentation', ['Searchable Help page with step-by-step guides', 'Status guide, payment options and claiming instructions', 'Contextual “How it works” links next to each task']],
  ];
  return {
    title: 'Heuristic evaluation notes',
    html: `<section class="container page">
      <div class="page-head"><div><p class="eyebrow">HCI course project</p><h1>Heuristic evaluation notes</h1>
        <p class="lead">How this redesign fixes the eight problems identified in the original PUP ODRS and applies Nielsen’s 10 usability heuristics.</p></div>
        <button type="button" class="btn ${S.prefs.annotate ? 'btn-primary' : 'btn-outline'}" data-annot aria-pressed="${!!S.prefs.annotate}">${icon('eye')}${S.prefs.annotate ? 'Hide' : 'Show'} heuristic tags on pages</button>
      </div>
      <h2>Identified problems and how they were fixed</h2>
      <div class="table-wrap card" style="margin-bottom:28px">
        <table class="hci"><thead><tr><th>Problem</th><th>Original issue</th><th>Redesign</th><th>Heuristics</th><th>See it</th></tr></thead>
        <tbody>${P.map(p => `<tr><td>${p[0]}</td><td>${p[1]}</td><td>${p[2]}</td><td><div class="h-tags">${p[4].map(h => `<span class="h-tag">${h}</span>`).join('')}</div></td><td><a href="${p[3]}">Open</a></td></tr>`).join('')}</tbody></table>
      </div>
      <h2>The 10 heuristics in this redesign</h2>
      <div class="heur-grid">${H.map(h => `<div class="card heur"><h3><span class="h-tag">${h[0]}</span>${h[1]}</h3><ul>${h[2].map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>
      <p class="small muted" style="margin-top:20px">Tip: turn on “Show heuristic tags” and walk through the pages — each improved element is outlined and labelled with its heuristic (H1–H10) and problem (P1–P8). Log in with the demo account (see README) to see every page.</p>
    </section>`,
    mount(root) {
      $('[data-annot]', root).onclick = () => { S.prefs.annotate = !S.prefs.annotate; save('prefs'); applyPrefs(); render(); toast(S.prefs.annotate ? 'Heuristic tags are on. Browse the pages to see them.' : 'Heuristic tags are off.', { type: 'info' }); };
    },
  };
}

/* ---------- 404 (H9) ---------- */
function viewNotFound() {
  return {
    title: 'Page not found',
    html: `<section class="container narrow page center">
      <div class="success-mark" style="background:var(--muted-50);color:var(--ink-3)">${icon('search')}</div>
      <h1>We can’t find that page</h1>
      <p class="lead">The link may be old or mistyped. Here are some places to go instead:</p>
      <div class="row" style="justify-content:center">
        <a class="btn btn-primary" href="#/${me() ? 'home' : ''}">${me() ? 'Go to Home' : 'Go to start'}</a>
        ${me() ? '<a class="btn btn-outline" href="#/requests">My requests</a>' : ''}
        <a class="btn btn-ghost" href="#/help">Help</a>
      </div>
    </section>`,
  };
}

/* -------------------------------- Boot -------------------------------- */
applyPrefs();
renderFooter();
render();
