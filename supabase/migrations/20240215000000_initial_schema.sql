-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- users: synced from Supabase Auth via trigger
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- categories: seed with 12 defaults
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  is_custom BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- transactions
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  merchant TEXT NOT NULL,
  total_amount DECIMAL(12, 2) NOT NULL,
  payment_method TEXT,
  bank_reference TEXT,
  is_reconciled BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- line_items: purchased_by_id = NULL means "Both"
CREATE TABLE public.line_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id UUID NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  category TEXT NOT NULL,
  purchased_by_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- receipts
CREATE TABLE public.receipts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id UUID NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  ocr_data JSONB,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_transactions_date ON public.transactions(date);
CREATE INDEX idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX idx_line_items_transaction_id ON public.line_items(transaction_id);
CREATE INDEX idx_line_items_purchased_by_id ON public.line_items(purchased_by_id);
CREATE INDEX idx_line_items_category ON public.line_items(category);

-- Sync user from auth.users on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at trigger for transactions
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- RLS: simple shared - all authenticated users see all data
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can do everything on users" ON public.users
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can do everything on categories" ON public.categories
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can do everything on transactions" ON public.transactions
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can do everything on line_items" ON public.line_items
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can do everything on receipts" ON public.receipts
  FOR ALL USING (auth.role() = 'authenticated');

-- Storage bucket for receipts (private, authenticated users only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'receipts',
  'receipts',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/heic', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: authenticated users can upload and read receipts
CREATE POLICY "Authenticated users can upload receipts" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'receipts' AND auth.role() = 'authenticated'
  );

CREATE POLICY "Authenticated users can read receipts" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'receipts' AND auth.role() = 'authenticated'
  );

CREATE POLICY "Authenticated users can update receipts" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'receipts' AND auth.role() = 'authenticated'
  );

CREATE POLICY "Authenticated users can delete receipts" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'receipts' AND auth.role() = 'authenticated'
  );

-- Seed categories (PRD: Groceries, Dining Out, Transportation, Utilities, Entertainment, Shopping, Healthcare, Home & Garden, Pet Supplies, Electronics, Personal Care, Other)
INSERT INTO public.categories (name, is_custom) VALUES
  ('Groceries', false),
  ('Dining Out', false),
  ('Transportation', false),
  ('Utilities', false),
  ('Entertainment', false),
  ('Shopping', false),
  ('Healthcare', false),
  ('Home & Garden', false),
  ('Pet Supplies', false),
  ('Electronics', false),
  ('Personal Care', false),
  ('Other', false);
