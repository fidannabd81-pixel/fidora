import { FormEvent, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { add, api, RootState, toggleFav, setSession, store, useAuthMutation, useProductsQuery, Product } from './store';
import { Cart, Orders } from './Shop';
import Admin from './Admin';
import './index.css';

function Logo() {
  return (
    <svg viewBox="0 0 64 64" className="h-10 w-10" aria-hidden="true">
      <path d="M32 44C22 62 8 60 6 54c8-10 20-10 26-10zM32 44c10 18 24 16 26 10-8-10-20-10-26-10z" fill="#6b705c" />
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="32" cy="17" rx="9" ry="14" fill="#6d1f2c" transform={`rotate(${a} 32 30)`} />)}
      <circle cx="32" cy="30" r="7" fill="#f8efe8" />
      <circle cx="32" cy="30" r="3" fill="#6b705c" />
    </svg>);
}

const useApp = () => useSelector((s: RootState) => s.app);
const values = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };

function Home({ onlyFavs = false }) {
  const { favs } = useApp();
  const { data = [], isLoading, isError } = useProductsQuery();
  const [cat, setCat] = useState('Hamısı');
  const [q, setQ] = useState('');
  const dispatch = useDispatch();
  const [open, setOpen] = useState<Product | null>(null);
  const shown = data.filter((p) => (!onlyFavs || favs.includes(p.id)) && (cat === 'Hamısı' || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase()));
  return (<>
    {onlyFavs ? <h2 className="text-2xl">Sevimlilər {!favs.length && '– hələ boşdur'}</h2> : <section className="grid items-center gap-6 rounded-3xl bg-olive p-8 text-cream md:grid-cols-2">
      <div><h1 className="text-4xl">Hər hiss üçün bir buket</h1><p className="mt-3">Fidora – təzə güllər, sevgi ilə hazırlanmış buketlər.</p></div>
      <img src="/slider/2.jpg" alt="Fidora buketləri" className="max-h-72 w-full rounded-2xl object-cover" />
    </section>}
    <div className="my-6 flex flex-wrap gap-2">
      {['Hamısı', ...new Set(data.map((p) => p.category))].map((c) => <button key={c} onClick={() => setCat(c)} className={c === cat ? 'btn' : 'px-4'}>{c}</button>)}
      <input className="inp max-w-60" placeholder="Axtar..." value={q} onChange={(e) => setQ(e.target.value)} />
    </div>
    {isLoading && <p>Yüklənir... (server ilk dəfə 1 dəqiqəyədək oyana bilər)</p>}
    {isError && <p>Məhsulları yükləmək olmadı.</p>}
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {shown.map((p) => (
        <article key={p.id} className="relative rounded-2xl bg-white p-3 shadow transition hover:-translate-y-1 hover:shadow-xl">
          <button aria-label="Sevimlilərə əlavə et" onClick={() => dispatch(toggleFav(p.id))} className="absolute right-5 top-5 h-10 w-10 cursor-pointer rounded-full bg-white/90 text-2xl text-wine shadow">{favs.includes(p.id) ? '♥' : '♡'}</button>
          <img onClick={() => setOpen(p)} src={p.image} alt={p.name} className="cursor-pointer aspect-square w-full rounded-xl object-cover" />
          <h3 className="mt-2 text-lg">{p.name}</h3><p className="text-sm text-stone-500">{p.description}</p>
          <p className="my-2 text-wine">{p.price} ₼</p>
          <button className="btn w-full" onClick={() => dispatch(add(p))}>Səbətə at</button>
        </article>))}
    </div>
    {open && (
      <div className="fixed inset-0 z-10 grid place-items-center bg-black/50 p-4" onClick={() => setOpen(null)}>
        <div className="card max-h-full max-w-md overflow-auto" onClick={(e) => e.stopPropagation()}>
          <img src={open.image} alt={open.name} className="w-full rounded-xl" />
          <h3 className="mt-3 text-2xl">{open.name} – {open.price} ₼</h3>
          <h4 className="mt-2 text-wine">Buketin tərkibi</h4>
          <ul className="list-inside list-disc">{(open.flowers || 'Tərkib yazılmayıb').split(',').map((f, i) => <li key={i}>{f.trim()}</li>)}</ul>
          <div className="mt-3 flex gap-2"><button className="btn" onClick={() => { dispatch(add(open)); setOpen(null); }}>Səbətə at</button><button className="ghost" onClick={() => setOpen(null)}>Bağla</button></div>
        </div>
      </div>)}
  </>);
}

function Auth() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [auth, { error, isLoading }] = useAuthMutation();
  const dispatch = useDispatch(), go = useNavigate();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    const res = await auth({ mode, body: values(e) });
    if (res.data) { dispatch(setSession(res.data)); go('/'); }
  };
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-3">
      <h2 className="text-2xl">{mode === 'login' ? 'Daxil ol' : 'Qeydiyyat'}</h2>
      {mode === 'register' && <input name="name" placeholder="Ad" required className="inp" />}
      <input name="email" type="email" placeholder="Email" required className="inp" />
      <input name="password" type="password" placeholder="Şifrə" minLength={6} required className="inp" />
      {error && <p className="text-red-700">{'data' in error ? (error.data as { message: string }).message : 'Serverlə əlaqə yoxdur'}</p>}
      <button className="btn w-full" disabled={isLoading}>Təsdiq et</button>
      <button type="button" className="underline" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Hesab yaradın' : 'Hesabım var'}</button>
    </form>);
}

function Layout() {
  const { cart, session } = useApp();
  const dispatch = useDispatch();
  return (
    <div className="mx-auto max-w-6xl p-4">
      <header className="mb-6 flex flex-wrap items-center gap-5">
        <Link to="/" className="mr-auto flex items-center gap-2 text-3xl text-wine"><Logo />Fidora</Link>
        <Link to="/favorites">♡ Sevimlilər</Link>
        {session && <Link to="/orders">Sifarişlərim</Link>}
        <Link to="/cart">Səbət ({cart.reduce((s, i) => s + i.qty, 0)})</Link>
        {session?.user.role === 'admin' && <Link to="/admin">Admin panel</Link>}
        {session ? <button onClick={() => { dispatch(setSession(null)); dispatch(api.util.resetApiState()); }}>Çıxış ({session.user.name})</button> : <Link to="/login">Daxil ol</Link>}
      </header>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Auth />} />
        <Route path="/favorites" element={<Home key="fav" onlyFavs />} />
        <Route path="/orders" element={session ? <Orders /> : <Navigate to="/login" />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/admin" element={session?.user.role === 'admin' ? <Admin /> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      <footer id="contact" className="mt-10 border-t py-6 text-center">Fidora · +994 99 200 20 20</footer>
    </div>);
}

createRoot(document.getElementById('root')!).render(<Provider store={store}><BrowserRouter><Layout /></BrowserRouter></Provider>);