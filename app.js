/* Lawha — admin dashboard demo
   State in localStorage, hash routing, charts drawn by hand in SVG. */

const KEY = 'lawha.v1';
const money = n => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
const el = id => document.getElementById(id);
const iso = d => d.toISOString().slice(0, 10);

/* ---------- Sample data ---------- */

const CUSTOMERS = ['Nour Adel', 'Hana Fathy', 'Omar Selim', 'Yara Kamal', 'Tarek Mostafa', 'Salma Nabil',
  'Karim Adel', 'Mariam Hosny', 'Ziad Farouk', 'Dina Sabry', 'Amr Rashed', 'Laila Naguib'];
const CATALOG = [
  { product: 'Drift Headphones', category: 'Audio', amount: 129 },
  { product: 'Pebble Speaker', category: 'Audio', amount: 89 },
  { product: 'Terra Stone Mug', category: 'Kitchen', amount: 18 },
  { product: 'Steel Day Bottle', category: 'Kitchen', amount: 26 },
  { product: 'Field Canvas Tote', category: 'Bags', amount: 39 },
  { product: 'Roam Daypack', category: 'Bags', amount: 78 },
  { product: 'Halo Desk Lamp', category: 'Lighting', amount: 64 },
  { product: 'Oak Catch Tray', category: 'Home', amount: 32 },
  { product: 'Linen Cushion', category: 'Home', amount: 42 },
  { product: 'Grid Notebook A5', category: 'Stationery', amount: 12 },
  { product: 'Fineliner Set', category: 'Stationery', amount: 9 },
  { product: 'Slate Field Watch', category: 'Wearables', amount: 149 }
];
const STATUSES = ['Paid', 'Pending', 'Refunded'];

/* Deterministic sample orders spread over the last 12 months. */
function seedOrders() {
  const rows = [];
  const today = new Date();
  let n = 1042;
  for (let i = 0; i < 64; i++) {
    const item = CATALOG[i % CATALOG.length];
    const daysBack = Math.round((i / 64) * 350) + (i % 4);
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysBack);
    rows.push({
      id: 'LW-' + (n++),
      customer: CUSTOMERS[i % CUSTOMERS.length],
      product: item.product,
      category: item.category,
      amount: item.amount * (1 + (i % 3)),
      status: i % 7 === 0 ? 'Refunded' : i % 5 === 0 ? 'Pending' : 'Paid',
      date: iso(date)
    });
  }
  return rows;
}

const PAGE_SIZE = 12;

const state = {
  orders: [],
  page: 1,
  sort: { key: 'date', dir: 'desc' },
  filter: { q: '', status: 'all' },
  theme: 'light',
  users: { q: '', openId: null }
};

/* ---------- Persistence ---------- */

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && Array.isArray(saved.orders)) {
      state.orders = saved.orders;
      state.theme = saved.theme || 'light';
    } else {
      state.orders = seedOrders();
    }
  } catch (err) {
    console.warn('Saved data unreadable, using samples', err);
    state.orders = seedOrders();
  }
  if (assignOwners()) save();
}

function assignOwners() {
  const ids = Auth.demoAccounts().map(u => u.id);
  if (!ids.length) return false;
  let changed = false;
  state.orders.forEach((order, i) => {
    if (!order.userId) {
      order.userId = ids[(i + Math.floor(i / 12)) % ids.length];
      changed = true;
    }
  });
  return changed;
}

function save() {
  localStorage.setItem(KEY, JSON.stringify({ orders: state.orders, theme: state.theme }));
}

/* ---------- Theme ---------- */

function applyTheme(choice) {
  state.theme = choice;
  const dark = choice === 'dark' || (choice === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const toggle = el('themeToggle');
  toggle.setAttribute('aria-pressed', String(dark));
  toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  document.querySelectorAll('input[name="themeChoice"]').forEach(r => { r.checked = r.value === choice; });
}

/* ---------- Motion ---------- */

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function countUp(host) {
  host.querySelectorAll('[data-value]').forEach(node => {
    const target = Number(node.dataset.value) || 0;
    const isMoney = node.dataset.money === '1';
    const paint = v => { node.textContent = isMoney ? money(v) : String(Math.round(v)); };
    if (reduceMotion()) { paint(target); return; }
    const started = performance.now();
    paint(0);
    const step = now => {
      const progress = Math.min(1, (now - started) / 320);
      paint(target * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    /* Land on the real figure even if frames never arrive (background tab). */
    setTimeout(() => paint(target), 420);
  });
}

function drawCharts() {
  if (reduceMotion()) return;
  document.querySelectorAll('.chart-holder svg').forEach(svg => {
    const line = svg.querySelector('.series-line');
    if (line && line.getTotalLength) {
      const length = line.getTotalLength();
      line.style.strokeDasharray = String(length);
      line.style.strokeDashoffset = String(length);
      line.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }],
        { duration: 520, easing: 'ease-out', fill: 'forwards' });
    }
    const area = svg.querySelector('.series-area');
    if (area) area.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out', fill: 'backwards' });
    svg.querySelectorAll('rect.bar').forEach((bar, index) => {
      bar.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }],
        { duration: 320, delay: index * 28, easing: 'ease-out', fill: 'backwards' });
    });
  });
}

/* ---------- Accounts and session ---------- */

const AUTH_HASHES = ['#/signin', '#/signup', '#/forgot', '#/account'];

function showApp() {
  el('authView').hidden = true;
  el('appView').hidden = false;
  const bare = (location.hash || '').split('?')[0];
  if (!bare || AUTH_HASHES.indexOf(bare) !== -1) location.hash = '#/overview';
  route();
}

function renderGreeting() {
  const box = el('greeting');
  if (!box) return;
  const hello = Auth.greeting();
  box.hidden = !hello;
  box.textContent = hello ? hello + '.' : '';
}

/* ---------- Data helpers ---------- */

const parseDate = d => new Date(d + 'T00:00:00');
const monthKey = date => date.slice(0, 7);
const monthLabel = date => new Date(date + 'T00:00:00').toLocaleString('en-US', { month: 'short' });

function lastMonths(count) {
  const out = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleString('en-US', { month: 'short' }) });
  }
  return out;
}

function revenueByMonth() {
  return lastMonths(12).map(m => ({
    label: m.label,
    value: state.orders.filter(o => monthKey(o.date) === m.key && o.status === 'Paid').reduce((s, o) => s + Number(o.amount), 0)
  }));
}

function ordersByCategory() {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 90);
  const counts = {};
  state.orders.filter(o => parseDate(o.date) >= cutoff).forEach(o => {
    counts[o.category] = (counts[o.category] || 0) + 1;
  });
  if (Object.keys(counts).length < 3) {
    state.orders.forEach(o => { counts[o.category] = (counts[o.category] || 0) + 1; });
  }
  return Object.entries(counts).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

function totals() {
  const paid = state.orders.filter(o => o.status === 'Paid');
  const revenue = paid.reduce((s, o) => s + Number(o.amount), 0);
  const months = revenueByMonth();
  const thisMonth = months[months.length - 1].value;
  const prevMonth = months[months.length - 2] ? months[months.length - 2].value : 0;
  const delta = prevMonth === 0 ? (thisMonth > 0 ? 100 : 0) : Math.round(((thisMonth - prevMonth) / prevMonth) * 100);
  return {
    revenue,
    orders: state.orders.length,
    aov: paid.length ? revenue / paid.length : 0,
    pending: state.orders.filter(o => o.status === 'Pending').length,
    thisMonth,
    delta
  };
}

/* ---------- Charts (inline SVG) ---------- */

function lineChart(rows) {
  const w = 620, h = 220, pad = { top: 14, right: 12, bottom: 26, left: 44 };
  const max = Math.max(...rows.map(r => r.value), 1);
  const stepX = (w - pad.left - pad.right) / Math.max(rows.length - 1, 1);
  const y = v => pad.top + (h - pad.top - pad.bottom) * (1 - v / max);
  const points = rows.map((r, i) => [pad.left + i * stepX, y(r.value)]);
  const line = points.map((p, i) => (i === 0 ? 'M' : 'L') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = `${line} L${points[points.length - 1][0].toFixed(1)} ${h - pad.bottom} L${pad.left} ${h - pad.bottom} Z`;
  const ticks = [0, .25, .5, .75, 1].map(t => {
    const value = max * t;
    const yy = y(value);
    return `<line class="grid-line" x1="${pad.left}" y1="${yy.toFixed(1)}" x2="${w - pad.right}" y2="${yy.toFixed(1)}"/>
            <text class="axis-label" x="${pad.left - 8}" y="${(yy + 4).toFixed(1)}" text-anchor="end">${value >= 1000 ? Math.round(value / 1000) + 'k' : Math.round(value)}</text>`;
  }).join('');
  const labels = rows.map((r, i) => `<text class="axis-label" x="${(pad.left + i * stepX).toFixed(1)}" y="${h - 6}" text-anchor="middle">${r.label}</text>`).join('');
  const dots = points.map((p, i) => `<circle class="series-dot" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3"><title>${rows[i].label}: ${money(rows[i].value)}</title></circle>`).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Monthly revenue line chart">
    ${ticks}<line class="axis-line" x1="${pad.left}" y1="${h - pad.bottom}" x2="${w - pad.right}" y2="${h - pad.bottom}"/>
    <path class="series-area" d="${area}"/><path class="series-line" d="${line}"/>${dots}${labels}
  </svg>`;
}

function barChart(rows, options = {}) {
  const w = 480, h = 220, pad = { top: 18, right: 10, bottom: 34, left: 10 };
  const max = Math.max(...rows.map(r => r.value), 1);
  const slot = (w - pad.left - pad.right) / rows.length;
  const barW = Math.min(46, slot * 0.55);
  const bars = rows.map((r, i) => {
    const bh = (h - pad.top - pad.bottom) * (r.value / max);
    const x = pad.left + i * slot + (slot - barW) / 2;
    const y = h - pad.bottom - bh;
    const cls = 'bar' + (options.byStatus ? ' status-' + r.label : '');
    return `<rect class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(bh, 2).toFixed(1)}" rx="6">
              <title>${r.label}: ${options.money ? money(r.value) : r.value}</title></rect>
            <text class="bar-value" x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle">${options.money ? money(r.value) : r.value}</text>
            <text class="bar-label" x="${(x + barW / 2).toFixed(1)}" y="${h - 14}" text-anchor="middle">${r.label.length > 9 ? r.label.slice(0, 8) + '…' : r.label}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Bar chart">
    <line class="axis-line" x1="${pad.left}" y1="${h - pad.bottom}" x2="${w - pad.right}" y2="${h - pad.bottom}"/>${bars}
  </svg>`;
}

/* ---------- Rendering ---------- */

function renderStats() {
  const t = totals();
  const cards = [
    { label: 'Revenue', value: t.revenue, money: true, delta: t.delta, note: 'this month ' + money(t.thisMonth) },
    { label: 'Orders', value: t.orders, note: t.pending + ' pending' },
    { label: 'Average order', value: t.aov, money: true, note: 'paid orders only' },
    { label: 'Customers', value: new Set(state.orders.map(o => o.customer)).size, note: 'unique in sample' }
  ];
  el('statGrid').innerHTML = cards.map(c => `
    <article class="stat">
      <p class="stat-label">${c.label}</p>
      <p class="stat-value" data-value="${c.value}" data-money="${c.money ? 1 : 0}">${c.money ? money(c.value) : Math.round(c.value)}</p>
      <p class="stat-delta ${c.delta === undefined ? 'flat' : c.delta >= 0 ? 'up' : 'down'}">${c.delta !== undefined ? (c.delta >= 0 ? '▲ ' + c.delta + '% vs last month' : '▼ ' + Math.abs(c.delta) + '% vs last month') : c.note}</p>
    </article>`).join('');
  countUp(el('statGrid'));
}

function renderOverview() {
  const rows = revenueByMonth();
  el('lineChart').innerHTML = lineChart(rows);
  const best = rows.reduce((a, b) => (b.value > a.value ? b : a), rows[0]);
  el('lineCaption').textContent = `Best month: ${best.label} at ${money(best.value)}. Total paid revenue ${money(totals().revenue)}.`;
  el('barChart').innerHTML = barChart(ordersByCategory());

  drawCharts();

  const recent = state.orders.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  el('recentTable').querySelector('tbody').innerHTML = recent.map(o => `
    <tr><td>${o.id}</td><td>${o.customer}</td><td>${o.category}</td>
    <td class="num">${money(o.amount)}</td><td><span class="pill ${o.status}">${o.status}</span></td></tr>`).join('');
}

function filteredOrders() {
  const q = state.filter.q.trim().toLowerCase();
  let rows = state.orders.filter(o => {
    const matchQ = !q || (o.id + ' ' + o.customer + ' ' + o.product + ' ' + o.category).toLowerCase().includes(q);
    const matchS = state.filter.status === 'all' || o.status === state.filter.status;
    return matchQ && matchS;
  });
  const { key, dir } = state.sort;
  rows = rows.slice().sort((a, b) => {
    const av = key === 'amount' ? Number(a[key]) : String(a[key]).toLowerCase();
    const bv = key === 'amount' ? Number(b[key]) : String(b[key]).toLowerCase();
    if (av < bv) return dir === 'asc' ? -1 : 1;
    if (av > bv) return dir === 'asc' ? 1 : -1;
    return 0;
  });
  return rows;
}

function renderOrders() {
  const all = filteredOrders();
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  if (state.page > pages) state.page = pages;
  const rows = all.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
  const tbody = el('ordersTable').querySelector('tbody');
  tbody.innerHTML = rows.map(o => `
    <tr>
      <td>${o.id}</td><td>${o.customer}</td><td>${o.product}</td><td>${o.category}</td>
      <td class="num">${money(o.amount)}</td>
      <td><span class="pill ${o.status}">${o.status}</span></td>
      <td>${new Date(o.date + 'T00:00:00').toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
      <td>
        <div class="row-actions">
          <button class="row-btn" type="button" data-edit="${o.id}">Edit</button>
          <button class="row-btn danger" type="button" data-delete="${o.id}">Delete</button>
        </div>
      </td>
    </tr>`).join('');
  el('ordersEmpty').hidden = all.length > 0;
  el('ordersResult').textContent = `${all.length} of ${state.orders.length} orders match. Showing page ${state.page} of ${pages}.`;
  el('pager').hidden = pages < 2;
  el('pageInfo').textContent = `Page ${state.page} of ${pages}`;
  el('prevPage').disabled = state.page === 1;
  el('nextPage').disabled = state.page === pages;
  document.querySelectorAll('.sort-btn').forEach(btn => {
    btn.dataset.dir = btn.dataset.sort === state.sort.key ? state.sort.dir : '';
  });
}

function renderInsights() {
  const months = lastMonths(12).map(m => {
    const paid = state.orders.filter(o => monthKey(o.date) === m.key && o.status === 'Paid');
    return { label: m.label, value: paid.length ? paid.reduce((s, o) => s + Number(o.amount), 0) / paid.length : 0 };
  });
  el('aovChart').innerHTML = barChart(months, { money: true });
  const split = STATUSES.map(s => ({ label: s, value: state.orders.filter(o => o.status === s).length }));
  el('statusChart').innerHTML = barChart(split, { byStatus: true });
  drawCharts();
}

/* ---------- Order dialog ---------- */

function openDialog(order) {
  el('dialogTitle').textContent = order ? 'Edit order ' + order.id : 'Add order';
  el('orderKey').value = order ? order.id : '';
  el('fCustomer').value = order ? order.customer : '';
  el('fProduct').value = order ? order.product : '';
  el('fCategory').value = order ? order.category : 'Audio';
  el('fAmount').value = order ? order.amount : '';
  el('fStatus').value = order ? order.status : 'Paid';
  el('fDate').value = order ? order.date : iso(new Date());
  el('dialogError').hidden = true;
  ['fCustomer', 'fProduct', 'fAmount', 'fDate'].forEach(id => {
    el(id).removeAttribute('aria-invalid');
    const err = el(id + '-error');
    if (err) err.hidden = true;
  });
  el('orderDialog').showModal();
  el('fCustomer').focus();
}

function saveOrder(event) {
  event.preventDefault();
  const fields = { customer: el('fCustomer'), product: el('fProduct'), amount: el('fAmount'), date: el('fDate') };
  let firstBad = null;
  const check = (input, valid, message) => {
    const err = el(input.id + '-error');
    if (valid) {
      input.removeAttribute('aria-invalid');
      if (err) err.hidden = true;
      return true;
    }
    input.setAttribute('aria-invalid', 'true');
    if (err) { err.hidden = false; err.textContent = message; }
    if (!firstBad) firstBad = input;
    return false;
  };
  const okCustomer = check(fields.customer, fields.customer.value.trim().length >= 2, 'Enter a customer name.');
  const okProduct = check(fields.product, fields.product.value.trim().length >= 2, 'Enter a product name.');
  const okAmount = check(fields.amount, /^\d+(\.\d{1,2})?$/.test(fields.amount.value.trim()) && Number(fields.amount.value) > 0, 'Enter a positive amount, digits only.');
  const okDate = check(fields.date, /^\d{4}-\d{2}-\d{2}$/.test(fields.date.value), 'Pick a date.');
  if (!(okCustomer && okProduct && okAmount && okDate)) { firstBad.focus(); return; }

  const key = el('orderKey').value;
  const nextNumber = state.orders.reduce((max, o) => Math.max(max, Number(String(o.id).split('-')[1]) || 1000), 1000) + 1;
  const record = {
    id: key || 'LW-' + nextNumber,
    customer: fields.customer.value.trim(),
    product: fields.product.value.trim(),
    category: el('fCategory').value,
    amount: Number(fields.amount.value),
    status: el('fStatus').value,
    date: fields.date.value
  };
  if (key) {
    state.orders = state.orders.map(o => (o.id === key ? record : o));
    announce('Order ' + key + ' updated.');
  } else {
    state.orders.unshift(record);
    announce('Order ' + record.id + ' added.');
  }
  save();
  el('orderDialog').close();
  renderAll();
}

function deleteOrder(id) {
  const order = state.orders.find(o => o.id === id);
  if (!order) return;
  if (!window.confirm(`Delete order ${order.id} for ${order.customer}? This cannot be undone.`)) return;
  state.orders = state.orders.filter(o => o.id !== id);
  save();
  renderAll();
  announce('Order ' + id + ' deleted.');
}

function announce(message) {
  el('liveRegion').textContent = message;
}

function renderAll() {
  renderStats();
  renderOverview();
  renderOrders();
  renderInsights();
}

/* ---------- Routing ---------- */

const TITLES = {
  overview: ['Overview', 'Last 12 months at a glance'],
  orders: ['Orders', 'Sort, filter, add, edit and delete'],
  insights: ['Insights', 'Average order value and status split'],
  users: ['Users', 'Accounts, their orders and their activity'],
  settings: ['Settings', 'Theme, data and export']
};

function route() {
  if (Auth.handleRoute(location.hash)) return;
  if (!Auth.guard(location.hash || '#/overview')) return;
  const view = (location.hash.replace(/^#\/?/, '') || 'overview').split('/')[0];
  const known = Object.keys(TITLES);
  const current = known.includes(view) ? view : 'overview';
  known.forEach(v => { el('view-' + v).hidden = v !== current; });
  document.querySelectorAll('.nav-link').forEach(link => {
    const active = link.dataset.view === current;
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  el('viewTitle').textContent = TITLES[current][0];
  el('viewSubtitle').textContent = TITLES[current][1];
  document.title = TITLES[current][0] + ' — Lawha';
  el('sidebar').classList.remove('open');
  el('menuToggle').setAttribute('aria-expanded', 'false');
  if (current === 'insights') renderInsights();
  if (current === 'orders') renderOrders();
  if (current === 'users') renderUsers();
  if (current === 'overview') renderGreeting();
}


/* ---------- Users ---------- */

function userOrders(userId) {
  return state.orders.filter(o => o.userId === userId);
}

function userRow(account) {
  const orders = userOrders(account.id);
  const spent = orders.filter(o => o.status === 'Paid').reduce((sum, o) => sum + Number(o.amount), 0);
  const last = orders.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
  return { account, orders, spent, last };
}

function renderUsers() {
  const q = state.users.q.trim().toLowerCase();
  const rows = Auth.accounts()
    .map(userRow)
    .filter(row => !q || (row.account.name + ' ' + row.account.email).toLowerCase().includes(q))
    .sort((a, b) => a.account.name.localeCompare(b.account.name));

  el('usersEmpty').hidden = rows.length > 0;
  el('usersResult').textContent = rows.length + (rows.length === 1 ? ' account' : ' accounts') + (q ? ' matching "' + state.users.q + '"' : '');
  el('usersTable').querySelector('tbody').innerHTML = rows.map(row => `
    <tr>
      <td><span class="user-name">${Auth.escapeHtml(row.account.name)}</span>${row.account.id === Auth.current().id ? '<span class="pill Paid">you</span>' : ''}</td>
      <td class="muted">${Auth.escapeHtml(row.account.email)}</td>
      <td>${new Date(row.account.createdAt).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
      <td class="num">${row.orders.length}</td>
      <td class="num">${money(row.spent)}</td>
      <td>${row.last ? new Date(row.last.date + 'T00:00:00').toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) : '<span class="muted">No orders yet</span>'}</td>
      <td class="num"><button class="btn btn-small" type="button" data-user="${row.account.id}">Open</button></td>
    </tr>`).join('');

  if (state.users.openId) openUser(state.users.openId, true);
}

function openUser(id, silent) {
  const account = Auth.accounts().find(u => u.id === id);
  if (!account) return;
  state.users.openId = id;
  const row = userRow(account);
  const paid = row.orders.filter(o => o.status === 'Paid').length;
  const pending = row.orders.filter(o => o.status === 'Pending').length;
  const refunded = row.orders.filter(o => o.status === 'Refunded').length;
  el('userDetail').hidden = false;
  el('userDetailName').textContent = account.name;
  el('userDetailMeta').textContent = account.email + ' · joined ' + new Date(account.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  el('userStats').innerHTML = [
    { label: 'Orders', value: String(row.orders.length), note: paid + ' paid, ' + pending + ' pending, ' + refunded + ' refunded' },
    { label: 'Spent', value: money(row.spent), note: 'paid orders only' },
    { label: 'Average order', value: row.orders.length ? money(row.orders.reduce((s, o) => s + Number(o.amount), 0) / row.orders.length) : money(0), note: 'all orders' },
    { label: 'Last order', value: row.last ? new Date(row.last.date + 'T00:00:00').toLocaleDateString('en-US', { day: '2-digit', month: 'short' }) : '—', note: row.last ? row.last.id : 'none yet' }
  ].map(c => `
    <article class="stat">
      <p class="stat-label">${c.label}</p>
      <p class="stat-value">${c.value}</p>
      <p class="stat-delta flat">${c.note}</p>
    </article>`).join('');
  const orders = row.orders.slice().sort((a, b) => b.date.localeCompare(a.date));
  el('userOrdersEmpty').hidden = orders.length > 0;
  el('userOrdersTable').hidden = orders.length === 0;
  el('userOrdersTable').querySelector('tbody').innerHTML = orders.map(o => `
    <tr><td>${o.id}</td><td>${o.product}</td><td class="num">${money(o.amount)}</td>
    <td><span class="pill ${o.status}">${o.status}</span></td>
    <td>${new Date(o.date + 'T00:00:00').toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}</td></tr>`).join('');
  if (!silent) el('userDetail').scrollIntoView({ behavior: 'smooth', block: 'start' });
  announce('Showing ' + account.name);
}

function closeUser() {
  state.users.openId = null;
  el('userDetail').hidden = true;
}

/* ---------- Wire up ---------- */

async function init() {
  await Auth.ready;
  Auth.mount();
  Auth.onChange(() => {
    if (Auth.isSignedIn()) showApp();
  });
  load();
  applyTheme(state.theme);
  el('userSearch').addEventListener('input', e => { state.users.q = e.target.value; renderUsers(); });
  el('userDetailClose').addEventListener('click', closeUser);
  el('usersTable').addEventListener('click', event => {
    const btn = event.target.closest('[data-user]');
    if (btn) openUser(btn.dataset.user);
  });

  el('themeToggle').addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    applyTheme(dark ? 'light' : 'dark');
    save();
  });

  el('menuToggle').addEventListener('click', () => {
    const open = el('sidebar').classList.toggle('open');
    el('menuToggle').setAttribute('aria-expanded', String(open));
  });

  el('orderSearch').addEventListener('input', e => { state.filter.q = e.target.value; state.page = 1; renderOrders(); });
  el('statusFilter').addEventListener('change', e => { state.filter.status = e.target.value; state.page = 1; renderOrders(); });
  el('prevPage').addEventListener('click', () => { if (state.page > 1) { state.page--; renderOrders(); } });
  el('nextPage').addEventListener('click', () => { state.page++; renderOrders(); });
  el('addOrder').addEventListener('click', () => openDialog(null));
  el('cancelDialog').addEventListener('click', () => el('orderDialog').close());
  el('orderForm').addEventListener('submit', saveOrder);

  document.querySelectorAll('.sort-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.sort;
      if (state.sort.key === key) state.sort.dir = state.sort.dir === 'asc' ? 'desc' : 'asc';
      else state.sort = { key, dir: 'asc' };
      state.page = 1;
      renderOrders();
    });
  });

  el('ordersTable').addEventListener('click', event => {
    const edit = event.target.closest('[data-edit]');
    if (edit) {
      openDialog(state.orders.find(o => o.id === edit.dataset.edit));
      return;
    }
    const del = event.target.closest('[data-delete]');
    if (del) deleteOrder(del.dataset.delete);
  });

  el('resetData').addEventListener('click', () => {
    if (!window.confirm('Reset the sample data? Your changes will be lost.')) return;
    state.orders = seedOrders();
    save();
    renderAll();
    announce('Sample data restored.');
  });

  el('exportData').addEventListener('click', () => {
    const header = 'id,customer,product,category,amount,status,date';
    const csv = [header, ...state.orders.map(o => [o.id, o.customer, o.product, o.category, o.amount, o.status, o.date].join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lawha-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  });

  document.querySelectorAll('input[name="themeChoice"]').forEach(radio => {
    radio.addEventListener('change', () => { applyTheme(radio.value); save(); });
  });

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (state.theme === 'system') applyTheme('system');
  });

  window.addEventListener('hashchange', route);
  renderAll();
  route();
}

document.addEventListener('DOMContentLoaded', init);
