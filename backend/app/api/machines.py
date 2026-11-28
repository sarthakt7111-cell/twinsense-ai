"""Machine Management CRUD API routes."""
from __future__ import annotations

from datetime import datetime, timezone
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.database.connection import db_manager
from app.models.schemas import MachineCreate, MachineUpdate
from app.services.auth_service import get_optional_user
from app.services.ml_service import ml_service
from app.services.sensor_simulator import sensor_simulator

router = APIRouter(prefix="/api/machines", tags=["Machines"])


@router.get("")
async def list_machines(
    machine_type: Optional[str] = Query(default=None),
    location: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
):
    machines_col = db_manager.collection("machines")
    machines = await machines_col.find_all(sort_key="created_at", descending=True)

    filtered = []
    for m in machines:
        if machine_type and machine_type != "All" and m.get("machine_type") != machine_type:
            continue
        if location and location != "All" and location.lower() not in m.get("location", "").lower():
            continue
        if status_filter and status_filter != "All" and m.get("status") != status_filter:
            continue
        tick = sensor_simulator.generate_tick(m)
        m["latest_sensors"] = tick
        filtered.append(m)

    return {"machines": filtered, "total": len(filtered)}


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_machine(payload: MachineCreate, user: dict = Depends(get_optional_user)):
    machines_col = db_manager.collection("machines")
    current_count = await machines_col.count()
    limit = user.get("machine_limit", 25) if user else 25
    if current_count >= limit:
        raise HTTPException(
            status_code=403,
            detail=f"Machine limit ({limit}) reached for your current plan. Upgrade in Settings to add more.",
        )

    now = datetime.now(timezone.utc).isoformat()
    m_id = f"mch-{uuid.uuid4().hex[:8]}"
    machine_doc = {
        "id": m_id,
        "name": payload.name,
        "machine_type": payload.machine_type,
        "location": payload.location,
        "serial_number": payload.serial_number,
        "status": "healthy",
        "health_score": 93.0,
        "failure_probability": 0.07,
        "rul_hours": 490.0,
        "operating_hours": payload.operating_hours,
        "load": payload.load,
        "description": payload.description,
        "created_at": now,
    }

    # Run initial ML diagnosis on first simulated tick
    tick = sensor_simulator.generate_tick(machine_doc)
    diag = ml_service.run_full_diagnosis(
        {
            "machine_type": payload.machine_type,
            "temperature": tick["temperature"],
            "vibration": tick["vibration"],
            "pressure": tick["pressure"],
            "rpm": tick["rpm"],
            "load": tick["load"],
            "operating_hours": tick["operating_hours"],
        }
    )
    machine_doc["health_score"] = diag["health_score"]
    machine_doc["status"] = diag["status"]
    machine_doc["failure_probability"] = diag["failure_prediction"]["failure_probability"]
    machine_doc["rul_hours"] = diag["rul_prediction"]["rul_hours"]

    await machines_col.insert_one(machine_doc)
    machine_doc["latest_sensors"] = tick
    return machine_doc


@router.get("/{machine_id}")
async def get_machine(machine_id: str):
    machine = await db_manager.collection("machines").find_one({"id": machine_id})
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")
    machine["latest_sensors"] = sensor_simulator.generate_tick(machine)
    return machine


@router.put("/{machine_id}")
async def update_machine(machine_id: str, payload: MachineUpdate):
    machines_col = db_manager.collection("machines")
    machine = await machines_col.find_one({"id": machine_id})
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")

    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if updates:
        await machines_col.update_one({"id": machine_id}, {"$set": updates})
        machine.update(updates)
    machine["latest_sensors"] = sensor_simulator.generate_tick(machine)
    return machine


@router.delete("/{machine_id}")
async def delete_machine(machine_id: str):
    deleted = await db_manager.collection("machines").delete_one({"id": machine_id})
    if not deleted:
        raise HTTPException(status_code=404, detail="Machine not found")
    return {"deleted": True, "id": machine_id}

