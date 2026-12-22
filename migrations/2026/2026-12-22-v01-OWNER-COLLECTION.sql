-- Preserve owner reads and restrict public catalogue rows, including legacy NFS labels.
alter policy cards_select_live_or_owner on public.cards using (
  (select public.is_app_owner()) or
  (lifecycle_status = 'live' and lower(trim(coalesce(availability::text,''))) not in
    ('collection (nfs)','collection(nfs)','nfs','not for sale'))
);
CREATE OR REPLACE FUNCTION public.get_collection_card_order()
 RETURNS TABLE(card_id text, sort_order integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select o.card_id::text,o.sort_order
  from public.collection_card_order o
  join public.cards c on c.id=o.card_id
  where coalesce(c.lifecycle_status::text,'live') = 'live'
    and coalesce(c.availability::text,'Available') in ('Available','Reserved','Sold','Collection (NFS)')
    and c.availability='Collection (NFS)'
    and (select public.is_app_owner())
  order by o.sort_order asc,o.card_id asc;
$function$;
CREATE OR REPLACE FUNCTION public.get_public_seo_cards()
 RETURNS TABLE(id text, name text, card_code text, year text, game text, language text, era text, availability text, lifecycle_status text, set_name text, series text, format text, rarity text, condition text, price text, price_usd text, price_myr text, price_sgd text, thumbnail_url text, grading jsonb, created_at text, updated_at text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select
    c.id::text,
    c.name::text,
    c.card_code::text,
    c.year::text,
    c.game::text,
    c.language::text,
    c.era::text,
    c.availability::text,
    coalesce(c.lifecycle_status::text,'live')::text,
    c.set_name::text,
    c.series::text,
    c.format::text,
    c.rarity::text,
    c.condition::text,
    c.price::text,
    c.price_usd::text,
    c.price_myr::text,
    c.price_sgd::text,
    c.thumbnail_url::text,
    coalesce(c.grading, '[]'::jsonb)::jsonb,
    c.created_at::text,
    c.updated_at::text
  from public.cards c
  where coalesce(c.lifecycle_status::text,'live') = 'live'
    and lower(coalesce(c.availability::text,'available')) not in ('hidden','archived')
    and coalesce(c.availability::text,'Available') in (
      'Available',
      'Reserved',
      'Sold'
    )
  order by c.created_at asc nulls last, c.id asc;
$function$;
CREATE OR REPLACE FUNCTION public.get_public_trending_cards_7d()
 RETURNS TABLE(card_id text, views bigint, unique_views bigint, last_viewed_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select
    e.card_id,
    count(*)::bigint as views,
    count(distinct e.visitor_id)::bigint as unique_views,
    max(e.created_at) as last_viewed_at
  from public.qualified_card_view_events e
  join public.cards c
    on c.id::text = e.card_id
  where coalesce(c.lifecycle_status::text,'live') = 'live'
    and coalesce(c.availability::text,'Available') in ('Available','Reserved','Sold')
    and e.created_at >= now() - interval '7 days'
    and e.created_at <= now()
  group by e.card_id
  having count(*) > 0
  order by
    count(*) desc,
    count(distinct e.visitor_id) desc,
    max(e.created_at) desc,
    e.card_id asc
  limit 100;
$function$;
CREATE OR REPLACE FUNCTION public.get_collection_game_order()
 RETURNS TABLE(game_key text, game_label text, sort_order integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select o.game_key,o.game_label,o.sort_order
  from public.collection_game_order o
  where (select public.is_app_owner())
  order by o.sort_order asc,o.game_key asc;
$function$;
