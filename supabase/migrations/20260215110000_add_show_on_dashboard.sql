-- Add show_on_dashboard toggle to categories
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS show_on_dashboard BOOLEAN NOT NULL DEFAULT true;

-- Tax should be hidden from dashboard by default
UPDATE public.categories SET show_on_dashboard = false WHERE name = 'Tax';
