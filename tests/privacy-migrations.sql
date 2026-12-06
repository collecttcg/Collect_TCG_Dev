-- Run in an empty disposable database only.
create role anon;
create role authenticated;
create role service_role;
create table public.cards(id text primary key, availability text, lifecycle_status text);
create table public.inventory_card_order(card_id text, sort_order int);
create table public.collection_card_order(card_id text, sort_order int);
create table public.qualified_card_view_events(card_id text, visitor_id text, created_at timestamptz);
create table public.site_session_active_time(active_seconds int, started_at timestamptz);
create function public.is_app_owner() returns boolean language sql as
$$ select current_setting('fixture.owner',true) = 'yes' $$;
create function public.get_site_visit_series(timestamp with time zone,timestamp with time zone) returns int language sql as $$ select 1 $$;
create function public.get_owner_cards() returns int language sql as $$ select 1 $$;
create function public.get_card_sale_snapshots() returns int language sql as $$ select 1 $$;
create function public.get_review_submissions() returns int language sql as $$ select 1 $$;
create function public.get_card_engagement_insights(timestamp with time zone,timestamp with time zone) returns int language sql as $$ select 1 $$;
create function public.save_card_sale_snapshot(text,text,numeric,numeric,numeric,integer,bigint,bigint,bigint,bigint,bigint,bigint) returns int language sql as $$ select 1 $$;
create function public.get_filtered_qualified_card_view_series(timestamp with time zone,timestamp with time zone,text,text) returns int language sql as $$ select 1 $$;
create function public.delete_review(bigint) returns int language sql as $$ select 1 $$;
create function public.moderate_review(bigint,text,boolean) returns int language sql as $$ select 1 $$;
create function public.get_qualified_card_view_totals() returns int language sql as $$ select 1 $$;
create function public.get_private_card_routes() returns int language sql as $$ select 1 $$;
insert into cards values ('a','Available','live'),('b','Collection (NFS)','live'),
 ('h','Hidden','live'),('d','Available','draft'),('x','Collection (NFS)','archived');
insert into inventory_card_order select id,1 from cards;
insert into collection_card_order select id,1 from cards;
insert into qualified_card_view_events select id,'visitor',now() from cards;
insert into site_session_active_time values (150,now());
\ir ../migrations/2026/2026-12-06-v01-PRIVATE-ROUTES.sql
\ir ../migrations/2026/2026-12-06-v01-PUBLIC-FEEDS-AND-OWNER-INSIGHTS.sql
\ir ../migrations/2026/2026-12-06-v01-PRIVATE-ROUTES.sql
\ir ../migrations/2026/2026-12-06-v01-PUBLIC-FEEDS-AND-OWNER-INSIGHTS.sql
set role anon;
do $$
begin
 if (select array_agg(card_id) from public.get_inventory_card_order()) is distinct from array['a'] then raise exception 'inventory visibility'; end if;
 if (select array_agg(card_id) from public.get_collection_card_order()) is distinct from array['b'] then raise exception 'collection visibility'; end if;
 if (select array_agg(card_id order by card_id) from public.get_public_trending_cards_7d()) is distinct from array['a','b'] then raise exception 'trending visibility'; end if;
 if has_function_privilege(current_user,'public.get_owner_cards()','execute') or has_function_privilege(current_user,'public.get_private_card_routes()','execute') or has_function_privilege(current_user,'public.get_site_session_duration_insights(timestamptz,timestamptz)','execute') then raise exception 'anonymous privilege'; end if;
end $$;
set role authenticated;
do $$
begin
 if has_function_privilege(current_user,'public.get_private_card_routes()','execute') then raise exception 'signed-in private routes'; end if;
 begin
  perform * from public.get_site_session_duration_insights(now()-interval '1 day', now());
  raise exception 'Insights unexpectedly available';
 exception when insufficient_privilege then null;
 end;
 perform set_config('fixture.owner','yes',true);
 if (select total_sessions from public.get_site_session_duration_insights(now()-interval '1 day',now())) <> 1 then raise exception 'owner totals'; end if;
end $$;
