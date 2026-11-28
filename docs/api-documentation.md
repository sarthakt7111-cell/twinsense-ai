# TwinSense AI — API Documentation

Base URL (local dev): `http://127.0.0.1:8100` (proxied via Vite at `http://127.0.0.1:5173/api`).
Interactive Swagger UI: `/docs` | ReDoc: `/redoc`.

---

## Health & Overview

- `GET /api/health` — Returns `{ "status": "ok", "app": "TwinSense AI", "database_mode": "mongodb|local_fallback", "ml_loaded": true }`.
- `GET /api/analytics/overview?machine_type=&location=&status=` — Returns fleet KPIs, filtered machines with latest sensor snapshots, recent alerts, recent maintenance, and filter options.

## Authentication & SaaS Workspace

- `POST /api/auth/register` — Register a user + organization (`Starter`, `Professional`, or `Enterprise` plan).
- `POST /api/auth/login` — Authenticate with email & password; returns JWT `access_token`.
- `GET /api/auth/me` — Fetch current user profile and machine quota.
- `PUT /api/auth/profile` — Update user name, organization name, or subscription plan.
- `GET /api/auth/plans` — List conceptual subscription tiers and machine limits.

## Machines

- `GET /api/machines?machine_type=&location=&status=` — List machines with latest simulated telemetry.
- `POST /api/machines` — Create a machine (enforces workspace `machine_limit`).
- `GET /api/machines/{machine_id}` — Get machine details + live sensor snapshot.
- `PUT /api/machines/{machine_id}` — Update machine metadata or status.
- `DELETE /api/machines/{machine_id}` — Delete a machine.

## Live Sensors & WebSockets

- `GET /api/sensors/{machine_id}` — Get a live telemetry tick + full ML diagnosis.
- `GET /api/sensors/{machine_id}/history?limit=40` — Get historical sensor readings.
- `POST /api/sensors/{machine_id}/scenario` — Inject a synthetic fault scenario (`normal`, `overheating`, `excessive_vibration`, `pressure_fluctuation`, `gradual_degradation`).
- `WS /ws/sensors/{machine_id}` — Streams `sensor_update` JSON frames with telemetry and live ML diagnosis. Clients may send `{"interval_ms": 1000}` or `{"scenario": "overheating"}` over the socket.

## AI Predictive Maintenance & What-If Simulation

- `POST /api/predict/failure` — Predict failure probability, risk classification, confidence, and influential sensors.
- `POST /api/predict/rul` — Estimate Remaining Useful Life (hours/days) and failure window.
- `POST /api/detect/anomaly` — Run Isolation Forest anomaly detection and per-sensor z-score deviations.
- `POST /api/predict/diagnose/{machine_id}` — Run full diagnosis on a machine's current telemetry.
- `GET /api/predict/metrics` — Return holdout test-set evaluation metrics and model architecture summary.
- `POST /api/simulate` — Compare baseline machine state vs. user-supplied operating parameters.

## Alerts & Maintenance

- `GET /api/alerts?severity=&status=` — List alerts.
- `PUT /api/alerts/{alert_id}/acknowledge` — Acknowledge an active alert.
- `PUT /api/alerts/{alert_id}/resolve` — Resolve an alert.
- `GET /api/maintenance?machine_id=&status=` — List maintenance work orders and tracked cost.
- `POST /api/maintenance` — Schedule a new maintenance work order.
- `PUT /api/maintenance/{record_id}/status` — Update status (`scheduled`, `in_progress`, `completed`).

