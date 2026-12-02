-- "væt" fandtes allerede som "været" (uden betydning), så "hver" kom ikke ind. Begge betydninger samles på ét opslag.
update ord set betydning = '1) været 2) hver, hvert (væt gang = hver gang)'
 where ord = 'væt' and (betydning is null or betydning not like '%hver%');
