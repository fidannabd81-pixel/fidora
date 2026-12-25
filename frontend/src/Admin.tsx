import { ChangeEvent, FormEvent, useState } from 'react';
import { Order, Product, useOrdersQuery, useProductsQuery, useSendMutation, useUsersQuery } from './store';
const STEPS = ['yeni', 'hazırlanır', 'yolda', 'çatdırıldı'];

function Chart({ title, orders, months }: { title: string; orders: Order[]; months?: boolean }) {
  const fmt = (d: Date) => d.toLocaleDateString('en-GB', months ? { month: '2-digit', year: '2-digit' } : { day: '2-digit', month: '2-digit' });
  const bars = Array.from({ length: months ? 6 : 7 }, (_, i) => {
    const d = new Date(), back = (months ? 5 : 6) - i;
    if (months) d.setMonth(d.getMonth() - back, 1); else d.setDate(d.getDate() - back);
    const label = fmt(d);
    return { label, sum: orders.filter((o) => fmt(new Date(o.createdAt)) === label).reduce((s, o) => s + o.total, 0) };
  });
  const max = Math.max(1, ...bars.map((b) => b.sum));
  return (
    <div className="card">
      <h3 className="mb-2">{title}</h3>
      <div className="flex h-48 items-end gap-2">
        {bars.map((b) => <div key={b.label} className="flex h-full flex-1 flex-col justify-end text-center text-xs">
          <span>{b.sum} ₼</span><div className="rounded-t bg-wine" style={{ height: `${(b.sum / max) * 75}%` }} /><span>{b.label}</span>
        </div>)}
      </div>
    </div>);
}

// Şəkil brauzerdə 600px-ə kiçildilir və bazada mətn kimi saxlanılır
async function shrink(file: File) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = img.width * k; c.height = img.height * k;
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}

export default function Admin() {
  const { data: products = [] } = useProductsQuery();
  const { data: orders = [] } = useOrdersQuery(undefined, { pollingInterval: 10000 });
  const { data: users = [] } = useUsersQuery(undefined, { pollingInterval: 10000 });
  const [send, { isError, isLoading }] = useSendMutation();
  const [tab, setTab] = useState('Statistika');
  const [edit, setEdit] = useState<Product | null>(null);
  const [image, setImage] = useState('');
  const valid = orders.filter((o) => o.status !== 'ləğv edildi');
  const choose = (p: Product | null) => { setEdit(p); setImage(p?.image ?? ''); };
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setImage(await shrink(file).catch(() => ''));
  };
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const res = await send({ url: edit ? `products/${edit.id}` : 'products', method: edit ? 'PUT' : 'POST', body: { ...Object.fromEntries(new FormData(form)), image } });
    if (!res.error) { choose(null); form.reset(); }
  };
  const del = (url: string) => { send({ url, method: 'DELETE' }); };
  const fields = [['name', 'Ad'], ['price', 'Qiymət'], ['category', 'Kateqoriya'], ['flowers', 'Güllər (vergüllə)'], ['description', 'Təsvir']] as const;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">{['Statistika', 'Məhsullar', 'Sifarişlər', 'İstifadəçilər'].map((t) => <button key={t} onClick={() => setTab(t)} className={t === tab ? 'btn' : 'ghost'}>{t}</button>)}</div>
      {isError && <p className="text-red-700">Əməliyyat alınmadı.</p>}
      {tab === 'Statistika' && <>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[['Gəlir', `${valid.reduce((s, o) => s + o.total, 0)} ₼`], ['Sifariş', orders.length], ['İstifadəçi', users.length], ['Məhsul', products.length]].map(([l, v]) => <div key={l} className="card"><p className="text-stone-500">{l}</p><p className="text-3xl text-wine">{v}</p></div>)}
        </div>
        <div className="grid gap-3 md:grid-cols-2"><Chart title="Günlük gəlir (7 gün)" orders={valid} /><Chart title="Aylıq gəlir (6 ay)" orders={valid} months /></div>
      </>}
      {tab === 'Məhsullar' && <>
        <form key={edit?.id ?? 'new'} onSubmit={save} className="card grid gap-2 md:grid-cols-2">
          {fields.map(([k, label]) => <input key={k} name={k} placeholder={label} defaultValue={edit?.[k] ?? ''} type={k === 'price' ? 'number' : 'text'} step="any" required={k === 'name' || k === 'price'} className="inp" />)}
          <input placeholder="Şəkil linki (.jpg, .png)" value={image.startsWith('data:') ? '' : image} onChange={(e) => setImage(e.target.value.trim())} className="inp" />
          <label className="ghost text-center">Şəkil seç<input type="file" accept="image/*" onChange={pick} className="hidden" /></label>
          {image && <img src={image} alt="Seçilmiş şəkil" className="h-32 rounded-xl" />}
          <div className="flex gap-2"><button className="btn" disabled={!image || isLoading}>{edit ? 'Yenilə' : 'Əlavə et'}</button>{edit && <button type="button" className="ghost" onClick={() => choose(null)}>İmtina</button>}</div>
        </form>
        {products.map((p) => <div key={p.id} className="card flex items-center gap-3"><img src={p.image} alt="" className="h-14 w-14 rounded-lg object-cover" /><span className="mr-auto">{p.name} – {p.price} ₼</span><button className="ghost" onClick={() => { choose(p); window.scrollTo(0, 0); }}>Redaktə</button><button className="ghost" onClick={() => del(`products/${p.id}`)}>Sil</button></div>)}
      </>}
      {tab === 'Sifarişlər' && orders.map((o) => (
        <div key={o.id} className="card flex flex-wrap items-center gap-3">
          <div className="mr-auto"><b>{users.find((u) => u.id === o.userId)?.name ?? o.userId}</b> · {o.total} ₼ · {o.payment}<p className="text-sm">{o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</p><p className="text-sm">{o.phone} · {o.address} {o.note && `· ${o.note}`}</p></div>
          <select className="ghost" value={o.status} onChange={(e) => send({ url: `orders/${o.id}`, method: 'PATCH', body: { status: e.target.value } })}>{[...STEPS, 'ləğv edildi'].map((s) => <option key={s}>{s}</option>)}</select>
        </div>))}
      {tab === 'İstifadəçilər' && users.map((u) => {
        const own = orders.filter((o) => o.userId === u.id);
        return (
          <details key={u.id} className="card">
            <summary className="cursor-pointer">{u.name} · {u.email} · {u.role} · {own.length} sifariş</summary>
            {own.map((o) => <p key={o.id} className="text-sm">{new Date(o.createdAt).toLocaleDateString('az')} · {o.items.map((i) => i.name).join(', ')} · {o.total} ₼ · {o.status}</p>)}
            <div className="mt-2 flex gap-2"><button className="ghost" onClick={() => send({ url: `users/${encodeURIComponent(u.id)}`, method: 'PATCH', body: { role: u.role === 'admin' ? 'user' : 'admin' } })}>Rolu dəyiş</button><button className="ghost" onClick={() => del(`users/${encodeURIComponent(u.id)}`)}>Sil</button></div>
          </details>);
      })}
    </div>);
}