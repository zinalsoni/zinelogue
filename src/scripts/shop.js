// Collection viewer + order bag. No payments: the order goes out as a WhatsApp or Instagram message.

const pieces = JSON.parse(document.getElementById('pieces-data').textContent);
const byKey = new Map(pieces.map((p) => [p.key, p]));
const { brand, whatsapp, currency } = document.body.dataset;
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const waLink = (text) => `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

const rupees = (n) => `${currency}${n.toLocaleString('en-IN')}`;
const money = (p) => (p.price ? `${p.from ? 'From ' : ''}${rupees(p.price)}` : '');

/* ---------- Bag state (kept in this browser only) ---------- */
const STORE = 'zinelogue-bag';
const MAX = 20;
let bag = [];
try {
  bag = JSON.parse(localStorage.getItem(STORE) || '[]')
    .filter((i) => i && byKey.has(i.key))
    .map((i) => ({ key: i.key, qty: Math.max(1, Math.min(MAX, Number(i.qty) || 1)), note: String(i.note || '') }));
} catch {
  bag = [];
}
const save = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(bag));
  } catch {
    /* private mode: the bag still works until the tab closes */
  }
};
const count = () => bag.reduce((n, i) => n + i.qty, 0);

// Adds up the pieces that have a price; `open` is true when the final figure can still move.
function total() {
  let sum = 0;
  let open = false;
  bag.forEach((item) => {
    const p = byKey.get(item.key);
    if (p.price) sum += p.price * item.qty;
    if (!p.price || p.from) open = true;
  });
  return { sum, open };
}

// The piece's photo shrinks and travels into the bag button.
function flyToBag(from, piece) {
  const target = $('bag-open');
  const bump = () => {
    target.classList.remove('bump');
    void target.offsetWidth;
    target.classList.add('bump');
  };
  if (calm || !from || !target.animate) return bump();
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const x0 = a.left + a.width / 2;
  const y0 = a.top + a.height / 2;
  const dx = b.left + b.width / 2 - x0;
  const dy = b.top + b.height / 2 - y0;
  const fly = el('div', { className: 'fly' });
  fly.append(el('img', { src: piece.thumb, alt: '' }));
  document.body.append(fly);
  const time = { duration: 700, fill: 'forwards' };
  fly.animate([{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${x0 + dx}px, ${y0}px)` }], {
    ...time,
    easing: 'ease-in',
  });
  fly.firstChild.animate(
    [
      { transform: 'translateY(0) scale(1)', opacity: 1 },
      { transform: `translateY(${Math.min(dy * 0.5, -40)}px) scale(0.8)`, opacity: 1, offset: 0.5 },
      { transform: `translateY(${dy}px) scale(0.25)`, opacity: 0.4 },
    ],
    { ...time, easing: 'ease-out' },
  ).onfinish = () => {
    fly.remove();
    bump();
  };
}

function addToBag(key, qty = 1, note = '', from = null) {
  const item = bag.find((i) => i.key === key);
  if (item) {
    item.qty = Math.min(MAX, item.qty + qty);
    if (note) item.note = note;
  } else {
    bag.push({ key, qty, note });
  }
  save();
  renderBag();
  flyToBag(from, byKey.get(key));
  toast(byKey.get(key));
}

/* ---------- Toast ---------- */
const toastEl = $('toast');
let toastTimer;
function toast(p) {
  $('toast-img').src = p.thumb;
  $('toast-text').textContent = p.title;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
}
$('toast-view').addEventListener('click', () => {
  toastEl.classList.remove('show');
  openBag();
});

/* ---------- Header, reveal, drift ---------- */
const header = document.querySelector('.header');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const io = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }),
  { threshold: 0.12 },
);
document.querySelectorAll('.reveal').forEach((node) => io.observe(node));

// The three hero photos drift at slightly different speeds while you scroll.
const drifters = [...document.querySelectorAll('[data-drift]')];
if (!calm && drifters.length) {
  let queued = false;
  const drift = () => {
    queued = false;
    if (scrollY > innerHeight * 1.5) return;
    drifters.forEach((node) => (node.style.translate = `0 ${(scrollY * node.dataset.drift).toFixed(1)}px`));
  };
  addEventListener(
    'scroll',
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(drift);
      }
    },
    { passive: true },
  );
}

$('menu-open').addEventListener('click', () => $('menu').showModal());

/* ---------- Stepper helper ---------- */
function stepper(value, onChange) {
  const wrap = el('div', { className: 'stepper' });
  const minus = el('button', { type: 'button', textContent: '−' });
  const out = el('output', { textContent: value });
  const plus = el('button', { type: 'button', textContent: '+' });
  minus.setAttribute('aria-label', 'Decrease quantity');
  plus.setAttribute('aria-label', 'Increase quantity');
  const set = (v) => {
    value = Math.max(1, Math.min(MAX, v));
    out.textContent = value;
    minus.disabled = value === 1;
    plus.disabled = value === MAX;
    onChange(value);
  };
  minus.disabled = value === 1;
  minus.addEventListener('click', () => set(value - 1));
  plus.addEventListener('click', () => set(value + 1));
  wrap.append(minus, out, plus);
  return wrap;
}

/* ---------- Viewer ---------- */
const viewer = $('viewer');
const stage = viewer.querySelector('.viewer-stage');
let piece = pieces[0];
let shot = 0;
let viewQty = 1;

function showShot(i) {
  shot = (i + piece.images.length) % piece.images.length;
  const src = piece.images[shot].full;
  const img = $('v-img');
  img.classList.remove('ready');
  img.src = src;
  img.alt = `${piece.title}, photo ${shot + 1} of ${piece.images.length}`;
  const shown = () => img.src.endsWith(src) && img.classList.add('ready');
  (img.decode ? img.decode() : Promise.resolve()).then(shown, shown);
  [...$('v-strip').children].forEach((b, n) => b.setAttribute('aria-current', n === shot));
}

function showPiece(key) {
  piece = byKey.get(key);
  $('v-cat').textContent = piece.category;
  $('v-title').textContent = piece.title;
  $('v-price').textContent = money(piece) || 'Price on request';
  $('v-blurb').textContent = piece.blurb;
  $('v-note').value = bag.find((b) => b.key === piece.key)?.note || '';
  const askWa = $('v-ask-wa');
  if (askWa) askWa.href = waLink(`Hi ${brand}! I have a question about ${piece.title}.`);

  const many = piece.images.length > 1;
  stage.classList.toggle('single', !many);
  $('v-strip').replaceChildren(
    ...(many
      ? piece.images.map((im, n) => {
          const b = el('button', { type: 'button' });
          b.setAttribute('aria-label', `Photo ${n + 1}`);
          b.append(el('img', { src: im.thumb, alt: '' }));
          b.addEventListener('click', () => showShot(n));
          return b;
        })
      : []),
  );
  showShot(0);

  viewQty = 1;
  $('v-qty').replaceChildren(stepper(1, (v) => (viewQty = v)));

  const more = pieces.filter((o) => o.folder === piece.folder && o.key !== piece.key).slice(0, 4);
  $('v-more').hidden = more.length === 0;
  $('v-more-cat').textContent = piece.category;
  $('v-thumbs').replaceChildren(
    ...more.map((o) => {
      const b = el('button', { type: 'button' });
      b.setAttribute('aria-label', `View ${o.title}`);
      b.append(el('img', { src: o.thumb, alt: '', loading: 'lazy' }));
      b.addEventListener('click', () => showPiece(o.key));
      return b;
    }),
  );
  viewer.querySelector('.viewer-panel').scrollTop = 0;
  viewer.scrollTop = 0;
}

document.querySelectorAll('[data-open]').forEach((node) =>
  node.addEventListener('click', () => {
    showPiece(node.dataset.open);
    viewer.showModal();
  }),
);
$('v-prev').addEventListener('click', () => showShot(shot - 1));
$('v-next').addEventListener('click', () => showShot(shot + 1));
viewer.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea') || piece.images.length < 2) return;
  if (e.key === 'ArrowLeft') showShot(shot - 1);
  if (e.key === 'ArrowRight') showShot(shot + 1);
});

// Swipe between photos on a phone
let swipeX = null;
stage.addEventListener('touchstart', (e) => (swipeX = e.touches[0].clientX), { passive: true });
stage.addEventListener(
  'touchend',
  (e) => {
    if (swipeX === null || piece.images.length < 2) return;
    const dx = e.changedTouches[0].clientX - swipeX;
    swipeX = null;
    if (Math.abs(dx) > 48) showShot(shot + (dx < 0 ? 1 : -1));
  },
  { passive: true },
);

$('v-add').addEventListener('click', () => {
  const from = $('v-add').getBoundingClientRect();
  viewer.close();
  addToBag(piece.key, viewQty, $('v-note').value.trim(), { getBoundingClientRect: () => from });
});

/* Quick add from the grid */
document
  .querySelectorAll('[data-add]')
  .forEach((node) => node.addEventListener('click', () => addToBag(node.dataset.add, 1, '', node)));

/* ---------- Bag drawer ---------- */
const bagEl = $('bag');
function showForm() {
  $('bag-sent').hidden = true;
  $('bag-items').hidden = false;
  renderBag();
}
function openBag() {
  if (viewer.open) viewer.close();
  showForm();
  bagEl.showModal();
}
$('bag-open').addEventListener('click', openBag);
document
  .querySelectorAll('[data-close]')
  .forEach((node) => node.addEventListener('click', () => node.closest('dialog').close()));
[viewer, bagEl, $('menu')].forEach((d) => d.addEventListener('click', (e) => e.target === d && d.close()));

function renderTotal() {
  const { sum, open } = total();
  $('bag-count').textContent = count();
  $('bag-total').hidden = !bag.length || !sum;
  $('bag-total-value').textContent = `${open ? 'From ' : ''}${rupees(sum)}`;
  $('bag-total-note').textContent = open
    ? 'Some pieces are priced to your request. The final price is confirmed in the chat.'
    : 'Delivery is extra. The final price is confirmed in the chat.';
}

function renderBag() {
  const n = count();
  $('bag-count').hidden = n === 0;
  $('bag-open').setAttribute('aria-label', n ? `Open bag, ${n} item${n > 1 ? 's' : ''}` : 'Open bag');
  $('bag-empty').hidden = n > 0;
  $('bag-form').hidden = n === 0;
  renderTotal();

  document.querySelectorAll('[data-add]').forEach((node) => {
    const inBag = bag.some((i) => i.key === node.dataset.add);
    node.classList.toggle('in-bag', inBag);
    const title = byKey.get(node.dataset.add).title;
    node.setAttribute('aria-label', inBag ? `Add another ${title} to bag` : `Add ${title} to bag`);
  });

  $('bag-items').replaceChildren(
    ...bag.map((item) => {
      const p = byKey.get(item.key);
      const li = el('li');
      const img = el('img', { src: p.thumb, alt: '' });
      const body = el('div');
      const top = el('div', { className: 'bag-line' });
      const name = el('h3', { textContent: p.title });
      const line = el('b');
      const setLine = () => (line.textContent = p.price ? `${p.from ? 'From ' : ''}${rupees(p.price * item.qty)}` : 'On request');
      setLine();
      top.append(name, line);
      const cat = el('p', {
        className: 'bag-sub',
        textContent: [p.category, p.price && item.qty > 1 ? `${money(p)} each` : ''].filter(Boolean).join(' · '),
      });
      const note = el('input', {
        type: 'text',
        value: item.note || '',
        placeholder: 'Colours, name or initial',
        maxLength: 120,
      });
      note.setAttribute('aria-label', `Note for ${p.title}`);
      note.addEventListener('input', () => {
        item.note = note.value.trim();
        save();
      });
      const row = el('div', { className: 'bag-row' });
      const remove = el('button', { type: 'button', className: 'text-link', textContent: 'Remove' });
      remove.setAttribute('aria-label', `Remove ${p.title}`);
      remove.addEventListener('click', () => {
        bag = bag.filter((i) => i !== item);
        save();
        renderBag();
      });
      row.append(
        stepper(item.qty, (v) => {
          item.qty = v;
          save();
          setLine();
          cat.textContent = [p.category, p.price && v > 1 ? `${money(p)} each` : ''].filter(Boolean).join(' · ');
          renderTotal();
        }),
        remove,
      );
      body.append(top, cat, note, row);
      li.append(img, body);
      return li;
    }),
  );
}

function orderText() {
  const lines = [`Hi ${brand}! I'd like to order:`, ''];
  bag.forEach((item, i) => {
    const p = byKey.get(item.key);
    const cost = p.price ? ` - ${p.from ? 'from ' : ''}${rupees(p.price * item.qty)}` : '';
    lines.push(`${i + 1}. ${p.title} (${p.category}) x ${item.qty}${cost}${item.note ? `\n   Note: ${item.note}` : ''}`);
  });
  const { sum, open } = total();
  if (sum) lines.push('', `Estimated total: ${open ? 'from ' : ''}${rupees(sum)}`);
  const name = $('o-name').value.trim();
  const date = $('o-date').value;
  const extra = $('o-note').value.trim();
  if (name || date || extra) lines.push('');
  if (name) lines.push(`Name: ${name}`);
  if (date) {
    const d = new Date(`${date}T00:00:00`);
    lines.push(`Needed by: ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`);
  }
  if (extra) lines.push(`Details: ${extra}`);
  lines.push('', `Sent from the ${brand} website`);
  return lines.join('\n');
}

async function copyOrder() {
  const text = orderText();
  $('bag-preview').value = text;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// An order needs something in the bag and a name. Returns false (and says why) when it is not ready.
const nameField = $('o-name');
const today = new Date();
$('o-date').min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
function ready() {
  if (!bag.length) return false;
  const ok = nameField.value.trim().length > 0;
  nameField.setAttribute('aria-invalid', !ok);
  $('o-name-error').hidden = ok;
  if (!ok) nameField.focus();
  return ok;
}
nameField.addEventListener('input', () => {
  if (nameField.value.trim()) {
    nameField.removeAttribute('aria-invalid');
    $('o-name-error').hidden = true;
  }
});

function showSent(title, text) {
  $('bag-sent-title').textContent = title;
  $('bag-sent-text').textContent = text;
  $('bag-preview').value = orderText();
  $('bag-form').hidden = true;
  $('bag-items').hidden = true;
  $('bag-total').hidden = true;
  $('bag-sent').hidden = false;
  bagEl.querySelector('.bag-body').scrollTop = 0;
}

// Instagram cannot receive a ready-typed message, so the order is copied as the chat opens.
$('bag-send').addEventListener('click', async (e) => {
  if (!ready()) return e.preventDefault();
  const ok = await copyOrder();
  showSent(
    ok ? 'Order copied' : 'Copy your order',
    ok
      ? 'Instagram is opening in a new tab. Paste the order into the chat and press send.'
      : 'Copy the message below, then paste it into the Instagram chat and press send.',
  );
});
const wa = $('bag-wa');
if (wa) {
  wa.addEventListener('click', (e) => {
    if (!ready()) return e.preventDefault();
    wa.href = waLink(orderText());
    showSent(
      'Almost done',
      'WhatsApp is opening with your order typed out. Press send there to place it. We reply with the final price and delivery.',
    );
  });
}
$('bag-copy').addEventListener('click', async () => {
  if (await copyOrder()) {
    $('bag-copy').textContent = 'Copied';
    setTimeout(() => ($('bag-copy').textContent = 'Copy message'), 2000);
  } else {
    $('bag-preview').select();
  }
});
$('bag-back').addEventListener('click', showForm);
$('bag-clear').addEventListener('click', () => {
  bag = [];
  save();
  showForm();
});

renderBag();
