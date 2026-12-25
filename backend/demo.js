// Təqdimat üçün NÜMUNƏ məlumat. Silmək: node demo.js sil
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { db } from './db.js';

const remove = process.argv[2] === 'sil';
const products = (await db.collection('products').get()).docs.map((d) => ({ id: d.id, ...d.data() }));
if (!products.length) throw new Error('Əvvəlcə npm run seed');
const names = ['Aysel', 'Murad', 'Nigar', 'Tural', 'Ləman', 'Rəşad'];
const statuses = ['çatdırıldı', 'çatdırıldı', 'çatdırıldı', 'yolda', 'hazırlanır', 'yeni'];
const hash = await bcrypt.hash(randomBytes(16).toString('hex'), 10);

for (const [u, name] of names.entries()) {
  const email = `demo${u + 1}@fidora.test`;
  const user = db.collection('users').doc(email);
  if (remove) await user.delete(); else await user.set({ name: `${name} (demo)`, email, role: 'user', hash });
  for (let n = 0; n < 5; n++) {
    const order = db.collection('orders').doc(`demo-${u}-${n}`);
    if (remove) { await order.delete(); continue; }
    const p = products[(u * 5 + n) % products.length], qty = 1 + ((u + n) % 2);
    const daysAgo = n < 3 ? (u * 2 + n * 3) % 14 : n * 30 + u * 7;
    await order.set({ userId: email, userName: `${name} (demo)`, items: [{ id: p.id, name: p.name, price: p.price, qty }], total: p.price * qty,
      address: 'Nümunə ünvan', phone: '000', note: '', payment: n % 2 ? 'kart' : 'nağd', status: daysAgo > 3 ? 'çatdırıldı' : statuses[(u + n) % 6], createdAt: Date.now() - daysAgo * 86400000 });
  }
}
console.log(remove ? 'Demo məlumat silindi' : 'Demo məlumat əlavə edildi');
