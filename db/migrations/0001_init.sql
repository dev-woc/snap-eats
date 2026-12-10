-- snap-eats v1 schema. Boston, MA only. No payment / EBT credential / benefits-case data.

CREATE TYPE vendor_type AS ENUM (
  'farmers_market',
  'farm_stand',
  'mobile_market',
  'csa',
  'grocery_store'
);

-- Status is a field (not a boolean): DUFB can flip suspended -> active if funding returns.
CREATE TYPE incentive_status AS ENUM ('active', 'suspended', 'ended');

CREATE TABLE vendors (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  vendor_type   vendor_type NOT NULL,
  address       TEXT,
  city          TEXT NOT NULL DEFAULT 'Boston' CONSTRAINT vendors_city_is_boston CHECK (city = 'Boston'),
  state         TEXT NOT NULL DEFAULT 'MA' CONSTRAINT vendors_state_is_ma CHECK (state = 'MA'),
  neighborhood  TEXT,
  lat           DOUBLE PRECISION CONSTRAINT vendors_lat_range CHECK (lat BETWEEN 42.0 AND 42.7),
  lng           DOUBLE PRECISION CONSTRAINT vendors_lng_range CHECK (lng BETWEEN -71.5 AND -70.7),
  hours         TEXT,
  accepts_snap  BOOLEAN NOT NULL DEFAULT TRUE,
  source        TEXT NOT NULL,
  source_url    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX vendors_name_address_uniq ON vendors (name, COALESCE(address, ''));
CREATE INDEX vendors_type_idx ON vendors (vendor_type);
CREATE INDEX vendors_latlng_idx ON vendors (lat, lng);

CREATE TABLE incentive_programs (
  id             SERIAL PRIMARY KEY,
  code           TEXT NOT NULL UNIQUE CONSTRAINT incentive_programs_code_chk CHECK (code IN ('HIP', 'DUFB')),
  name           TEXT NOT NULL,
  description    TEXT NOT NULL,
  benefit_text   TEXT NOT NULL,
  funding_source TEXT NOT NULL
);

CREATE TABLE vendor_incentives (
  vendor_id        INTEGER NOT NULL REFERENCES vendors (id) ON DELETE CASCADE,
  program_id       INTEGER NOT NULL REFERENCES incentive_programs (id) ON DELETE CASCADE,
  status           incentive_status NOT NULL,
  status_note      TEXT,
  last_verified_at TIMESTAMPTZ NOT NULL,
  source_url       TEXT,
  PRIMARY KEY (vendor_id, program_id)
);

CREATE INDEX vendor_incentives_program_idx ON vendor_incentives (program_id, status);

-- Email-only accounts. No other PII.
CREATE TABLE users (
  id         SERIAL PRIMARY KEY,
  email      TEXT NOT NULL UNIQUE CONSTRAINT users_email_lower CHECK (email = lower(email)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
