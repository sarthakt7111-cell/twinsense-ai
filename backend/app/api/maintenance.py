"""Maintenance Scheduling & Service History API routes."""
from __future__ import annotations

from datetime import datetime, timezone
import uuid
from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status
from pydantic import BaseModel

from app.database.connection import db_manager
from app.models.schemas import MaintenanceCreate

router = APIRouter(prefix="/api/maintenance", tags=["Maintenance"])


class MaintenanceStatusUpdate(BaseModel):
    status: str


@router.get("")
async def list_maintenance(
    machine_id: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
):
    records = await db_manager.collection("maintenance").find_all(sort_key="scheduled_date", descending=True)
    filtered = []
    for r in records:
        if machine_id and r.get("machine_id") != machine_id:
            continue
        if status_filter and status_filter != "All" and r.get("status") != status_filter:
            continue
        filtered.append(r)

    total_cost = round(sum(float(r.get("estimated_cost", 0.0)) for r in filtered), 2)
    return {"records": filtered, "total": len(filtered), "total_cost": total_cost}


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_maintenance(payload: MaintenanceCreate):
    machine = await db_manager.collection("machines").find_one({"id": payload.machine_id})
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")

    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "id": f"mnt-{uuid.uuid4().hex[:8]}",
        "machine_id": payload.machine_id,
        "machine_name": machine["name"],
        "title": payload.title,
        "maintenance_type": payload.maintenance_type,
        "scheduled_date": payload.scheduled_date,
        "completed_date": now[:10] if payload.status == "completed" else None,
        "technician": payload.technician,
        "estimated_cost": payload.estimated_cost,
        "notes": payload.notes,
        "status": payload.status,
        "created_at": now,
    }
    await db_manager.collection("maintenance").insert_one(doc)
    return doc


@router.put("/{record_id}/status")
async def update_maintenance_status(record_id: str, payload: MaintenanceStatusUpdate):
    if payload.status not in {"scheduled", "in_progress", "completed"}:
        raise HTTPException(status_code=400, detail="Invalid maintenance status")
    col = db_manager.collection("maintenance")
    rec = await col.find_one({"id": record_id})
    if not rec:
        raise HTTPException(status_code=404, detail="Maintenance record not found")
    updates = {"status": payload.status}
    if payload.status == "completed":
        updates["completed_date"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    await col.update_one({"id": record_id}, {"$set": updates})
    rec.update(updates)
    return rec

