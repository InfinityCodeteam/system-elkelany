# Deployment Guide — Curtain Store POS

## 1. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) → Create a new project
2. Open the **SQL Editor** → paste the full contents of `supabase/schema.sql` → Run
3. Go to **Authentication** → **Settings** → enable **Email Auth**
4. Go to **Authentication** → **Users** → **Invite user** → create your admin account
5. Copy your project credentials from **Settings → API**:
   - Project URL (looks like `https://xxx.supabase.co`)
   - Anon / public key

---

## 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

---

## 3. Run Locally

```bash
npm install
npm run dev
```

Open:
- **Worker / Cashier**: http://localhost:5173/cashier
- **Admin Login**: http://localhost:5173/login

---

## 4. Deploy to Vercel

### Option A: Vercel CLI
```bash
npm install -g vercel
vercel
```

### Option B: Vercel Dashboard
1. Push this project to GitHub
2. Go to [vercel.com](https://vercel.com) → Import Repository
3. Framework: **Vite** (auto-detected)
4. Add Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy

---

## 5. Supabase RLS Verification

After deployment, verify in Supabase **Table Editor** that:
- Anon users can read `products` and `categories`
- Anon users can insert `sales`, `sale_items`, `stock_movements`
- Only authenticated users can modify `products` and `categories`

---

## Application Routes

| URL | Access | Description |
|-----|--------|-------------|
| `/cashier` | Everyone (workers) | POS + Stock Out |
| `/login` | Everyone | Admin login form |
| `/admin` | Admin (Supabase Auth) | Full management panel |

---

## Roles Explained

### Workers (no login)
- Access `/cashier`
- Enter their name on first visit (saved in browser localStorage)
- Can: create sales, record stock outs
- Cannot: add/edit/delete products, view profit data, access admin

### Admin
- Login at `/login` with Supabase email/password
- Full access to `/admin`
- Can: CRUD products & categories, add stock, view all data & analytics

---

## Database Functions Used

| Function | Called by | Description |
|----------|-----------|-------------|
| `create_sale()` | Worker (cashier) | Creates sale + reduces stock atomically |
| `create_stock_out()` | Worker (cashier) | Records stock removal + reduces stock |
| `create_stock_in()` | Admin | Records stock arrival + increases stock |

All three are `SECURITY DEFINER` functions — they run with elevated DB permissions so anon users can safely update product stock without direct UPDATE access.

---

## Troubleshooting

**"Missing Supabase environment variables"**
→ Ensure `.env` file exists and variables start with `VITE_`

**Workers can't create sales**
→ Check RLS policies: `sales_insert` and `sale_items_insert` should have `USING (true)`

**Admin login not working**
→ Ensure the user was created in Supabase Auth with a verified email

**Charts show no data**
→ Create some test sales via the cashier, then refresh the admin dashboard
