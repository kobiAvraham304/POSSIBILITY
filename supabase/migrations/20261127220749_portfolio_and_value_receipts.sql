alter table public.personal_assets add column used_at timestamptz;
create table public.portfolio_settings (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 budget integer not null check(budget between 1 and 100000000)
);
alter table public.portfolio_settings enable row level security;
revoke all on public.portfolio_settings from public,anon,authenticated;
grant select,delete on public.portfolio_settings to authenticated;
grant insert(budget),update(budget) on public.portfolio_settings to authenticated;
create policy portfolio_read on public.portfolio_settings for select to authenticated using ((select auth.uid())=user_id);
create policy portfolio_add on public.portfolio_settings for insert to authenticated with check ((select auth.uid())=user_id);
create policy portfolio_update on public.portfolio_settings for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy portfolio_delete on public.portfolio_settings for delete to authenticated using ((select auth.uid())=user_id);
create table public.value_receipts(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 intent_id uuid not null unique,
 goal_label text not null,
 merchant text not null,
 source_url text not null,
 baseline integer not null check(baseline>0),
 baseline_url text not null,
 cash_paid integer not null check(cash_paid between 0 and 200000000),
 resource_cost integer not null check(resource_cost>=0),
 total integer generated always as (cash_paid+resource_cost) stored,
 delta integer generated always as (baseline-cash_paid-resource_cost) stored,
 asset_id uuid references public.personal_assets(id) on delete set null,
 asset_label text,
 created_at timestamptz not null default now(),
 foreign key(intent_id,user_id) references public.intents(id,user_id) on delete cascade
);
create index value_receipts_owner_idx on public.value_receipts(user_id);
create index value_receipts_asset_idx on public.value_receipts(asset_id);
alter table public.value_receipts enable row level security;
revoke all on public.value_receipts from public,anon,authenticated;
grant select on public.value_receipts to authenticated;
create policy receipts_read on public.value_receipts for select to authenticated using ((select auth.uid())=user_id);
grant select on public.value_receipts,public.portfolio_settings to service_role;
create or replace function public.complete_mission(p_intent uuid,p_offer uuid,p_asset uuid,p_cash integer) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();g record;o record;a record;b record;receipt_id uuid;asset_cost integer:=0;asset_label text:=null;
begin
 if u is null or p_cash is null or p_cash<0 or p_cash>200000000 then raise exception 'invalid_input';end if;
 select * into g from public.intents where id=p_intent and user_id=u for update;
 if not found or g.state<>'active' or g.expires_at<=now() then raise exception 'inactive_goal';end if;
 if exists(select 1 from public.value_receipts where intent_id=p_intent) then raise exception 'already_completed';end if;
 select * into o from public.confirmed_offers where id=p_offer and intent_id=p_intent and user_id=u and product=g.query and requirements=g.requirements and checked_at>now()-interval '24 hours' and checked_at<=now();
 if not found then raise exception 'quote_expired';end if;
 select price+shipping as total,url into b from public.confirmed_offers where intent_id=p_intent and user_id=u and product=g.query and requirements=g.requirements and checked_at>now()-interval '24 hours' and checked_at<=now() order by price+shipping,id limit 1;
 if p_asset is not null then
 select * into a from public.personal_assets where id=p_asset and user_id=u for update;
 if not found or a.used_at is not null or a.expires_at<=now() or a.face>o.price or a.face<=a.cost or not exists(select 1 from public.offer_voucher_checks c where c.offer_id=p_offer and c.asset_id=p_asset and c.user_id=u and c.checked_at>=o.checked_at and c.checked_at>now()-interval '24 hours' and c.checked_at<=now()) then raise exception 'voucher_unavailable';end if;
 asset_cost:=a.cost;asset_label:=a.merchant;
 update public.personal_assets set used_at=now() where id=p_asset and user_id=u;
 end if;
 insert into public.value_receipts(user_id,intent_id,goal_label,merchant,source_url,baseline,baseline_url,cash_paid,resource_cost,asset_id,asset_label)
 values(u,g.id,g.query,o.merchant,o.url,b.total,b.url,p_cash,asset_cost,p_asset,asset_label) returning id into receipt_id;
 update public.intents set state='paused',watch=false where id=g.id and user_id=u;
 return receipt_id;
end $$;
revoke all on function public.complete_mission(uuid,uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.complete_mission(uuid,uuid,uuid,integer) to authenticated;
create or replace function public.clear_asset_checks_on_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (old.merchant,old.face,old.cost,old.terms_url,old.expires_at,old.eligible_merchants,old.restrictions,old.used_at) is distinct from (new.merchant,new.face,new.cost,new.terms_url,new.expires_at,new.eligible_merchants,new.restrictions,new.used_at) then
 delete from public.offer_voucher_checks where asset_id=old.id and user_id=old.user_id;
 end if;
 return new;
end $$;
revoke all on function public.clear_asset_checks_on_change() from public,anon,authenticated;
create trigger invalidate_asset_checks after update on public.personal_assets for each row execute function public.clear_asset_checks_on_change();