-- Runs automatically the first time the Postgres container initialises its
-- data volume. Creates one database per microservice (all owned by the
-- default `hotelos` user). Each service migrates its own schema on startup.
--
-- If you ever change databases here, you must recreate the volume:
--   docker compose down -v && docker compose up -d

CREATE DATABASE hotelos_identity     OWNER hotelos;
CREATE DATABASE hotelos_reception    OWNER hotelos;
CREATE DATABASE hotelos_payment      OWNER hotelos;
CREATE DATABASE hotelos_roomservice  OWNER hotelos;
CREATE DATABASE hotelos_housekeeping OWNER hotelos;
CREATE DATABASE hotelos_maintenance  OWNER hotelos;
