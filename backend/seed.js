import bcrypt from 'bcryptjs';
import { db } from './db.js';

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('ADMIN_EMAIL və ADMIN_PASSWORD yazın');
const email = ADMIN_EMAIL.toLowerCase();
await db.collection('users').doc(email).set({ name: 'Admin', email, role: 'admin', hash: await bcrypt.hash(ADMIN_PASSWORD, 10) });

const items = [[1,'Zərif səhər',85,'Qarışıq'],[2,'Qızılgül ürəyi',150,'Qızılgül'],[4,'Ağ pionlar',120,'Pion'],[5,'Yasəmən',60,'Qarışıq'],
  [8,'Mavi gecə',180,'Qızılgül'],[11,'Rəngli gerbera',55,'Qarışıq'],[16,'Gül səbəti',130,'Səbət'],[29,'Hortenziya səbəti',140,'Səbət'],
  [30,'Qırmızı ehtiras',200,'Qızılgül'],[31,'Çəhrayı lalələr',90,'Lalə'],[70,'Sarı lalələr',95,'Lalə'],[72,'Bahar lalələri',75,'Lalə']];
const flowers = { 1: 'Qızılgül, lizianthus, alstromeriya', 2: 'Çəhrayı qızılgül, evkalipt', 4: 'Pion', 5: 'Yasəmən', 8: 'Mavi rənglənmiş qızılgül', 11: 'Gerbera, iris', 16: 'Qızılgül, lizianthus', 29: 'Hortenziya, ağ güllər', 30: 'Qırmızı qızılgül', 31: 'Çəhrayı lalə', 70: 'Sarı lalə', 72: 'Qarışıq rəngli lalə' };
for (const [n, name, price, category] of items)
  await db.collection('products').doc(`p${n}`).set({ name, price, category, image: `/product/${n}.jpg`, flowers: flowers[n], description: `${name} – Fidora buketi` });
console.log('Admin və məhsullar yaradıldı');
