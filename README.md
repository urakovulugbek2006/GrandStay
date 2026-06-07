# HotelOS — Real-Time Hotel Management System

HotelOS is a real-time hotel management platform that connects a hotel's four
operational departments — Reception, Housekeeping, Room Service, and
Maintenance — through a single system. It is built as independent
microservices that communicate only through a message broker (no direct
service-to-service calls), with a browser dashboard that updates live over
WebSocket. This README explains how to install the dependencies and run the
whole system from scratch on a fresh machine.

## Tech stack

- **Backend:** C# on .NET 8, ASP.NET Core (one Web API per service)
- **Frontend / dashboard:** Next.js + Tailwind CSS
- **Database:** PostgreSQL — one database per service (run locally via Docker)
- **Message broker:** RabbitMQ, via MassTransit (run locally via Docker)
- **Real-time:** ASP.NET Core SignalR (WebSocket)
- **API gateway:** Ocelot (single entry point on port 5000, validates JWTs)

Everything runs locally with free, open tools — no paid licences or proprietary
software are required.

## Architecture

- Each service owns its own database; no service reads another's database.
- All inter-service communication goes through RabbitMQ as published events and
  subscriptions. Services never call each other directly.
- The API gateway is the single entry point; the frontend talks only to it.
- The Notification service subscribes to broker events and pushes them to the
  dashboard over a SignalR WebSocket hub at `/hotelHub`.

| Service | Port | Database |
|---|---|---|
| API Gateway | 5000 | — |
| Identity | 5001 | hotelos_identity |
| Reception | 5002 | hotelos_reception |
| Payment | 5003 | hotelos_payment |
| RoomService | 5004 | hotelos_roomservice |
| Housekeeping | 5005 | hotelos_housekeeping |
| Maintenance | 5006 | hotelos_maintenance |
| Notification | 5007 | — (stateless) |

## Prerequisites (dependencies)

Install these once before running:

- **.NET 8 SDK** — check with `dotnet --version` (should print `8.x`)
- **Docker Desktop** — used to run PostgreSQL and RabbitMQ locally
- **Node.js 18+** and **npm** — used to run the dashboard

No database or broker needs to be installed by hand; Docker provides both.

## Run from scratch

All commands are run from the repository root unless stated otherwise.

### 1. Start the infrastructure (PostgreSQL + RabbitMQ)

```
docker compose up -d
```

This starts:

- PostgreSQL on `localhost:5433`, user `hotelos`, password `hotelos`, and
  automatically creates the six service databases.
- RabbitMQ on `localhost:5672`, with a management UI at
  http://localhost:15672 (login `hotelos` / `hotelos`).

> The host port is **5433** (mapped to the container's 5432) so it does not
> clash with a PostgreSQL instance already installed on the machine. If you have
> no local PostgreSQL, you can change the mapping to `"5432:5432"` in
> `docker-compose.yml` and the `Port=5433` value to `Port=5432` in each
> `appsettings.Development.json`.

### 2. Start the backend services

Each service is its own process and keeps its terminal open while running.
Open one terminal per service and start **Identity first** — on first run it
migrates its database and seeds the default manager account.

```
dotnet run --project backend/Services/Identity/HotelOS.Identity.API
dotnet run --project backend/Services/Reception/HotelOS.Reception.API
dotnet run --project backend/Services/Payment/HotelOS.Payment.API
dotnet run --project backend/Services/RoomService/HotelOS.RoomService.API
dotnet run --project backend/Services/Housekeeping/HotelOS.Housekeeping.API
dotnet run --project backend/Services/Maintenance/HotelOS.Maintenance.API
dotnet run --project backend/Services/Notification/HotelOS.Notification.API
dotnet run --project backend/ApiGateway/HotelOS.ApiGateway
```

Each service migrates its own schema on startup, so no manual database commands
are needed. A service is ready when it prints a line such as
`Now listening on: http://localhost:5002`.

### 3. Start the dashboard (frontend)

```
cd frontend
npm install
npm run dev
```

The dashboard runs at http://localhost:3000.

### 4. Seed sample data

With all services running, load sample staff, rooms, guests, the room-service
menu, and a few bookings so the dashboard has data to show.

- **Windows (PowerShell):**

  ```
  powershell -ExecutionPolicy Bypass -File .\seed-local.ps1
  ```

- **macOS / Linux:**

  ```
  bash seed-local.sh
  ```

### Entry points

- Guests / customer site: http://localhost:3000
- Staff / operations dashboard sign-in: http://localhost:3000/login

## Default accounts

| Role | Email | Password |
|---|---|---|
| Manager | manager@grandstay.com | Manager@2026 |
| Staff (reception, housekeeping, kitchen, maintenance) | …@grandstay.com | Staff@2026 |
| Guest | sophia.williams@example.com (and others) | Guest@2026 |

## Broker events

All cross-service communication flows through these events on RabbitMQ:

| Event | Publisher | Subscriber(s) | Payload (summary) |
|---|---|---|---|
| RoomVacatedEvent | Reception | Housekeeping, Notification | roomId, roomNumber, vacatedAt |
| BookingStatusUpdatedEvent | Reception | Notification | bookingId, roomId, status |
| ReservationExpiredEvent | Reception | Notification | bookingId, roomId |
| OrderCreatedEvent | RoomService | Notification | orderId, roomId, items, status |
| OrderUpdatedEvent | RoomService | Notification | orderId, status |
| PaymentInitiatedEvent | Payment | Reception, Notification | bookingId, amount, status |

## Security

- **Input validation** at every service boundary before processing.
- **Authentication** via JWTs issued by Identity and validated by every service.
- **Data exposure** limited by sending purpose-built DTOs over the wire, never
  raw entities, so sensitive fields are never serialized to the dashboard.
- **Error handling** is centralised: failures are caught, logged internally, and
  returned as safe messages — the system never exposes a raw stack trace.

## Test scenarios

The seed creates rooms 101–104 (Standard), 201–203 (Deluxe), 301–302 (Family
Suite), and 401–402 (Business Suite), plus the menu and several bookings, which
is enough to exercise the assessor scenarios (check-in/assignment, checkout and
billing, housekeeping status flow, room-service orders, maintenance priority,
concurrent check-ins, no-rooms-available, and invalid input).

## Troubleshooting

- **Service can't connect to the database** — make sure `docker compose ps`
  shows the `hotelos-postgres` container healthy, and that the `Port=` in the
  connection strings matches the host port in `docker-compose.yml` (5433 by
  default here).
- **Seed says it can't log in as manager** — the manager is only auto-seeded
  when no manager exists yet. On a database that already has an old manager,
  reset with `docker compose down -v` then `docker compose up -d`, restart the
  services (Identity first), and seed again.
- **Online card payment fails** — Stripe is optional. Without test keys the
  payment step is skipped and the booking is confirmed directly, so the rest of
  the flow still works.

## Git history

This project was developed in incremental commits. To view or export the
history:

```
git log --oneline
```

<!-- Paste your exported `git log --oneline` output below (the brief requires at
     least 10 meaningful commits to be included here): -->

```
<paste your git log --oneline output here>
```
