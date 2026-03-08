-- Add Tax and Discounts categories for OCR auto-categorization
INSERT INTO public.categories (name, is_custom) VALUES
  ('Tax', false),
  ('Discounts', false)
ON CONFLICT DO NOTHING;
