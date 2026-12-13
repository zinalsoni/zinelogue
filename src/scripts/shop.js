// Collection viewer + order bag. No payments: the order is sent as an Instagram message.

const pieces = JSON.parse(document.getElementById('pieces-data').textContent);
const byKey = new Map(pieces.map((p) => [p.key, p]));
const { brand, whatsapp, currency } = document.body.dataset;
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');
const rupees = (n) => `${currency}${n.toLocaleString('en-IN')}`;
const money = (p) => (p.price ? `${p.from ? 'From ' : ''}${rupees(p.price)}` : '');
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

/* ---------- Bag state (kept in this browser only) ---------- */
const STORE = 'zinelogue-bag';
let bag = [];
try {
  bag = JSON.parse(localStorage.getItem(STORE) || '[]').filter((i) => byKey.has(i.key));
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

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// A little flower hops from where you tapped into the bag button.
function flyToBag(from) {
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
  const fly = document.createElement('div');
  fly.className = 'fly';
  fly.innerHTML = '<svg viewBox="0 0 100 100"><use href="#flower"></use></svg>';
  document.body.append(fly);
  const time = { duration: 750, fill: 'forwards' };
  // sideways at a steady pace, upwards with a lift first: together they make an arc
  fly.animate([{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${x0 + dx}px, ${y0}px)` }], {
    ...time,
    easing: 'ease-in',
  });
  fly.firstChild.animate(
    [
      { transform: 'translateY(0) scale(0.4) rotate(0deg)' },
      { transform: `translateY(${Math.min(dy * 0.5, -60)}px) scale(1.3) rotate(160deg)`, offset: 0.45 },
      { transform: `translateY(${dy}px) scale(0.5) rotate(320deg)` },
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
    item.qty = Math.min(20, item.qty + qty);
    if (note) item.note = note;
  } else {
    bag.push({ key, qty, note });
  }
  save();
  renderBag();
  flyToBag(from);
  toast(`${byKey.get(key).title} added to your bag`);
}

/* ---------- Toast ---------- */
const toastEl = $('toast');
let toastTimer;
function toast(text) {
  $('toast-text').textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
}
$('toast-view').addEventListener('click', () => {
  toastEl.classList.remove('show');
  openBag();
});

/* ---------- Header ---------- */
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
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// The three hero photos drift at slightly different speeds while you scroll.
const drifters = [...document.querySelectorAll('[data-drift]')];
if (!calm && drifters.length) {
  let queued = false;
  const drift = () => {
    queued = false;
    if (scrollY > innerHeight * 1.5) return;
    drifters.forEach((el) => (el.style.translate = `0 ${(scrollY * el.dataset.drift).toFixed(1)}px`));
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

/* ---------- Phone menu ---------- */
$('menu-open').addEventListener('click', () => $('menu').showModal());

/* ---------- Stepper helper ---------- */
function stepper(value, onChange) {
  const wrap = document.createElement('div');
  wrap.className = 'stepper';
  const minus = Object.assign(document.createElement('button'), { type: 'button', textContent: '−' });
  const out = Object.assign(document.createElement('output'), { textContent: value });
  const plus = Object.assign(document.createElement('button'), { type: 'button', textContent: '+' });
  minus.setAttribute('aria-label', 'Decrease quantity');
  plus.setAttribute('aria-label', 'Increase quantity');
  const set = (v) => {
    value = Math.max(1, Math.min(20, v));
    out.textContent = value;
    onChange(value);
  };
  minus.addEventListener('click', () => set(value - 1));
  plus.addEventListener('click', () => set(value + 1));
  wrap.append(minus, out, plus);
  return wrap;
}

/* ---------- Viewer ---------- */
const viewer = $('viewer');
let current = 0;
let viewQty = 1;

function showPiece(i) {
  current = (i + pieces.length) % pieces.length;
  const p = pieces[current];
  const img = $('v-img');
  img.classList.remove('ready');
  img.src = p.full;
  img.alt = p.title;
  const shown = () => img.src.endsWith(p.full) && img.classList.add('ready');
  (img.decode ? img.decode() : Promise.resolve()).then(shown, shown);
  $('v-cat').textContent = `${p.category} · N° ${pad(p.no)}`;
  $('v-title').textContent = p.title;
  $('v-price').textContent = money(p) || 'Price on request';
  $('v-blurb').textContent = p.blurb;
  $('v-count').textContent = `${pad(current + 1)} / ${pad(pieces.length)}`;
  $('v-note').value = bag.find((b) => b.key === p.key)?.note || '';
  $('v-ask').textContent = `Ask about ${p.title} on Instagram`;

  viewQty = 1;
  $('v-qty').replaceChildren(stepper(1, (v) => (viewQty = v)));

  const more = pieces.filter((o) => o.folder === p.folder && o.key !== p.key).slice(0, 4);
  $('v-more').hidden = more.length === 0;
  $('v-more-cat').textContent = p.category;
  $('v-thumbs').replaceChildren(
    ...more.map((o) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `View ${o.title}`);
      const t = Object.assign(document.createElement('img'), { src: o.thumb, alt: '', loading: 'lazy' });
      b.append(t);
      b.addEventListener('click', () => showPiece(pieces.indexOf(o)));
      return b;
    }),
  );
  viewer.querySelector('.viewer-panel').scrollTop = 0;
}

document.querySelectorAll('[data-open]').forEach((el) =>
  el.addEventListener('click', () => {
    showPiece(pieces.findIndex((p) => p.key === el.dataset.open));
    viewer.showModal();
  }),
);
$('v-prev').addEventListener('click', () => showPiece(current - 1));
$('v-next').addEventListener('click', () => showPiece(current + 1));
viewer.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea')) return;
  if (e.key === 'ArrowLeft') showPiece(current - 1);
  if (e.key === 'ArrowRight') showPiece(current + 1);
});
// Swipe the photo sideways on a phone
let swipeX = null;
const stage = viewer.querySelector('.viewer-stage');
stage.addEventListener('touchstart', (e) => (swipeX = e.touches[0].clientX), { passive: true });
stage.addEventListener(
  'touchend',
  (e) => {
    if (swipeX === null) return;
    const dx = e.changedTouches[0].clientX - swipeX;
    swipeX = null;
    if (Math.abs(dx) > 48) showPiece(current + (dx < 0 ? 1 : -1));
  },
  { passive: true },
);
$('v-add').addEventListener('click', () => {
  const from = $('v-add').getBoundingClientRect();
  viewer.close();
  addToBag(pieces[current].key, viewQty, $('v-note').value.trim(), { getBoundingClientRect: () => from });
});

/* Quick add from the grid */
document.querySelectorAll('[data-add]').forEach((el) => el.addEventListener('click', () => addToBag(el.dataset.add, 1, '', el)));

/* ---------- Bag drawer ---------- */
const bagEl = $('bag');
function openBag() {
  if (viewer.open) viewer.close();
  $('bag-sent').hidden = true;
  renderBag();
  bagEl.showModal();
}
$('bag-open').addEventListener('click', openBag);
document.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', () => el.closest('dialog').close()));
[viewer, bagEl, $('menu')].forEach((d) => d.addEventListener('click', (e) => e.target === d && d.close()));

function renderBag() {
  const n = count();
  $('bag-count').textContent = n;
  $('bag-count').hidden = n === 0;
  $('bag-open').setAttribute('aria-label', n ? `Open bag, ${n} item${n > 1 ? 's' : ''}` : 'Open bag');
  $('bag-empty').hidden = n > 0;
  $('bag-form').hidden = n === 0;
  renderTotal();

  document.querySelectorAll('[data-add]').forEach((el) => {
    const inBag = bag.some((i) => i.key === el.dataset.add);
    el.classList.toggle('in-bag', inBag);
  });

  $('bag-items').replaceChildren(
    ...bag.map((item) => {
      const p = byKey.get(item.key);
      const li = document.createElement('li');
      const img = Object.assign(document.createElement('img'), { src: p.thumb, alt: '' });
      const body = document.createElement('div');
      const name = Object.assign(document.createElement('h3'), { textContent: p.title });
      const cat = Object.assign(document.createElement('p'), {
        className: 'eyebrow',
        textContent: [p.category, money(p)].filter(Boolean).join(' · '),
      });
      const note = Object.assign(document.createElement('input'), {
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
      const row = document.createElement('div');
      row.className = 'bag-row';
      const remove = Object.assign(document.createElement('button'), {
        type: 'button',
        className: 'text-link',
        textContent: 'Remove',
      });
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
          $('bag-count').textContent = count();
          renderTotal();
        }),
        remove,
      );
      body.append(cat, name, note, row);
      li.append(img, body);
      return li;
    }),
  );
}

function renderTotal() {
  const { sum, open } = total();
  $('bag-total').hidden = !bag.length || !sum;
  $('bag-total-value').textContent = `${open ? 'From ' : ''}${rupees(sum)}`;
  $('bag-total-note').textContent = open
    ? 'Some pieces are priced to your request. The final price is confirmed in the chat.'
    : 'The final price and delivery are confirmed in the chat.';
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
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    ok = false;
  }
  $('bag-sent-title').textContent = ok ? 'Order copied' : 'Copy your order';
  $('bag-sent-text').textContent = ok
    ? 'Instagram is opening in a new tab. Paste the order into the chat and press send.'
    : 'Select the text below and copy it, then paste it into the Instagram chat.';
  return ok;
}

// The link opens the Instagram chat itself; we copy the order at the same moment.
$('bag-send').addEventListener('click', (e) => {
  if (!bag.length) return e.preventDefault();
  copyOrder();
  $('bag-form').hidden = true;
  $('bag-items').hidden = true;
  $('bag-sent').hidden = false;
});
$('bag-copy').addEventListener('click', async () => {
  const ok = await copyOrder();
  if (ok) toast('Order copied');
  else $('bag-preview').select();
});
$('bag-back').addEventListener('click', () => {
  $('bag-sent').hidden = true;
  $('bag-items').hidden = false;
  renderBag();
});
$('bag-clear').addEventListener('click', () => {
  bag = [];
  save();
  $('bag-sent').hidden = true;
  $('bag-items').hidden = false;
  renderBag();
});
const wa = $('bag-wa');
if (wa) {
  wa.addEventListener('click', (e) => {
    if (!bag.length) return e.preventDefault();
    wa.href = `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(orderText())}`;
  });
}

renderBag();
