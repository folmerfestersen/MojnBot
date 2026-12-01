-- ============ Dagens oe (planlægges i dashboardet) ============
create table if not exists public.dagens_ord (
  dag      date primary key,
  ord      text not null check (char_length(trim(ord)) between 1 and 120),
  valgt_af text,
  oprettet timestamptz not null default now()
);
create or replace function public.dagens_ord_foer() returns trigger
language plpgsql security definer set search_path = public as $$
begin new.ord := trim(new.ord); new.valgt_af := public.mit_navn(); return new; end $$;
drop trigger if exists dagens_ord_foer on public.dagens_ord;
create trigger dagens_ord_foer before insert or update on public.dagens_ord for each row execute function public.dagens_ord_foer();
drop trigger if exists log_dagens_ord on public.dagens_ord;
create trigger log_dagens_ord after insert or update or delete on public.dagens_ord for each row execute function public.log_aendring('dag');
alter table public.dagens_ord enable row level security;
drop policy if exists "alle ser i dag" on public.dagens_ord;
drop policy if exists "admin planlaegger" on public.dagens_ord;
-- Alle kan se dagens og tidligere dages oe, men ikke de kommende (så overraskelsen holder)
create policy "alle ser i dag" on public.dagens_ord for select using (dag <= public.i_dag());
create policy "admin planlaegger" on public.dagens_ord for all to authenticated using (public.er_admin()) with check (public.er_admin());
grant select on public.dagens_ord to anon, authenticated;
grant insert, update, delete on public.dagens_ord to authenticated;
