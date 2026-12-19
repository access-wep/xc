-- Bilingual admin-authored content: every user-facing string an admin writes gets an English twin.
-- Arabic stays the source of truth; the English column is optional and falls back to Arabic when empty.

ALTER TABLE public.motivational_content
  ADD COLUMN IF NOT EXISTS title_en text,
  ADD COLUMN IF NOT EXISTS quote_en text,
  ADD COLUMN IF NOT EXISTS quote_subtext_en text;

COMMENT ON COLUMN public.motivational_content.title_en IS 'English scene title; falls back to title when empty';
COMMENT ON COLUMN public.motivational_content.quote_en IS 'English quote; falls back to quote_ar when empty';
COMMENT ON COLUMN public.motivational_content.quote_subtext_en IS 'English subtext; falls back to quote_subtext when empty';
