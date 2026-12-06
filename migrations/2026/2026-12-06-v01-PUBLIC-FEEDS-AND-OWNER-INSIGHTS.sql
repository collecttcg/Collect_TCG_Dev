-- Limit public card feeds and Owner RPC privileges on the shared database.

CREATE OR REPLACE FUNCTION public.get_inventory_card_order()
 RETURNS TABLE(card_id text, sort_order integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select o.card_id::text,o.sort_order
  from public.inventory_card_order o
  join public.cards c on c.id=o.card_id
  where coalesce(c.lifecycle_status::text,'live') = 'live'
    and coalesce(c.availability::text,'Available') in ('Available','Reserved','Sold','Collection (NFS)')
    and lower(trim(coalesce(c.availability,'Available'))) not in
        ('reserved','sold','collection (nfs)')
  order by o.sort_order asc,o.card_id asc;
$function$;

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
  order by o.sort_order asc,o.card_id asc;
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
    and coalesce(c.availability::text,'Available') in ('Available','Reserved','Sold','Collection (NFS)')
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

CREATE OR REPLACE FUNCTION public.get_site_session_duration_insights(p_start timestamp with time zone, p_end timestamp with time zone)
 RETURNS TABLE(total_sessions bigint, engaged_2m bigint, engaged_5m bigint, avg_active_seconds numeric, longest_active_seconds integer, bucket_under_30 bigint, bucket_30_119 bigint, bucket_120_299 bigint, bucket_300_plus bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if public.is_app_owner() is not true then
    raise exception 'owner access required' using errcode='42501';
  end if;
  return query select
    count(*)::bigint as total_sessions,
    count(*) filter (where active_seconds >= 120)::bigint as engaged_2m,
    count(*) filter (where active_seconds >= 300)::bigint as engaged_5m,
    coalesce(round(avg(active_seconds)::numeric,1),0) as avg_active_seconds,
    coalesce(max(active_seconds),0)::integer as longest_active_seconds,
    count(*) filter (where active_seconds < 30)::bigint as bucket_under_30,
    count(*) filter (where active_seconds >= 30 and active_seconds < 120)::bigint as bucket_30_119,
    count(*) filter (where active_seconds >= 120 and active_seconds < 300)::bigint as bucket_120_299,
    count(*) filter (where active_seconds >= 300)::bigint as bucket_300_plus
  from public.site_session_active_time
  where started_at >= p_start
    and started_at <= p_end;
end;
$function$;

revoke execute on function
  public.get_site_visit_series(timestamp with time zone,timestamp with time zone),
  public.get_owner_cards(),
  public.get_card_sale_snapshots(),
  public.get_review_submissions(),
  public.get_card_engagement_insights(timestamp with time zone,timestamp with time zone),
  public.save_card_sale_snapshot(text,text,numeric,numeric,numeric,integer,bigint,bigint,bigint,bigint,bigint,bigint),
  public.get_filtered_qualified_card_view_series(timestamp with time zone,timestamp with time zone,text,text),
  public.delete_review(bigint),
  public.moderate_review(bigint,text,boolean),
  public.get_qualified_card_view_totals(),
  public.get_site_session_duration_insights(timestamp with time zone,timestamp with time zone)
from public, anon;
grant execute on function
  public.get_site_visit_series(timestamp with time zone,timestamp with time zone),
  public.get_owner_cards(),
  public.get_card_sale_snapshots(),
  public.get_review_submissions(),
  public.get_card_engagement_insights(timestamp with time zone,timestamp with time zone),
  public.save_card_sale_snapshot(text,text,numeric,numeric,numeric,integer,bigint,bigint,bigint,bigint,bigint,bigint),
  public.get_filtered_qualified_card_view_series(timestamp with time zone,timestamp with time zone,text,text),
  public.delete_review(bigint),
  public.moderate_review(bigint,text,boolean),
  public.get_qualified_card_view_totals(),
  public.get_site_session_duration_insights(timestamp with time zone,timestamp with time zone)
to authenticated, service_role;
