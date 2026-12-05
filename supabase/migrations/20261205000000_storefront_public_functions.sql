-- Public, read-only storefront API used by the website.
-- Exposes ONLY public-facing business + product fields (no crm_links, no user emails).

create or replace function public.storefront_business(p_customer uuid)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'id',            c.user_id,
    'business_name', coalesce(nullif(c.business_name, ''), c.name),
    'owner_name',    c.name,
    'phone',         c.phone,
    'location',      c.location,
    'address',       c.address,
    'delivery_days', c.delivery_days,
    'call_hours',    c.call_hours,
    'about',         c.about
  )
  from feeder.customers c
  where c.user_id = p_customer;
$$;

create or replace function public.storefront_products(p_customer uuid)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  with has_own as (
    select exists (select 1 from feeder.customer_products where user_id = p_customer) as v
  )
  select coalesce(json_agg(x order by x.name), '[]'::json)
  from (
    select l.product_id, l.name, l.short_description, l.picture_url,
           coalesce(cp.price, l.price) as price, l.delivery_fee
    from lingo_feeder.products l
    left join feeder.customer_products cp
      on cp.product_id = l.product_id and cp.user_id = p_customer
    where l.active
      and exists (select 1 from feeder.customers c where c.user_id = p_customer)
      and ((select v from has_own) = false or cp.user_id is not null)
  ) x;
$$;

create or replace function public.storefront_product(p_customer uuid, p_product integer)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'product_id',        l.product_id,
    'name',              l.name,
    'short_description', l.short_description,
    'long_description',  l.long_description,
    'price',             coalesce(cp.price, l.price),
    'delivery_fee',      l.delivery_fee,
    'ingredients',       l.ingredients,
    'how_to_use',        l.how_to_use,
    'precautions',       l.precautions,
    'benefits',          l.benefits,
    'picture_url',       l.picture_url,
    'faqs',              l.faqs,
    'updated_at',        l.updated_at
  )
  from lingo_feeder.products l
  left join feeder.customer_products cp
    on cp.product_id = l.product_id and cp.user_id = p_customer
  where l.product_id = p_product
    and l.active
    and exists (select 1 from feeder.customers c where c.user_id = p_customer);
$$;

revoke all on function public.storefront_business(uuid) from public;
revoke all on function public.storefront_products(uuid) from public;
revoke all on function public.storefront_product(uuid, integer) from public;
grant execute on function public.storefront_business(uuid) to anon, authenticated;
grant execute on function public.storefront_products(uuid) to anon, authenticated;
grant execute on function public.storefront_product(uuid, integer) to anon, authenticated;
