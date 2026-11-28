"""
TwinSense AI FastAPI Main Entrypoint.
Combines REST APIs, WebSocket telemetry streaming, ML inference, and MongoDB/fallback persistence.
"""
from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional

from app.api import alerts, auth, machines, maintenance, predictions, sensors
from app.config import get_settings
from app.database.connection import db_manager
from app.database.seed import seed_initial_data
from app.services.ml_service import ml_service
from app.services.sensor_simulator import sensor_simulator

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await db_manager.connect()
    await seed_initial_data()
    ml_service.ensure_loaded()
    yield
    await db_manager.close()


app = FastAPI(
    title="TwinSense AI API",
    description="Intelligent Digital Twin & Predictive Maintenance Platform API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(machines.router)
app.include_router(sensors.router)
app.include_router(predictions.router)
app.include_router(alerts.router)
app.include_router(maintenance.router)


@app.get("/api/health")
async def health_check():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "database_mode": db_manager.mode,
        "ml_loaded": ml_service.loaded,
    }


@app.get("/api/analytics/overview")
async def get_dashboard_overview(
    machine_type: Optional[str] = Query(default=None),
    location: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
):
    all_machines = await db_manager.collection("machines").find_all()
    filtered = []
    for m in all_machines:
        if machine_type and machine_type != "All" and m.get("machine_type") != machine_type:
            continue
        if location and location != "All" and location.lower() not in m.get("location", "").lower():
            continue
        if status_filter and status_filter != "All" and m.get("status") != status_filter:
            continue
        tick = sensor_simulator.generate_tick(m)
        m["latest_sensors"] = tick
        filtered.append(m)

    total = len(filtered)
    healthy = sum(1 for m in filtered if m.get("status") == "healthy")
    warning = sum(1 for m in filtered if m.get("status") == "warning")
    critical = sum(1 for m in filtered if m.get("status") == "critical")
    avg_health = round(sum(float(m.get("health_score", 0)) for m in filtered) / total, 1) if total else 0.0
    avg_rul = round(sum(float(m.get("rul_hours", 0)) for m in filtered) / total, 1) if total else 0.0

    active_alerts = await db_manager.collection("alerts").find_all(sort_key="timestamp", descending=True, limit=10)
    recent_maintenance = await db_manager.collection("maintenance").find_all(sort_key="scheduled_date", descending=True, limit=6)

    locations = sorted(list({m.get("location", "") for m in all_machines if m.get("location")}))
    types = sorted(list({m.get("machine_type", "") for m in all_machines if m.get("machine_type")}))

    return {
        "kpis": {
            "total_machines": total,
            "healthy_machines": healthy,
            "warning_machines": warning,
            "critical_machines": critical,
            "overall_health_score": avg_health,
            "average_rul_hours": avg_rul,
            "active_alerts_count": sum(1 for a in active_alerts if a.get("status") != "resolved"),
        },
        "machines": filtered,
        "alerts": active_alerts,
        "recent_maintenance": recent_maintenance,
        "filter_options": {
            "locations": locations,
            "machine_types": types,
        },
        "is_synthetic": True,
    }

