-- Shared migration: allow watermark_style 'logo' for Logo-only card photos.
-- Live constraint card_image_variants_watermark_style_check currently allows
-- only null, 'full' and 'website'. No RPC reads watermark_style.
-- Apply on the shared Collect TCG project before owners save Logo-only photos.
-- RLS, policies, grants and existing rows are unchanged.

alter table public.card_image_variants
  drop constraint if exists card_image_variants_watermark_style_check;

alter table public.card_image_variants
  add constraint card_image_variants_watermark_style_check
  check (
    watermark_style is null
    or watermark_style = any (array['full'::text, 'website'::text, 'logo'::text])
  );
