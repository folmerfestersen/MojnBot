-- Forslag fra ordbogen kan nu også indeholde den rigsdanske oversættelse af eksemplet.
-- Ønsket af Mikkel 3. dec. 2026. Tilføjer kun kolonnen, hvis den mangler, så den kan køres flere gange uden skade.
alter table public.forslag add column if not exists eksempel_da text check (char_length(eksempel_da) <= 600);
-- Få databasens API til at kende den nye kolonne med det samme
notify pgrst, 'reload schema';
