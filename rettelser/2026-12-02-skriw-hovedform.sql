-- Mikkel 2. dec. 2026: "skriw" er hovedformen, "skryw" står som anden stavemåde. Det samme for skriwe/skrywe.
-- Kan køres flere gange uden skade.
update ord set ord = 'skriw',
       varianter = array(select x from unnest(coalesce(varianter, '{}'::text[])) x where x <> 'skriw') || array['skryw']::text[]
 where ord = 'skryw' and not exists (select 1 from ord o where o.ord = 'skriw');
update ord set eksempel = 'Ka do skriw synnejysk?' where ord = 'skriw' and eksempel = 'Ka do skryw synnejysk?';

update ord set ord = 'skriwe',
       varianter = array(select x from unnest(coalesce(varianter, '{}'::text[])) x where x <> 'skriwe') || array['skrywe']::text[]
 where ord = 'skrywe' and not exists (select 1 from ord o where o.ord = 'skriwe');
update ord set eksempel = 'Han skriwe et breww.' where ord = 'skriwe' and eksempel = 'Han skrywe et breww.';

-- Planlagte dagens oe følger med
update dagens_ord set ord = 'skriw' where ord = 'skryw';
update dagens_ord set ord = 'skriwe' where ord = 'skrywe';
