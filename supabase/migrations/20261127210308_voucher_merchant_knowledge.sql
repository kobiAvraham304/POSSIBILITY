alter table public.personal_assets add column eligible_merchants text not null default '' check(char_length(eligible_merchants)<=300);
alter table public.personal_assets add column restrictions text not null default '' check(char_length(restrictions)<=400);
grant insert(eligible_merchants,restrictions) on public.personal_assets to authenticated;