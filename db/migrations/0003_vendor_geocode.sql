-- WAY-71: record where each vendor's coordinates came from (Nominatim / OpenStreetMap, ODbL).
-- geocode_status makes vendors without coordinates queryable instead of silently null.

ALTER TABLE vendors
  ADD COLUMN geocode_source TEXT,
  ADD COLUMN geocoded_at DATE,
  ADD COLUMN geocode_status TEXT CHECK (geocode_status IN ('ok', 'failed', 'no_address'));
