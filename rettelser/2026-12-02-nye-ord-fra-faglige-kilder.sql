-- Nye ord fra faglige kilder, godkendt af Mikkel 2. dec. 2026. Kan køres flere gange uden skade.

insert into kilder (noegle, titel, url) values
  ('ku-monka', 'Malene Monka: Sønderjysk udtale og bøjning gennem tre generationer, Center for Dialektforskning, Københavns Universitet (2024)', 'https://dialekt.ku.dk/maanedens_emne/soenderjysk-udtale-og-boejning-gennem-tre-generationer/'),
  ('au-varnaes', 'Dialekttræk fra Varnæs, dialektprøver fra Peter Skautrup Centret, Aarhus Universitet', 'https://jysk.au.dk/samlinger/baandsamling/dialektproever/dialekttraekfravarnaes'),
  ('trap-toender', 'Dialekt i Tønder Kommune, Trap Danmark (lex.dk)', 'https://trap.lex.dk/Dialekt_i_T%C3%B8nder_Kommune')
on conflict (noegle) do nothing;

insert into ord (ord, betydning, klasse, varianter, kilde, eksempel, eksempel_da, egn) values
  ('bul', 'bold', 'sb', '{}'::text[], 'ku-monka', 'Æ grif æ bul.', 'Jeg griber bolden.', null),
  ('kælle', 'kælder', 'sb', array['kjoljer']::text[], 'au-varnaes', null, null, null),
  ('væt', 'hver, hvert', 'pron', '{}'::text[], 'au-varnaes', 'væt gang', 'hver gang', null),
  ('vort', 'vores (bruges også foran fælleskøn og flertal)', 'pron', '{}'::text[], 'ku-monka', 'vort børn', 'vores børn', null),
  ('dert', 'deres (bruges også foran fælleskøn og flertal)', 'pron', '{}'::text[], 'ku-monka', 'dert mobiltelefon', 'deres mobiltelefon', null),
  ('stryche', 'stryge', 'vb', array['strych']::text[], 'ku-monka', 'Æ stryche æ baus.', 'Jeg stryger bukserne.', null),
  ('rævgaf', 'røvhul (skældsord)', 'sb', '{}'::text[], 'ku-monka', 'Dit stoe rævgaf!', 'Dit store røvhul!', null),
  ('snafel-a', 'snabel-a, @ (de ældres ord; unge siger snabel-a)', 'sb', '{}'::text[], 'ku-monka', null, null, null),
  ('føftig', 'halvtreds, 50 (gammelt tal, påvirket af tysk)', 'talord', '{}'::text[], 'trap-toender', null, null, 'Tønder'),
  ('søstig', 'tres, 60 (gammelt tal, påvirket af tysk)', 'talord', '{}'::text[], 'trap-toender', null, null, 'Tønder'),
  ('søventig', 'halvfjerds, 70 (gammelt tal, påvirket af tysk)', 'talord', '{}'::text[], 'trap-toender', null, null, 'Tønder'),
  ('tachentig', 'firs, 80 (gammelt tal, påvirket af tysk)', 'talord', '{}'::text[], 'trap-toender', null, null, 'Tønder'),
  ('negentig', 'halvfems, 90 (gammelt tal, påvirket af tysk)', 'talord', '{}'::text[], 'trap-toender', null, null, 'Tønder'),
  ('gebet', 'bøn (af tysk Gebet)', 'sb', '{}'::text[], 'trap-toender', null, null, 'Tønder'),
  ('gebot', 'bud (af tysk Gebot)', 'sb', '{}'::text[], 'trap-toender', null, null, 'Tønder'),
  ('forgi', 'tilgive (af tysk vergeben)', 'vb', array['forgive']::text[], 'trap-toender', null, null, 'Tønder')
on conflict (ord) do nothing;

-- Andre stavemåder
update ord set varianter = coalesce(varianter, '{}'::text[]) || array(select x from unnest(array['wonsde']::text[]) x where not x = any(coalesce(varianter, '{}'::text[]))) where ord = 'vonsde';
update ord set varianter = coalesce(varianter, '{}'::text[]) || array(select x from unnest(array['vonæ']::text[]) x where not x = any(coalesce(varianter, '{}'::text[]))) where ord = 'hvonne';

-- Så man kan finde dem på rigsdansk og bruge dem i Æwersæt (overskriver ikke eksisterende)
insert into oversaet (da, sj) values
  ('bold', 'bul'), ('kælder', 'kælle'), ('hver', 'væt'), ('vores', 'vort'), ('deres', 'dert'),
  ('stryge', 'stryche'), ('røvhul', 'rævgaf'), ('snabel-a', 'snafel-a')
on conflict (da) do nothing;
