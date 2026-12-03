-- Mikkel 3. dec. 2026: "han" skrives han, ikke hand. Retter alle eksempelsætninger. Kan køres flere gange uden skade.
update ord set eksempel = regexp_replace(regexp_replace(eksempel, '\mhand\M', 'han', 'g'), '\mHand\M', 'Han', 'g')
 where eksempel ~ '\m[Hh]and\M';
