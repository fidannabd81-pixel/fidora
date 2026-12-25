# Fidora – gül buketlərinin onlayn mağazası
React, TypeScript, Tailwind, Redux Toolkit, RTK Query, React Router · Node/Express, Firestore, JWT, bcrypt.
Funksiyalar: qeydiyyat/giriş, user və admin rolları, kataloq, axtarış, səbət, sifariş, admin panel (məhsul, sifariş, istifadəçi).

## 1. Firebase
1. console.firebase.google.com → Add project.
2. Build → Firestore Database → Create database → production mode.
3. Project settings → Service accounts → Generate new private key. Bu fayl gizlidir, GitHub-a atmayın.

## 2. Lokal işə salmaq
1. `backend/.env.example` faylını `.env` adı ilə kopyalayın və doldurun. JSON-u bir sətrə salmaq: `node -e "console.log(JSON.stringify(require('./serviceAccount.json')))"`
2. `cd backend && npm install && npm run seed && npm start`
3. Yeni terminal: `frontend/.env.example` → `.env`; `cd frontend && npm install && npm run dev`

## 3. Deploy
1. Layihəni GitHub-a yükləyin (`.env` getməməlidir).
2. Render → New Web Service: Root Directory `backend`, Build `npm install`, Start `npm start`. Environment: JWT_SECRET, FIREBASE_SERVICE_ACCOUNT, CLIENT_URL.
3. Vercel → New Project: Root Directory `frontend`. Environment: VITE_API_URL = `https://SIZIN-API.onrender.com/api`.
4. Render-də CLIENT_URL = Vercel ünvanı (sonda `/` olmadan) və yenidən deploy edin.

## Təhvil
GitHub linki, Vercel linki, Render linki, admin email və şifrəsi (seed zamanı yazdığınız).
