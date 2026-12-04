// Collection viewer + order bag. No payments: the order is sent as an Instagram message.

const pieces = JSON.parse(document.getElementById('pieces-data').textContent);
const byKey = new Map(pieces.map((p) => [p.key, p]));
const { brand, whatsapp } = document.body.dataset;
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');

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

function addToBag(key, qty = 1, note = '') {
  const item = bag.find((i) => i.key === key);
  if (item) {
    item.qty = Math.min(20, item.qty + qty);
    if (note) item.note = note;
  } else {
    bag.push({ key, qty, note });
  }
  save();
  renderBag();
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
  img.src = p.full;
  img.alt = p.title;
  $('v-cat').textContent = `${p.category} · N° ${pad(p.no)}`;
  $('v-title').textContent = p.title;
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
$('v-add').addEventListener('click', () => {
  addToBag(pieces[current].key, viewQty, $('v-note').value.trim());
  viewer.close();
});

/* Quick add from the grid */
document.querySelectorAll('[data-add]').forEach((el) => el.addEventListener('click', () => addToBag(el.dataset.add)));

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
[viewer, bagEl].forEach((d) => d.addEventListener('click', (e) => e.target === d && d.close()));

function renderBag() {
  const n = count();
  $('bag-count').textContent = n;
  $('bag-count').hidden = n === 0;
  $('bag-open').setAttribute('aria-label', n ? `Open bag, ${n} item${n > 1 ? 's' : ''}` : 'Open bag');
  $('bag-empty').hidden = n > 0;
  $('bag-form').hidden = n === 0;

  document.querySelectorAll('[data-add]').forEach((el) => {
    const inBag = bag.some((i) => i.key === el.dataset.add);
    el.classList.toggle('in-bag', inBag);
    el.textContent = inBag ? '✓' : '+';
  });

  $('bag-items').replaceChildren(
    ...bag.map((item) => {
      const p = byKey.get(item.key);
      const li = document.createElement('li');
      const img = Object.assign(document.createElement('img'), { src: p.thumb, alt: '' });
      const body = document.createElement('div');
      const name = Object.assign(document.createElement('h3'), { textContent: p.title });
      const cat = Object.assign(document.createElement('p'), { className: 'eyebrow', textContent: p.category });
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
        }),
        remove,
      );
      body.append(cat, name, note, row);
      li.append(img, body);
      return li;
    }),
  );
}

function orderText() {
  const lines = [`Hi ${brand}! I'd like to order:`, ''];
  bag.forEach((item, i) => {
    const p = byKey.get(item.key);
    lines.push(`${i + 1}. ${p.title} (${p.category}) x ${item.qty}${item.note ? `\n   Note: ${item.note}` : ''}`);
  });
  const name = $('o-name').value.trim();
  const date = $('o-date').value;
  const extra = $('o-note').value.trim();
  lines.push('');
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
