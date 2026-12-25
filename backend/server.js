import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from './db.js';

const { JWT_SECRET, CLIENT_URL, PORT = 5000 } = process.env;
if (!JWT_SECRET) throw new Error('JWT_SECRET təyin edilməyib');

const app = express();
app.use(cors({ origin: CLIENT_URL?.split(',') ?? false }));
app.use(express.json({ limit: '1mb' }));

const users = db.collection('users'), products = db.collection('products'), orders = db.collection('orders');
const list = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
const publicUser = ({ name, email, role }) => ({ id: email, name, email, role });
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const h = (fn) => (req, res, next) => fn(req, res).catch(next);
const session = (u) => ({ user: publicUser(u), token: jwt.sign({ id: u.email }, JWT_SECRET, { expiresIn: '7d' }) });
const validId = (id) => typeof id === 'string' && id.length > 0 && !id.includes('/');

// Rol hər sorğuda bazadan oxunur: silinən və ya rolu dəyişən istifadəçi dərhal təsirlənir
const auth = h(async (req, res) => {
  let id;
  try { ({ id } = jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET)); } catch { fail(401, 'Daxil olun'); }
  const snap = await users.doc(id).get();
  if (!snap.exists) fail(401, 'İstifadəçi tapılmadı');
  req.user = snap.data();
});
const guard = (req, res, next) => auth(req, res, next).then(() => req.user && next());
const admin = [guard, (req, res, next) => (req.user.role === 'admin' ? next() : res.status(403).json({ message: 'Yalnız admin' }))];

app.post('/api/auth/register', h(async (req, res) => {
  const name = String(req.body.name ?? '').trim(), email = String(req.body.email ?? '').trim().toLowerCase(), password = String(req.body.password ?? '');
  if (!name || !/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email) || password.length < 6) fail(400, 'Ad, düzgün email və ən azı 6 simvolluq şifrə yazın');
  const user = { name, email, role: 'user', hash: await bcrypt.hash(password, 10) };
  await users.doc(email).create(user).catch((e) => { if (e.code === 6) fail(409, 'Bu email artıq qeydiyyatdadır'); throw e; });
  res.status(201).json(session(user));
}));
app.post('/api/auth/login', h(async (req, res) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const user = validId(email) ? (await users.doc(email).get()).data() : null;
  if (!user || !(await bcrypt.compare(String(req.body.password ?? ''), user.hash))) fail(401, 'Email və ya şifrə səhvdir');
  res.json(session(user));
}));

const productBody = (b) => {
  const p = Object.fromEntries(['name', 'category', 'image', 'description', 'flowers'].map((k) => [k, String(b[k] ?? '').trim()]));
  p.price = Number(b.price);
  if (p.image.length > 700000) fail(400, 'Şəkil çox böyükdür');
  if (!p.name || !p.image || !(p.price > 0)) fail(400, 'Ad, şəkil və müsbət qiymət tələb olunur');
  return p;
};
app.get('/api/products', h(async (req, res) => res.json(list(await products.get()))));
app.post('/api/products', admin, h(async (req, res) => {
  const ref = await products.add(productBody(req.body));
  res.status(201).json({ id: ref.id });
}));
app.put('/api/products/:id', admin, h(async (req, res) => {
  await products.doc(req.params.id).update(productBody(req.body)).catch((e) => { if (e.code === 5) fail(404, 'Məhsul tapılmadı'); throw e; });
  res.json({ ok: true });
}));
app.delete('/api/products/:id', admin, h(async (req, res) => { await products.doc(req.params.id).delete(); res.json({ ok: true }); }));

// Qiymət brauzerdən qəbul edilmir, bazadan hesablanır
app.post('/api/orders', guard, h(async (req, res) => {
  const { items, address, phone, note, payment } = req.body;
  if (!['nağd', 'kart'].includes(payment)) fail(400, 'Ödəniş üsulunu seçin');
  if (!Array.isArray(items) || !items.length || items.length > 50 || !String(address ?? '').trim() || !String(phone ?? '').trim()) fail(400, 'Səbət, ünvan və telefon tələb olunur');
  const lines = await Promise.all(items.map(async (i) => {
    const qty = Number(i?.qty);
    const p = validId(i?.id) ? (await products.doc(i.id).get()).data() : null;
    if (!p || !Number.isInteger(qty) || qty < 1 || qty > 99) fail(400, 'Səbətdə yanlış məhsul var');
    return { id: i.id, name: p.name, price: p.price, qty };
  }));
  const ref = await orders.add({ userId: req.user.email, userName: req.user.name, payment, items: lines, total: lines.reduce((s, l) => s + l.price * l.qty, 0),
    address: String(address).trim(), phone: String(phone).trim(), note: String(note ?? ''), status: 'yeni', createdAt: Date.now() });
  res.status(201).json({ id: ref.id });
}));
app.get('/api/orders', guard, h(async (req, res) => {
  const q = req.user.role === 'admin' ? orders : orders.where('userId', '==', req.user.email);
  res.json(list(await q.get()).sort((a, b) => b.createdAt - a.createdAt));
}));
app.patch('/api/orders/:id', admin, h(async (req, res) => {
  if (!['yeni', 'hazırlanır', 'yolda', 'çatdırıldı', 'ləğv edildi'].includes(req.body.status)) fail(400, 'Yanlış status');
  await orders.doc(req.params.id).update({ status: req.body.status });
  res.json({ ok: true });
}));

app.get('/api/users', admin, h(async (req, res) => res.json(list(await users.get()).map(publicUser))));
app.patch('/api/users/:id', admin, h(async (req, res) => {
  if (req.params.id === req.user.email || !['user', 'admin'].includes(req.body.role)) fail(400, 'Bu dəyişiklik mümkün deyil');
  await users.doc(req.params.id).update({ role: req.body.role });
  res.json({ ok: true });
}));
app.delete('/api/users/:id', admin, h(async (req, res) => {
  if (req.params.id === req.user.email) fail(400, 'Özünüzü silə bilməzsiniz');
  await users.doc(req.params.id).delete();
  res.json({ ok: true });
}));

app.use((err, req, res, next) => {
  if (!err.status) console.error(err);
  res.status(err.status ?? 500).json({ message: err.status ? err.message : 'Server xətası' });
});
app.listen(PORT, () => console.log(`Fidora API: ${PORT}`));
