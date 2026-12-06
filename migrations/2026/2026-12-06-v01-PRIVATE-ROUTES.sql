-- Apply after both SEO generators stop using this function.
revoke execute on function public.get_private_card_routes() from public, anon, authenticated;
grant execute on function public.get_private_card_routes() to service_role;
