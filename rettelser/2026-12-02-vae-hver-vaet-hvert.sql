-- Mikkel 2. dec. 2026: hver = væ, hvert = væt. Kan køres flere gange uden skade.
insert into ord (ord, betydning, klasse, varianter, kilde, eksempel, eksempel_da, egn)
values ('væ', 'hver (fælleskøn); intetkøn: væt', 'pron', '{}'::text[], null, null, null, null)
on conflict (ord) do nothing;
update ord set betydning = '1) været 2) hvert (intetkøn af væ = hver: væt gang = hver gang)'
 where ord = 'væt';
update oversaet set sj = 'væ' where da = 'hver' and sj = 'væt';
insert into oversaet (da, sj) values ('hvert', 'væt') on conflict (da) do nothing;
