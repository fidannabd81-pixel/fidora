import { FormEvent, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { clear, remove, RootState, useOrdersQuery, useSendMutation } from './store';

export function Cart() {
  const { cart, session } = useSelector((s: RootState) => s.app);
  const [send, { isLoading }] = useSendMutation();
  const [payment, setPayment] = useState('nağd');
  const [card, setCard] = useState('');
  const [message, setMessage] = useState('');
  const dispatch = useDispatch();
  const order = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (payment === 'kart' && card.replace(/\s/g, '') !== '4242424242424242') return setMessage('Yalnız test kartı: 4242 4242 4242 4242');
    const body = { ...Object.fromEntries(new FormData(e.currentTarget)), payment, items: cart.map(({ id, qty }) => ({ id, qty })) };
    const res = await send({ url: 'orders', method: 'POST', body });
    if (res.error) return setMessage('Sifariş göndərilmədi.');
    dispatch(clear());
    setMessage('Sifariş qəbul edildi ✿');
  };
  return (
    <div className="card mx-auto max-w-xl space-y-3">
      <h2 className="text-2xl">Səbət</h2>
      {cart.map((i) => <div key={i.id} className="flex justify-between"><span>{i.name} × {i.qty}</span><span>{i.price * i.qty} ₼ <button onClick={() => dispatch(remove(i.id))}>✕</button></span></div>)}
      <p className="text-xl">Cəmi: {cart.reduce((s, i) => s + i.price * i.qty, 0)} ₼</p>
      {message && <p className="text-wine">{message}</p>}
      {!cart.length ? <Link to="/orders" className="underline">Sifarişlərimə bax</Link> : !session ? <Link className="btn inline-block" to="/login">Sifariş üçün daxil olun</Link> : (
        <form onSubmit={order} className="space-y-2">
          <input name="phone" placeholder="Telefon" required className="inp" />
          <input name="address" placeholder="Ünvan" required className="inp" />
          <textarea name="note" placeholder="Açıqca üçün qeyd" className="inp" />
          {[['nağd', '💵 Qapıda nağd'], ['kart', '💳 Kartla (test)']].map(([v, label]) => <label key={v} className="mr-4"><input type="radio" checked={payment === v} onChange={() => setPayment(v)} /> {label}</label>)}
          {payment === 'kart' && <input value={card} onChange={(e) => setCard(e.target.value)} placeholder="Test kartı: 4242 4242 4242 4242" className="inp" />}
          {payment === 'kart' && <p className="text-sm">Bu nümunə ödənişdir, real kart məlumatı yazmayın.</p>}
          <button className="btn w-full" disabled={isLoading}>Sifariş et</button>
        </form>)}
    </div>);
}

const steps = ['yeni', 'hazırlanır', 'yolda', 'çatdırıldı'];

export function Orders() {
  const email = useSelector((s: RootState) => s.app.session?.user.email);
  const { data = [] } = useOrdersQuery(undefined, { pollingInterval: 10000 });
  const mine = data.filter((o) => o.userId === email);
  const [send, { isError, isLoading }] = useSendMutation();
  const saveNote = (e: FormEvent<HTMLFormElement>, id: string) => {
    e.preventDefault();
    send({ url: `orders/${id}/note`, method: 'PATCH', body: { note: new FormData(e.currentTarget).get('note') } });
  };
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h2 className="text-2xl">Sifarişlərim</h2>
      {!mine.length && <p>Hələ sifariş yoxdur.</p>}
      {isError && <p className="text-red-700">Qeyd saxlanmadı.</p>}
      {mine.map((o) => (
        <article key={o.id} className="card space-y-2">
          <p>{new Date(o.createdAt).toLocaleString('az')} · <b>{o.total} ₼</b> · {o.payment === 'kart' ? 'Kart (test)' : 'Qapıda nağd'}</p>
          <p>{o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</p>
          {o.status === 'ləğv edildi' ? <p className="text-red-700">Ləğv edildi</p> : (
            <div className="grid grid-cols-4 gap-1 text-center text-sm">
              {steps.map((s, i) => <div key={s} className={`border-t-4 pt-1 ${i <= steps.indexOf(o.status) ? 'border-wine text-wine' : 'border-stone-200 text-stone-400'}`}>{s}</div>)}
            </div>)}
          {o.status === 'çatdırıldı' || o.status === 'ləğv edildi' ? o.note && <p>Qeyd: {o.note}</p> : (
            <form onSubmit={(e) => saveNote(e, o.id)} className="flex gap-2">
              <input name="note" maxLength={300} defaultValue={o.note} placeholder="Sifarişə qeyd yazın" className="inp" />
              <button className="btn" disabled={isLoading}>Saxla</button>
            </form>)}
        </article>))}
    </div>);
}