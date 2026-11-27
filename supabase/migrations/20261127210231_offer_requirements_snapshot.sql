alter table public.confirmed_offers add column requirements text not null default '' check(char_length(requirements)<=240);
grant insert(requirements) on public.confirmed_offers to authenticated;
drop policy offer_add on public.confirmed_offers;
create policy offer_add on public.confirmed_offers for insert to authenticated with check ((select auth.uid())=user_id and exists(select 1 from public.intents i where i.id=intent_id and i.user_id=(select auth.uid()) and i.query=product and i.requirements=confirmed_offers.requirements));