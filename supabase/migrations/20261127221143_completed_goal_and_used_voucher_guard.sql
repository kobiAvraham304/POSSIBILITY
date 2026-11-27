create or replace function public.prevent_completed_goal_reactivation() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (new.state='active' or new.watch) and exists(select 1 from public.value_receipts where intent_id=old.id and user_id=old.user_id) then raise exception 'already_completed';end if;
 return new;
end $$;
revoke all on function public.prevent_completed_goal_reactivation() from public,anon,authenticated;
create trigger completed_goal_guard before update on public.intents for each row execute function public.prevent_completed_goal_reactivation();
drop policy voucher_check_add on public.offer_voucher_checks;
create policy voucher_check_add on public.offer_voucher_checks for insert to authenticated with check ((select auth.uid())=user_id and exists(select 1 from public.confirmed_offers o join public.personal_assets a on a.id=asset_id and a.user_id=o.user_id where o.id=offer_id and o.user_id=(select auth.uid()) and o.checked_at>now()-interval '24 hours' and a.expires_at>now() and a.used_at is null and a.face<=o.price));