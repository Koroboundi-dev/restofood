import { createServer } from 'node:http';
import { readFile, writeFile, stat, mkdir } from 'node:fs/promises';
import { exec } from 'node:child_process';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
const dist = join(root, 'dist');
const dataDir = join(root, 'data');
const uploadsDir = join(dataDir, 'uploads');
const ordersFile = join(dataDir, 'orders.json');
const menuFile = join(dataDir, 'menu.json');
const reviewsFile = join(dataDir, 'reviews.json');
const port = Number(process.env.PORT) || 5600;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'resto2026';
const LIVREUR_CODE = process.env.LIVREUR_CODE || 'resto_livreur2026';
const TOKEN_TTL = 12 * 60 * 60 * 1000;
const STATUSES = ['new', 'prep', 'ready', 'delivered', 'done', 'cancelled'];
const DELIVERY_FEE = 2000;
const FREE_FROM = 20000;
const tokens = new Map();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const str = (v, len) => String(v ?? '').trim().slice(0, len);
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};
const round2 = (n) => Math.round(n * 100) / 100;

async function readJson(file, fallback) {
  try {
    const raw = await readFile(file, 'utf8');
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : fallback;
  } catch {
    return fallback;
  }
}

async function writeJson(file, list) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(file, JSON.stringify(list, null, 2), 'utf8');
}

const readOrders = () => readJson(ordersFile, []);
const writeOrders = (l) => writeJson(ordersFile, l);
const readMenu = () => readJson(menuFile, []);
const writeMenu = (l) => writeJson(menuFile, l);
const readReviews = () => readJson(reviewsFile, []);
const writeReviews = (l) => writeJson(reviewsFile, l);

function json(res, code, data) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function readBody(req, limit = 1_000_000) {
  return new Promise((ok, fail) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        fail(new Error('payload too large'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      try {
        ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch {
        fail(new Error('invalid json'));
      }
    });
    req.on('error', fail);
  });
}

function getToken(req) {
  const m = String(req.headers.authorization || '').match(/^Bearer (.+)$/);
  if (!m) return null;
  const rec = tokens.get(m[1]);
  if (!rec) return null;
  if (rec.exp < Date.now()) {
    tokens.delete(m[1]);
    return null;
  }
  return rec;
}

function authorized(req, role) {
  const rec = getToken(req);
  if (!rec) return false;
  if (role && rec.role !== role) return false;
  return true;
}

function newOrderId(list) {
  const ids = new Set(list.map((o) => o.id));
  let id;
  do {
    id = `RF-${Math.floor(10000 + Math.random() * 90000)}`;
  } while (ids.has(id));
  return id;
}

const slugify = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'plat';

function uniqueDishId(list, base) {
  const ids = new Set(list.map((d) => d.id));
  if (!ids.has(base)) return base;
  let i = 2;
  while (ids.has(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}

const BADGE_TYPES = ['best', 'signature', 'veg', 'new'];
const CATS = ['street', 'pizza', 'sushi', 'pasta', 'bowls', 'grill', 'dessert', 'drinks'];

function normalizeDish(body, existing = {}) {
  const dish = {
    name: str(body.name, 80) || existing.name || '',
    cat: CATS.includes(body.cat) ? body.cat : existing.cat || 'street',
    price: Math.round(num(body.price)) || existing.price || 0,
    img: str(body.img, 500) || existing.img || '1513104890138-7c749659a591',
    desc: str(body.desc, 400) || existing.desc || '',
    ingredients: Array.isArray(body.ingredients)
      ? body.ingredients.map((x) => str(x, 60)).filter(Boolean).slice(0, 12)
      : existing.ingredients || [],
    rating: Math.min(5, Math.max(1, num(body.rating) || existing.rating || 4.8)),
    reviews: Math.round(num(body.reviews)) || existing.reviews || 0,
    time: Math.min(120, Math.max(1, Math.round(num(body.time)) || existing.time || 15)),
  };
  const label = str(body.badgeLabel, 60);
  if (label) {
    dish.badge = { label, type: BADGE_TYPES.includes(body.badgeType) ? body.badgeType : 'best' };
  }
  return dish;
}

async function handleApi(req, res, pathname) {
  if (pathname === '/api/login' && req.method === 'POST') {
    let body;
    try {
      body = await readBody(req, 10_000);
    } catch {
      return json(res, 400, { error: 'Requête invalide.' });
    }
    const pass = str(body.password, 200);
    const role = pass === ADMIN_PASSWORD ? 'admin' : pass === LIVREUR_CODE ? 'livreur' : null;
    if (!role) {
      await new Promise((r) => setTimeout(r, 350));
      return json(res, 401, { error: 'Code incorrect.' });
    }
    const token = randomUUID();
    tokens.set(token, { exp: Date.now() + TOKEN_TTL, role });
    return json(res, 200, { token, role });
  }

  /* ---------- Commandes ---------- */
  if (pathname === '/api/orders' && req.method === 'POST') {
    let body;
    try {
      body = await readBody(req);
    } catch {
      return json(res, 400, { error: 'Requête invalide.' });
    }

    const items = Array.isArray(body.items)
      ? body.items
          .slice(0, 50)
          .map((it) => ({
            id: str(it.id, 40),
            name: str(it.name, 120),
            price: num(it.price),
            qty: Math.max(1, Math.min(99, Math.floor(num(it.qty)))),
          }))
          .filter((it) => it.id && it.name && it.price > 0)
      : [];

    const customer = {
      name: str(body.customer?.name, 80),
      phone: str(body.customer?.phone, 30),
      address: str(body.customer?.address, 300),
      notes: str(body.customer?.notes, 300),
      payment: body.customer?.payment === 'card' ? 'card' : 'cash',
    };

    let location = null;
    if (body.location) {
      const lat = Number(body.location.lat);
      const lng = Number(body.location.lng);
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        location = {
          lat: Math.round(lat * 1e6) / 1e6,
          lng: Math.round(lng * 1e6) / 1e6,
          accuracy: Math.round(Math.min(100000, num(body.location.accuracy))),
        };
      }
    }

    if (!items.length) return json(res, 400, { error: 'Le panier est vide.' });
    if (customer.name.length < 2 || customer.phone.length < 6 || customer.address.length < 5) {
      return json(res, 400, { error: 'Coordonnées incomplètes.' });
    }

    const sub = round2(items.reduce((s, it) => s + it.price * it.qty, 0));
    const promo = body.promo === 'RESTO10' ? 'RESTO10' : null;
    const discount = promo ? round2(sub * 0.1) : 0;
    const net = round2(sub - discount);
    const delivery = net >= FREE_FROM ? 0 : DELIVERY_FEE;
    const total = round2(net + delivery);

    const list = await readOrders();
    const now = new Date().toISOString();
    const order = {
      id: newOrderId(list),
      createdAt: now,
      status: 'new',
      delivered: false,
      customer,
      items,
      promo,
      location,
      totals: { sub, discount, delivery, total },
      history: [{ status: 'new', at: now }],
    };
    list.push(order);
    await writeOrders(list);
    return json(res, 201, { order });
  }

  if (pathname === '/api/orders' && req.method === 'GET') {
    const rec = getToken(req);
    if (!rec) return json(res, 401, { error: 'Non autorisé.' });
    let list = await readOrders();
    if (rec.role === 'livreur') list = list.filter((o) => o.status === 'done');
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return json(res, 200, { orders: list });
  }

  if (pathname.startsWith('/api/orders/') && req.method === 'PATCH') {
    const rec = getToken(req);
    if (!rec) return json(res, 401, { error: 'Non autorisé.' });
    const id = decodeURIComponent(pathname.slice('/api/orders/'.length));
    let body;
    try {
      body = await readBody(req, 10_000);
    } catch {
      return json(res, 400, { error: 'Requête invalide.' });
    }

    const list = await readOrders();
    const order = list.find((o) => o.id === id);
    if (!order) return json(res, 404, { error: 'Commande introuvable.' });

    let changed = false;

    if (Object.prototype.hasOwnProperty.call(body, 'status')) {
      if (rec.role !== 'admin') return json(res, 403, { error: 'Non autorisé.' });
      const status = str(body.status, 20);
      if (!STATUSES.includes(status)) return json(res, 400, { error: 'Statut inconnu.' });
      if (order.status !== status) {
        order.status = status;
        order.history = Array.isArray(order.history) ? order.history : [];
        order.history.push({ status, at: new Date().toISOString() });
        changed = true;
      }
    }

    if (Object.prototype.hasOwnProperty.call(body, 'delivered')) {
      if (rec.role !== 'admin' && rec.role !== 'livreur') {
        return json(res, 403, { error: 'Non autorisé.' });
      }
      if (order.status !== 'done') {
        return json(res, 400, { error: 'Commande non clôturée.' });
      }
      const delivered = Boolean(body.delivered);
      if (Boolean(order.delivered) !== delivered) {
        order.delivered = delivered;
        order.deliveredAt = delivered ? new Date().toISOString() : null;
        changed = true;
      }
    }

    if (changed) await writeOrders(list);
    return json(res, 200, { order });
  }

  /* ---------- Menu ---------- */
  if (pathname === '/api/menu' && req.method === 'GET') {
    return json(res, 200, { dishes: await readMenu() });
  }

  if (pathname === '/api/menu' && req.method === 'POST') {
    if (!authorized(req, 'admin')) return json(res, 401, { error: 'Non autorisé.' });
    let body;
    try {
      body = await readBody(req, 200_000);
    } catch {
      return json(res, 400, { error: 'Requête invalide.' });
    }
    const dish = normalizeDish(body);
    if (dish.name.length < 2 || dish.price <= 0) {
      return json(res, 400, { error: 'Nom et prix obligatoires.' });
    }
    const list = await readMenu();
    const id = uniqueDishId(list, slugify(dish.name));
    list.push({ id, ...dish });
    await writeMenu(list);
    return json(res, 201, { dish: { id, ...dish } });
  }

  if (pathname.startsWith('/api/menu/')) {
    if (!authorized(req, 'admin')) return json(res, 401, { error: 'Non autorisé.' });
    const id = decodeURIComponent(pathname.slice('/api/menu/'.length));
    const list = await readMenu();
    const index = list.findIndex((d) => d.id === id);
    if (index < 0) return json(res, 404, { error: 'Plat introuvable.' });

    if (req.method === 'PATCH') {
      let body;
      try {
        body = await readBody(req, 200_000);
      } catch {
        return json(res, 400, { error: 'Requête invalide.' });
      }
      const dish = normalizeDish(body, list[index]);
      if (dish.name.length < 2 || dish.price <= 0) {
        return json(res, 400, { error: 'Nom et prix obligatoires.' });
      }
      list[index] = { ...list[index], ...dish, id };
      await writeMenu(list);
      return json(res, 200, { dish: list[index] });
    }

    if (req.method === 'DELETE') {
      list.splice(index, 1);
      await writeMenu(list);
      return json(res, 200, { ok: true });
    }
  }

  /* ---------- Avis ---------- */
  if (pathname === '/api/reviews' && req.method === 'GET') {
    const list = (await readReviews()).sort(
      (a, b) => new Date(b.at) - new Date(a.at)
    );
    return json(res, 200, { reviews: list });
  }

  if (pathname === '/api/reviews' && req.method === 'POST') {
    let body;
    try {
      body = await readBody(req, 20_000);
    } catch {
      return json(res, 400, { error: 'Requête invalide.' });
    }
    const name = str(body.name, 60);
    const message = str(body.message, 500);
    const rating = Math.min(5, Math.max(1, Math.round(num(body.rating)) || 5));
    if (name.length < 2) return json(res, 400, { error: 'Indiquez votre nom.' });
    if (message.length < 5) return json(res, 400, { error: 'Votre message est trop court.' });

    const list = await readReviews();
    const review = {
      id: `RV-${Math.floor(10000 + Math.random() * 90000)}`,
      name,
      message,
      rating,
      at: new Date().toISOString(),
    };
    list.push(review);
    await writeReviews(list);
    return json(res, 201, { review });
  }

  if (pathname.startsWith('/api/reviews/') && req.method === 'DELETE') {
    if (!authorized(req, 'admin')) return json(res, 401, { error: 'Non autorisé.' });
    const id = decodeURIComponent(pathname.slice('/api/reviews/'.length));
    const list = await readReviews();
    const next = list.filter((r) => r.id !== id);
    if (next.length === list.length) return json(res, 404, { error: 'Avis introuvable.' });
    await writeReviews(next);
    return json(res, 200, { ok: true });
  }

  /* ---------- Image (upload) ---------- */
  if (pathname === '/api/upload' && req.method === 'POST') {
    if (!authorized(req, 'admin')) return json(res, 401, { error: 'Non autorisé.' });
    let body;
    try {
      body = await readBody(req, 6_000_000);
    } catch {
      return json(res, 400, { error: 'Image trop volumineuse (3 Mo max).' });
    }
    const match = String(body.data || '').match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/);
    if (!match) return json(res, 400, { error: 'Format d’image non pris en charge.' });
    const ext = match[1] === 'jpeg' || match[1] === 'jpg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 3_000_000) {
      return json(res, 400, { error: 'Image trop volumineuse (3 Mo max).' });
    }
    await mkdir(uploadsDir, { recursive: true });
    const filename = `${randomUUID()}.${ext}`;
    await writeFile(join(uploadsDir, filename), buffer);
    return json(res, 201, { url: `/uploads/${filename}` });
  }

  return json(res, 404, { error: 'Route inconnue.' });
}

const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, `http://localhost:${port}`).pathname);

    if (pathname.startsWith('/api/')) {
      await handleApi(req, res, pathname);
      return;
    }

    if (pathname === '/admin' || pathname === '/admin/') {
      res.writeHead(302, { Location: '/admin.html' });
      res.end();
      return;
    }

    if (pathname === '/livreur' || pathname === '/livreur/') {
      res.writeHead(302, { Location: '/livreur.html' });
      res.end();
      return;
    }

    if (pathname.startsWith('/uploads/')) {
      let filePath = normalize(join(uploadsDir, pathname.slice('/uploads/'.length)));
      if (!filePath.toLowerCase().startsWith(uploadsDir.toLowerCase())) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      try {
        const data = await readFile(filePath);
        res.writeHead(200, {
          'Content-Type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'max-age=86400',
        });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('Image introuvable');
      }
      return;
    }

    if (pathname === '/data' || pathname.startsWith('/data/')) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Page introuvable');
      return;
    }

    let filePath = normalize(join(dist, pathname));
    if (!filePath.toLowerCase().startsWith(dist.toLowerCase())) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    let info = null;
    try {
      info = await stat(filePath);
    } catch {
      info = null;
    }
    if (!info && !extname(pathname)) {
      filePath = join(dist, 'index.html');
      try {
        info = await stat(filePath);
      } catch {
        info = null;
      }
    }
    if (!info) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Page introuvable — lancez « npm run build » d’abord.');
      return;
    }
    if (info.isDirectory()) filePath = join(filePath, 'index.html');

    const data = await readFile(filePath);
    res.writeHead(200, {
      'Content-Type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Erreur serveur');
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Le port ${port} est déjà utilisé. Lancez : PORT=5700 node server.mjs`);
  } else {
    console.error(err);
  }
  process.exit(1);
});

server.listen(port, () => {
  const url = `http://localhost:${port}`;
  console.log(`Restofood (React) est en ligne → ${url}`);
  console.log(`Espace équipe → ${url}/admin`);
  if (process.env.NO_OPEN !== '1' && process.platform === 'win32') {
    exec(`start "" "${url}"`);
  }
});
