-- Record of shared migration 20261208040908 add_card_image_variants_watermark_style.
-- Applied and verified on project cbzytysxtdcqxuckspye before this file was committed.
-- Existing rows stay null. RLS, policies and grants were not changed.

alter table public.card_image_variants
  add column if not exists watermark_style text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'card_image_variants_watermark_style_check'
      and conrelid = 'public.card_image_variants'::regclass
  ) then
    alter table public.card_image_variants
      add constraint card_image_variants_watermark_style_check
      check (
        watermark_style is null
        or watermark_style = any (array['full'::text, 'website'::text])
      );
  end if;
end $$;
