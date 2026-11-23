-- Hourly readings per area. `ts` is the local Dhaka hour ("2026-11-23T06:00", UTC+6,
-- no DST), exactly as Open-Meteo returns it with timezone=Asia/Dhaka. Past hours are
-- history; future hours are the latest forecast and get overwritten on every run.
CREATE TABLE IF NOT EXISTS hourly (
  area       TEXT    NOT NULL,
  ts         TEXT    NOT NULL,
  -- air quality (Open-Meteo Air Quality API, CAMS model)
  aqi        INTEGER,          -- US AQI (max of pollutant sub-indices)
  aqi_pm25   INTEGER,
  aqi_pm10   INTEGER,
  aqi_no2    INTEGER,
  aqi_o3     INTEGER,
  aqi_co     INTEGER,
  aqi_so2    INTEGER,
  pm25       REAL,             -- µg/m³
  pm10       REAL,
  no2        REAL,
  o3         REAL,
  co         REAL,
  so2        REAL,
  -- weather (Open-Meteo Forecast API)
  temp       REAL,             -- °C
  feels      REAL,             -- apparent temperature °C
  rh         REAL,             -- %
  pprob      REAL,             -- precipitation probability %
  precip     REAL,             -- mm in the hour
  wind       REAL,             -- km/h at 10 m
  gust       REAL,             -- km/h
  uv         REAL,
  vis        REAL,             -- m
  is_day     INTEGER,
  wcode      INTEGER,          -- WMO weather code
  updated_at INTEGER NOT NULL, -- epoch ms of the fetch that wrote this row
  PRIMARY KEY (area, ts)
) WITHOUT ROWID;

-- Sunrise / sunset for the city centre, per local date.
CREATE TABLE IF NOT EXISTS daily_sun (
  date    TEXT PRIMARY KEY,    -- "2026-11-23"
  sunrise TEXT NOT NULL,       -- "2026-11-23T06:13"
  sunset  TEXT NOT NULL
) WITHOUT ROWID;

-- The coordinates Open-Meteo reports back for each area (informational: values are
-- interpolated, so two areas can report the same point and still differ slightly).
CREATE TABLE IF NOT EXISTS area_grid (
  area   TEXT PRIMARY KEY,
  aq_lat REAL, aq_lon REAL,
  wx_lat REAL, wx_lon REAL
) WITHOUT ROWID;

-- Small key/value store: last ingest time, seeded flag, optional station reading.
CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
) WITHOUT ROWID;
