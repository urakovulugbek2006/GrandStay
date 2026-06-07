# Running HotelOS locally (with a customer/guest UI)

This guide runs the **real .NET backend** against a **local PostgreSQL**, with
**RabbitMQ** for inter-service events, and seeds realistic fake data so the new
**customer site** has rooms, a menu, and bookings to show.

## What changed

- **New customer/guest UI** under `/guest` (browse & search rooms, register/sign
  in, book, pay & confirm, view "My Trips", order room service, profile). The
  site's home page (`/`) now opens this guest experience; staff still sign in at
  `/login`.
- **Frontend points at the local gateway** (`http://localhost:5000`) by default.
- **`docker-compose.yml`** spins up PostgreSQL + RabbitMQ locally.
- **Per-service `appsettings.Development.json`** with local connection strings,
  a shared JWT signing key, and the RabbitMQ URL.
- **A default manager is auto-seeded** on a fresh database (Development only).
- **`seed-local.sh`** fills in staff, rooms, guests, the menu, and several
  bookings + a room-service order.

> Note: there is **no MongoDB** anywhere in this project — every service uses
> PostgreSQL via EF Core. (The original request mentioned Mongo; this is just to
> confirm nothing Mongo-related needed removing.)

## Prerequisites

- **.NET 8 SDK** — `dotnet --version` should print `8.x`
- **Docker** (for PostgreSQL + RabbitMQ) — or your own local Postgres/RabbitMQ
- **Node.js 18+** and npm (for the frontend)

## 1. Start PostgreSQL + RabbitMQ

From the repository root:

```bash
docker compose up -d
```

This starts:
- PostgreSQL on `localhost:5432` (user `hotelos`, password `hotelos`) and creates
  the six service databases automatically.
- RabbitMQ on `localhost:5672`, management UI at http://localhost:15672
  (`hotelos` / `hotelos`).

*(Prefer not to use Docker? Install Postgres + RabbitMQ yourself, create the six
databases listed in `db/init/01-create-databases.sql`, and make sure the
credentials match the `appsettings.Development.json` files — or edit those.)*

## 2. Run the backend services

Each service migrates its own schema on startup, so no manual EF commands are
needed. Open a terminal **per service** (or use the order below). Start
**Identity first** — it seeds the default manager.

```bash
# from the repository root
dotnet run --project backend/Services/Identity/HotelOS.Identity.API          # :5001
dotnet run --project backend/Services/Reception/HotelOS.Reception.API        # :5002
dotnet run --project backend/Services/Payment/HotelOS.Payment.API            # :5003
dotnet run --project backend/Services/RoomService/HotelOS.RoomService.API    # :5004
dotnet run --project backend/Services/Housekeeping/HotelOS.Housekeeping.API  # :5005
dotnet run --project backend/Services/Maintenance/HotelOS.Maintenance.API    # :5006
dotnet run --project backend/Services/Notification/HotelOS.Notification.API  # :5007
dotnet run --project backend/ApiGateway/HotelOS.ApiGateway                   # :5000
```

Make sure each runs in the **Development** environment so it reads
`appsettings.Development.json` and seeds the manager. `dotnet run` does this by
default; if needed, set it explicitly:

```bash
# macOS / Linux
export ASPNETCORE_ENVIRONMENT=Development
# Windows PowerShell
$env:ASPNETCORE_ENVIRONMENT = "Development"
```

The gateway routes (already configured for localhost) expose everything through
`http://localhost:5000`.

## 3. Seed demo data

With all services up:

```bash
bash seed-local.sh
```

This logs in as the seeded manager and creates staff, all rooms, five guests,
the full menu, and a few bookings — including an **active stay with a
room-service order** for Sophia so the customer UI is populated right away.

## 4. Run the frontend

```bash
cd frontend
npm install
npm run dev          # http://localhost:3000
```

Open **http://localhost:3000** — you'll land on the guest site.

## Accounts

| Who      | Where        | Email                         | Password       |
|----------|--------------|-------------------------------|----------------|
| Manager  | `/login`     | manager@grandstay.com         | `Manager@2026` |
| Guest    | `/guest`     | sophia.williams@example.com   | `Guest@2026`   |
| Staff    | `/login`     | emma.taylor@grandstay.com …   | `Staff@2026`   |

Sign in as **Sophia** at `/guest/login` to see "My Trips" with an active stay,
an upcoming booking, and her room-service order. Other guests share the same
guest password.

## About payments (Stripe is optional)

The Payment service integrates with Stripe. For a local demo you **don't need
real Stripe keys** — placeholders are already in
`backend/Services/Payment/.../appsettings.Development.json` so the service
starts. In the customer UI, "Pay & confirm" will try Stripe and, when it isn't
configured, fall back to confirming the booking directly so the flow completes.

To exercise real card payments, drop your Stripe **test** keys into that file
(`Stripe:SecretKey`, `Stripe:WebhookSecret`) and forward webhooks to
`http://localhost:5003/api/payments/webhook` with the Stripe CLI.

## Customer site map

| Route                    | Purpose                                  |
|--------------------------|------------------------------------------|
| `/guest`                 | Home — hero + date search, room styles   |
| `/guest/rooms`           | Search results (dates + style filter)    |
| `/guest/rooms/[id]`      | Room detail + book                       |
| `/guest/login`           | Guest sign in                            |
| `/guest/register`        | Create a guest account                   |
| `/guest/bookings`        | "My Trips"                               |
| `/guest/bookings/[id]`   | Booking detail: pay, cancel, room service|
| `/guest/dining`          | Browse the room-service menu             |
| `/guest/profile`         | Profile + change password                |

## Troubleshooting

- **Seed can't log in as manager** → ensure the Identity service started in
  Development (it logs "Seeded default Manager" the first time on a fresh DB).
- **Service won't start / DB errors** → confirm `docker compose ps` shows
  Postgres healthy and the six databases exist.
- **Events not flowing (e.g. confirmations)** → confirm RabbitMQ is up at
  `localhost:5672` (management UI at :15672).
- **Reset everything** → `docker compose down -v` (wipes the data volume), then
  start over from step 1.
