
-- ============ Automatisk dagens oe ============
-- Hvert ord får et "lod" pr. dag (md5 af dato + ord), og ordet med det laveste lod vinder.
-- Det giver et tilfældigt ord hver dag, og dagens ord skifter ikke, når der kommer nye ord i ordbogen
-- (kun hvis det nye ord tilfældigvis vinder). Siden og dashboardet bruger begge disse funktioner.
create or replace function public.auto_oe_liste(p_fra date, p_antal int default 1)
returns table (dag date, ord text)
language sql stable security definer set search_path = public as $$
  select d::date,
         (select o.ord from public.ord o
          where o.betydning is not null and char_length(o.ord) > 3 and o.ord = lower(o.ord) and o.ord !~ '[/(]'
            and o.ord <> all (array['mojn','nau','lich','hæ','goj','meje','ålle','hee','jem','wo','vå','gek','soj','daw','jen','tow','trej','fie','syw','ååt','tyyw','klok','ring','pråblem','put','pot','bull','kjø','wie','svat','røj','biel','boch','moe','fae','broe','duels'])
          order by md5(d::date::text || '|' || o.ord) limit 1)
  from generate_series(p_fra, p_fra + (least(greatest(p_antal, 1), 120) - 1), interval '1 day') d
$$;
-- Dagens oe: det planlagte, ellers det automatiske
create or replace function public.dagens_oe() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select d.ord from public.dagens_ord d where d.dag = public.i_dag()),
                  (select a.ord from public.auto_oe_liste(public.i_dag(), 1) a))
$$;
grant execute on function public.auto_oe_liste(date, int) to anon, authenticated;
grant execute on function public.dagens_oe() to anon, authenticated;
