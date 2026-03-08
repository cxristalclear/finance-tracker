# Joint Spending Tracker

A web app for tracking joint spending with line-item detail from receipts. Understand spending patterns by category and person over time.

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **OCR**: Google Cloud Vision (primary) + Tesseract.js (fallback)

## Setup

### 1. Environment variables

Copy `.env.example` to `.env.local` and add your Supabase credentials:

```bash
cp .env.example .env.local
```

Get your anon key from [Supabase Dashboard → Project Settings → API](https://supabase.com/dashboard/project/YOUR_PROJECT_ID/settings/api).

### 2. Database migration

Run the initial schema migration in the Supabase SQL Editor:

1. Go to [Supabase Dashboard → SQL Editor](https://supabase.com/dashboard/project/YOUR_PROJECT_ID/sql)
2. Copy the contents of `supabase/migrations/20240215000000_initial_schema.sql`
3. Paste and run

Or use the Supabase CLI if linked:

```bash
supabase db push
```

### 3. Run the app

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign up, then sign in.

## Development Phases

1. **Foundation** – Auth, layout, database schema (done)
2. **Core CRUD** – Transactions, line items, categories (done)
3. **Import & OCR** – CSV import, receipt upload, OCR with Google Vision + OpenAI GPT-4o fallback (done)
4. **Analysis** – Dashboard with summary cards & charts (Recharts), spending by category/person, line item search (done)

## Patterns & Libraries

- **Charts**: Recharts (BarChart for categories, PieChart for person breakdown)
- **OCR Pipeline**: OpenAI GPT-4o Vision (primary) → Google Vision + regex parser (fallback) → Tesseract.js (last resort)
- **Date ranges**: Preset selectors (this month, last 3 months, this year, all time)
- **Data flow**: Server components fetch data, client components handle interactivity
- **Loading states**: Skeleton loading components for dashboard
