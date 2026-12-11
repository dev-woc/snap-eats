-- WAY-85: expand from Boston-only to all of Massachusetts.
-- state stays pinned to MA (vendors_state_is_ma); city may be any non-empty value.

ALTER TABLE vendors DROP CONSTRAINT vendors_city_is_boston;
ALTER TABLE vendors ADD CONSTRAINT vendors_city_nonempty CHECK (btrim(city) <> '');

ALTER TABLE vendors DROP CONSTRAINT vendors_lat_range;
ALTER TABLE vendors ADD CONSTRAINT vendors_lat_range CHECK (lat BETWEEN 41.2 AND 42.9);

ALTER TABLE vendors DROP CONSTRAINT vendors_lng_range;
ALTER TABLE vendors ADD CONSTRAINT vendors_lng_range CHECK (lng BETWEEN -73.6 AND -69.9);
