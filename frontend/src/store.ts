import { configureStore, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export type User = { id: string; name: string; email: string; role: 'user' | 'admin' };
export type Product = { id: string; name: string; price: number; category: string; flowers?: string; image: string; description: string };
export type CartItem = Product & { qty: number };
export type Order = { id: string; userId: string; userName?: string; payment?: string; createdAt: number; total: number; status: string; address: string; phone: string; note: string; items: { id: string; name: string; qty: number }[] };
type Session = { user: User; token: string };

const load = <T,>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) ?? '') as T; } catch { return fallback; }
};

const app = createSlice({
  name: 'app',
  initialState: { session: load<Session | null>('session', null), cart: load<CartItem[]>('cart', []), favs: load<string[]>('favs', []) },
  reducers: {
    setSession: (s, a: PayloadAction<Session | null>) => { s.session = a.payload; },
    add: (s, a: PayloadAction<Product>) => {
      const found = s.cart.find((i) => i.id === a.payload.id);
      if (found) found.qty = Math.min(99, found.qty + 1); else s.cart.push({ ...a.payload, qty: 1 });
    },
    remove: (s, a: PayloadAction<string>) => { s.cart = s.cart.filter((i) => i.id !== a.payload); },
    toggleFav: (s, a: PayloadAction<string>) => { s.favs = s.favs.includes(a.payload) ? s.favs.filter((i) => i !== a.payload) : [...s.favs, a.payload]; },
    clear: (s) => { s.cart = []; },
  },
});
export const { setSession, add, remove, clear, toggleFav } = app.actions;

export const api = createApi({
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as { app: { session: Session | null } }).app.session?.token;
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['Data'],
  endpoints: (b) => ({
    auth: b.mutation<Session, { mode: 'login' | 'register'; body: object }>({ query: ({ mode, body }) => ({ url: `auth/${mode}`, method: 'POST', body }) }),
    products: b.query<Product[], void>({ query: () => 'products', providesTags: ['Data'] }),
    orders: b.query<Order[], void>({ query: () => 'orders', providesTags: ['Data'] }),
    users: b.query<User[], void>({ query: () => 'users', providesTags: ['Data'] }),
    send: b.mutation<unknown, { url: string; method: 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: object }>({ query: (a) => a, invalidatesTags: ['Data'] }),
  }),
});
export const { useAuthMutation, useProductsQuery, useOrdersQuery, useUsersQuery, useSendMutation } = api;

export const store = configureStore({
  reducer: { app: app.reducer, [api.reducerPath]: api.reducer },
  middleware: (d) => d().concat(api.middleware),
});
store.subscribe(() => {
  const { session, cart, favs } = store.getState().app;
  localStorage.setItem('session', JSON.stringify(session));
  localStorage.setItem('favs', JSON.stringify(favs));
  localStorage.setItem('cart', JSON.stringify(cart));
});
export type RootState = ReturnType<typeof store.getState>;
