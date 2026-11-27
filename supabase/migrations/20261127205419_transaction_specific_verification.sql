create table public.confirmed_offers (
 id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 intent_id uuid not null, product text not null check(char_length(product) between 3 and 300),
 merchant text not null check(char_length(merchant) between 1 and 120), price integer not null check(price between 1 and 100000000),
 shipping integer not null check(shipping between 0 and 100000000), url text not null check(char_length(url)<=2000 and url ~ '^https://[^/@]+'),
 checked_at timestamptz not null default now(), unique(id,user_id), foreign key(intent_id,user_id) references public.intents(id,user_id) on delete cascade
);
alter table public.personal_assets add constraint personal_assets_id_user_unique unique(id,user_id);
create table public.offer_voucher_checks (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade, offer_id uuid not null, asset_id uuid not null, checked_at timestamptz not null default now(),
 primary key(offer_id,asset_id), foreign key(offer_id,user_id) references public.confirmed_offers(id,user_id) on delete cascade,
 foreign key(asset_id,user_id) references public.personal_assets(id,user_id) on delete cascade
);
create index confirmed_offers_intent_owner_idx on public.confirmed_offers(intent_id,user_id);
create index confirmed_offers_owner_idx on public.confirmed_offers(user_id);
create index voucher_checks_asset_owner_idx on public.offer_voucher_checks(asset_id,user_id);
create index voucher_checks_owner_idx on public.offer_voucher_checks(user_id);
alter table public.confirmed_offers enable row level security;
alter table public.offer_voucher_checks enable row level security;
revoke all on public.confirmed_offers,public.offer_voucher_checks from public,anon,authenticated;
grant select,delete on public.confirmed_offers,public.offer_voucher_checks to authenticated;
grant insert(intent_id,product,merchant,price,shipping,url) on public.confirmed_offers to authenticated;
grant insert(offer_id,asset_id) on public.offer_voucher_checks to authenticated;
grant select,insert,update,delete on public.confirmed_offers,public.offer_voucher_checks to service_role;
create policy offer_read on public.confirmed_offers for select to authenticated using ((select auth.uid())=user_id);
create policy offer_add on public.confirmed_offers for insert to authenticated with check ((select auth.uid())=user_id and exists(select 1 from public.intents i where i.id=intent_id and i.user_id=(select auth.uid()) and i.query=product));
create policy offer_remove on public.confirmed_offers for delete to authenticated using ((select auth.uid())=user_id);
create policy voucher_check_read on public.offer_voucher_checks for select to authenticated using ((select auth.uid())=user_id);
create policy voucher_check_add on public.offer_voucher_checks for insert to authenticated with check ((select auth.uid())=user_id and exists(select 1 from public.confirmed_offers o join public.personal_assets a on a.id=asset_id and a.user_id=o.user_id where o.id=offer_id and o.user_id=(select auth.uid()) and o.checked_at>now()-interval '24 hours' and a.expires_at>now() and a.face<=o.price));
create policy voucher_check_remove on public.offer_voucher_checks for delete to authenticated using ((select auth.uid())=user_id);